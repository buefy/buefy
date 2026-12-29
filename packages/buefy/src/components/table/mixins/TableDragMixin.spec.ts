import { defineComponent } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import TableDragMixin from '@components/table/mixins/TableDragMixin'
import type { ITableColumn } from '@components/table/types'

// jsdom implements neither DataTransfer nor DragEvent, but the shared touch
// helpers under test (via `translateTouchAsDragEvent`) construct real ones.
if (typeof DataTransfer === 'undefined') {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ;(globalThis as any).DataTransfer = class DataTransfer {}
}
if (typeof DragEvent === 'undefined') {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ;(globalThis as any).DragEvent = class DragEvent extends Event {
        dataTransfer: unknown
        screenX: number
        screenY: number
        clientX: number
        clientY: number
        ctrlKey: boolean
        shiftKey: boolean
        altKey: boolean
        metaKey: boolean

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        constructor(type: string, init: any = {}) {
            super(type, init) // handles standard EventInit fields (e.g. bubbles)
            this.dataTransfer = init.dataTransfer ?? null
            this.screenX = init.screenX ?? 0
            this.screenY = init.screenY ?? 0
            this.clientX = init.clientX ?? 0
            this.clientY = init.clientY ?? 0
            this.ctrlKey = !!init.ctrlKey
            this.shiftKey = !!init.shiftKey
            this.altKey = !!init.altKey
            this.metaKey = !!init.metaKey
        }
    }
}

function makeTouch(overrides: Partial<Touch> = {}) {
    return {
        screenX: 0,
        screenY: 0,
        clientX: 0,
        clientY: 0,
        ...overrides,
    } as Touch
}

// Minimal host providing the `_selectedRow` member and the `draggedCell`
// ref that `TableDragMixin` reads from `Table.vue` (see `TableDragMixinHost`
// in types.ts, and the `touch-dragged-cell` element in Table.vue's template).
const HostComponent = defineComponent({
    mixins: [TableDragMixin],
    data() {
        return { _selectedRow: null as unknown }
    },
    template: '<div><div ref="draggedCell" /></div>',
})

describe('TableDragMixin', () => {
    let wrapper: VueWrapper<InstanceType<typeof HostComponent>>

    beforeEach(() => {
        wrapper = mount(HostComponent, {
            props: { draggable: true, draggableColumn: true },
            attachTo: document.body,
        })
    })

    afterEach(() => {
        wrapper.unmount()
    })

    it('canDragRow/canDragColumn are mutually exclusive while a drag is active', async () => {
        expect(wrapper.vm.canDragRow).toBe(true)
        expect(wrapper.vm.canDragColumn).toBe(true)

        await wrapper.setData({ isDraggingColumn: true })
        expect(wrapper.vm.canDragRow).toBe(false)

        await wrapper.setData({ isDraggingColumn: false, isDraggingRow: true })
        expect(wrapper.vm.canDragColumn).toBe(false)
    })

    it('handleDragStart/handleDragEnd toggle isDraggingRow and emit', () => {
        const row = { id: 1 }
        wrapper.vm.handleDragStart({ type: 'dragstart' } as unknown as DragEvent, row, 0)
        expect(wrapper.vm.isDraggingRow).toBe(true)
        expect(wrapper.emitted('dragstart')![0][0]).toMatchObject({ row, index: 0 })

        wrapper.vm.handleDragEnd({ type: 'dragend' } as unknown as DragEvent, row, 0)
        expect(wrapper.vm.isDraggingRow).toBe(false)
        expect(wrapper.emitted('dragend')![0][0]).toMatchObject({ row, index: 0 })
    })

    it('handleColumnDragStart/handleColumnDragEnd toggle isDraggingColumn and emit', () => {
        const column = { field: 'name' } as unknown as ITableColumn
        wrapper.vm.handleColumnDragStart({ type: 'dragstart' } as unknown as DragEvent, column, 0)
        expect(wrapper.vm.isDraggingColumn).toBe(true)
        expect(wrapper.emitted('columndragstart')![0][0]).toMatchObject({ column, index: 0 })

        wrapper.vm.handleColumnDragEnd({ type: 'dragend' } as unknown as DragEvent, column, 0)
        expect(wrapper.vm.isDraggingColumn).toBe(false)
        expect(wrapper.emitted('columndragend')![0][0]).toMatchObject({ column, index: 0 })
    })

    it('handleTouchStart only arms row-dragging for the tapped row', async () => {
        const row = { id: 1 }
        const touchstart = {
            preventDefault: vi.fn(),
            changedTouches: [makeTouch()],
        } as unknown as TouchEvent
        wrapper.vm.handleTouchStart(touchstart, row)
        expect(wrapper.vm.mayBeTouchDragging).toBe(false) // row was never "tapped"

        await wrapper.setData({ _selectedRow: row })
        // `setData` stores a reactive proxy of `row`, not `row` itself, so
        // read it back to match the identity check `handleTouchStart` does
        // against the row it's passed (mirrors how `row` and `_selectedRow`
        // are always read from the same reactive source in production).
        const storedRow = wrapper.vm.$data._selectedRow
        wrapper.vm.handleTouchStart(touchstart, storedRow)
        expect(wrapper.vm.mayBeTouchDragging).toBe(true)
    })

    describe('touch drag (shared _updateTouchDragoverTarget/_dispatchTouchDropAndDragEnd helpers)', () => {
        let dropTarget: HTMLElement
        const originalElementFromPoint = document.elementFromPoint

        beforeEach(() => {
            dropTarget = document.createElement('td')
            document.body.appendChild(dropTarget)
            // jsdom doesn't implement elementFromPoint at all, so it can't be spied on
            document.elementFromPoint = vi.fn().mockReturnValue(dropTarget)
        })

        afterEach(() => {
            document.elementFromPoint = originalElementFromPoint
            dropTarget.remove()
        })

        it('handleTouchMove dispatches dragover on the touched element via the shared helper', async () => {
            const dropTargetListener = vi.fn()
            dropTarget.addEventListener('dragover', dropTargetListener)
            const eventTarget = document.createElement('td')
            document.body.appendChild(eventTarget)

            await wrapper.setData({ mayBeTouchDragging: true })
            wrapper.vm.handleTouchMove({
                target: eventTarget,
                touches: [makeTouch()],
                changedTouches: [makeTouch()],
            } as unknown as TouchEvent)

            expect(dropTargetListener).toHaveBeenCalled()
            expect(wrapper.vm.touchDragoverTarget).toBe(dropTarget)
            eventTarget.remove()
        })

        it('handleTouchEnd dispatches drop/dragend and clears _selectedRow via the shared helper', async () => {
            const dropTargetListener = vi.fn()
            dropTarget.addEventListener('drop', dropTargetListener)
            const row = { id: 1 }
            await wrapper.setData({
                _selectedRow: row,
                isDraggingRow: true,
                mayBeTouchDragging: true,
            })

            wrapper.vm.handleTouchEnd({
                target: dropTarget,
                touches: [makeTouch()],
                changedTouches: [makeTouch()],
            } as unknown as TouchEvent)

            expect(dropTargetListener).toHaveBeenCalled()
            expect(wrapper.vm.$data._selectedRow).toBeNull()
            expect(wrapper.vm.mayBeTouchDragging).toBe(false)
        })

        it('handleColumnTouchEnd dispatches drop/dragend without touching _selectedRow', async () => {
            const dropTargetListener = vi.fn()
            dropTarget.addEventListener('drop', dropTargetListener)
            const row = { id: 1 }
            await wrapper.setData({
                _selectedRow: row,
                isDraggingColumn: true,
                mayBeTouchDragging: true,
            })

            wrapper.vm.handleColumnTouchEnd({
                target: dropTarget,
                touches: [makeTouch()],
                changedTouches: [makeTouch()],
            } as unknown as TouchEvent)

            expect(dropTargetListener).toHaveBeenCalled()
            expect(wrapper.vm.$data._selectedRow).toEqual(row) // unaffected for column drags
        })
    })

    // #4700
    describe('end of a touch drag', () => {
        const originalElementFromPoint = document.elementFromPoint
        let source: HTMLElement
        let other: HTMLElement
        let events: DragEvent[]

        const first = makeTouch({ identifier: 1, clientX: 10, clientY: 20 })
        const moved = makeTouch({ identifier: 1, clientX: 30, clientY: 40 })
        const second = makeTouch({ identifier: 2, clientX: 500, clientY: 600 })

        /** A touch event of the source cell, with the fingers that changed and that are down. */
        const touchEvent = (changed: Touch[], down: Touch[] = changed) =>
            ({
                target: source,
                changedTouches: changed,
                touches: down,
                preventDefault: vi.fn(),
            }) as unknown as TouchEvent

        const cancelEvent = (changed: Touch[], down: Touch[]) =>
            ({ ...touchEvent(changed, down), type: 'touchcancel' }) as TouchEvent

        const summary = () =>
            events.map((event) => [event.type, event.clientX, event.clientY] as const)

        const kinds = [
            {
                kind: 'row',
                start: (event: TouchEvent) =>
                    wrapper.vm.handleTouchStart(event, wrapper.vm.$data._selectedRow as object),
                move: (event: TouchEvent) => wrapper.vm.handleTouchMove(event),
                end: (event: TouchEvent) => wrapper.vm.handleTouchEnd(event),
                flag: 'isDraggingRow',
            },
            {
                kind: 'column',
                start: (event: TouchEvent) => wrapper.vm.handleColumnTouchStart(event),
                move: (event: TouchEvent) => wrapper.vm.handleColumnTouchMove(event),
                end: (event: TouchEvent) => wrapper.vm.handleColumnTouchEnd(event),
                flag: 'isDraggingColumn',
            },
        ]

        beforeEach(async () => {
            source = document.createElement('td')
            other = document.createElement('td')
            document.body.append(source, other)
            document.elementFromPoint = vi.fn().mockReturnValue(other)
            events = []
            for (const element of [source, other]) {
                for (const type of ['dragstart', 'dragleave', 'dragover', 'drop', 'dragend']) {
                    element.addEventListener(type, (event) => events.push(event as DragEvent))
                }
            }
            await wrapper.setData({ _selectedRow: { id: 1 } })
        })

        afterEach(() => {
            document.elementFromPoint = originalElementFromPoint
            source.remove()
            other.remove()
        })

        describe.each(kinds)('of a $kind', ({ start, move, end, flag }) => {
            // the table sets the flag when it gets `dragstart`
            const startDrag = () => {
                start(touchEvent([first]))
                move(touchEvent([first]))
                wrapper.vm.$data[flag as 'isDraggingRow'] = true
                events = []
            }

            it('sends dragleave and dragend, but no drop, on touchcancel', () => {
                startDrag()

                end(cancelEvent([moved], []))

                expect(summary()).toEqual([
                    ['dragleave', 30, 40],
                    ['dragend', 30, 40],
                ])
                expect(wrapper.vm.mayBeTouchDragging).toBe(false)
                expect(wrapper.vm.touchDragoverTarget).toBeNull()
            })

            it('forgets the element under the finger on touchend', () => {
                startDrag()

                end(touchEvent([first], []))

                expect(wrapper.vm.touchDragoverTarget).toBeNull()
            })

            it('is not moved or ended by another finger', () => {
                startDrag()

                start(touchEvent([second], [first, second]))
                move(touchEvent([second], [first, second]))
                end(touchEvent([second], [first]))
                end(cancelEvent([second], [first]))

                expect(events).toEqual([])
                expect(wrapper.vm.mayBeTouchDragging).toBe(true)
                expect(wrapper.vm.touchDragId).toBe(1)
            })

            it('has the position of the lifted finger while another one stays', () => {
                startDrag()

                end(touchEvent([moved], [second]))

                expect(summary()).toEqual([
                    ['drop', 30, 40],
                    ['dragend', 30, 40],
                ])
            })

            it('follows its own finger when another one is listed first', () => {
                start(touchEvent([first], [second, first]))

                move(touchEvent([moved], [second, moved]))

                expect(summary()).toEqual([
                    ['dragstart', 30, 40],
                    ['dragover', 30, 40],
                ])
                expect(document.elementFromPoint).toHaveBeenLastCalledWith(30, 40)
            })

            it('gives way to a new finger if it was lost without an end', () => {
                startDrag()

                start(touchEvent([second]))

                expect(wrapper.vm.touchDragId).toBe(2)
            })

            // a browser lists only the fingers of one target in `changedTouches`
            it('does not take a finger that started somewhere else', () => {
                const elsewhere = { ...second, target: other }
                const own = { ...first, target: source }

                start(touchEvent([elsewhere, own]))
                move(touchEvent([elsewhere, { ...own, ...moved }]))

                expect(wrapper.vm.touchDragId).toBe(1)
                expect(summary()).toEqual([
                    ['dragstart', 30, 40],
                    ['dragover', 30, 40],
                ])
            })

            // apps trigger such events in their tests
            const finger = makeTouch({ clientX: 10, clientY: 20 })
            const identified = makeTouch({ identifier: 0, clientX: 10, clientY: 20 })
            const touches = (it: Touch) => ({ touches: [it] })
            const changed = (it: Touch) => ({ changedTouches: [it] })
            const both = (it: Touch) => ({ ...touches(it), ...changed(it) })
            const outside = { ...identified, target: document.body }

            it.each([
                [
                    'touches, but changedTouches at the end',
                    touches(finger),
                    touches(finger),
                    changed(finger),
                ],
                [
                    'the same with an identifier',
                    touches(identified),
                    touches(identified),
                    changed(identified),
                ],
                ['nothing at the start', {}, touches(finger), changed(finger)],
                ['nothing at the start, then both', {}, both(identified), changed(identified)],
                ['both lists without an identifier', both(finger), both(finger), changed(finger)],
                ['only changedTouches', changed(finger), changed(finger), changed(finger)],
                ['only touches', touches(finger), touches(finger), touches(finger)],
                ['targets outside what listens', both(outside), both(outside), changed(outside)],
            ])('gives all events for made events with %s', (_, atStart, atMove, atEnd) => {
                const made = (lists: object) =>
                    ({ target: source, preventDefault: vi.fn(), ...lists }) as unknown as TouchEvent
                // the table sets the flag when it gets `dragstart`
                source.addEventListener('dragstart', () => {
                    wrapper.vm.$data[flag as 'isDraggingRow'] = true
                })

                start(made(atStart))
                move(made(atMove))
                end(made(atEnd))

                expect(events.map((event) => event.type)).toEqual([
                    'dragstart',
                    'dragover',
                    'drop',
                    'dragend',
                ])
                expect(wrapper.vm.mayBeTouchDragging).toBe(false)
            })

            // a long press or the mouse, both of which the browser drags by itself
            it.each(['touchend', 'touchcancel'])(
                'sends nothing on %s during a drag of the browser',
                (type) => {
                    wrapper.vm.$data[flag as 'isDraggingRow'] = true

                    end({ ...touchEvent([first], []), type } as TouchEvent)

                    expect(events).toEqual([])
                    expect(wrapper.vm.$data[flag as 'isDraggingRow']).toBe(true)
                    expect(wrapper.vm.$data._selectedRow).not.toBeNull()
                },
            )

            // `dragend` doesn't arrive if the touched element is gone by then
            it('ends the drag even without a `dragend`', () => {
                startDrag()

                end(touchEvent([first], []))

                expect(wrapper.vm.$data[flag as 'isDraggingRow']).toBe(false)
            })

            it('is disarmed by made events without any finger', () => {
                const bare = { target: source, preventDefault: vi.fn() } as unknown as TouchEvent

                start(bare)
                end(bare)

                expect(wrapper.vm.mayBeTouchDragging).toBe(false)
            })
        })

        const pairs = kinds.flatMap((lost) => kinds.map((next) => ({ lost, next })))

        describe.each(pairs)('of a $lost.kind, then of a $next.kind', ({ lost, next }) => {
            const startLost = () => {
                lost.start(touchEvent([first]))
                lost.move(touchEvent([first]))
                wrapper.vm.$data[lost.flag as 'isDraggingRow'] = true
                events = []
            }

            // the replaced element, the removed listeners and the lost finger all leave this
            it('clears a drag that never ended, also if the new finger has the same id', () => {
                startLost()

                next.start(touchEvent([first]))

                expect(wrapper.vm.isDraggingRow).toBe(false)
                expect(wrapper.vm.isDraggingColumn).toBe(false)
                expect(wrapper.vm.touchDragoverTarget).toBeNull()
                next.move(touchEvent([moved]))
                wrapper.vm.$data[next.flag as 'isDraggingRow'] = true
                next.end(touchEvent([moved], []))
                expect(events.map((event) => event.type)).toEqual([
                    'dragstart',
                    'dragover',
                    'drop',
                    'dragend',
                ])
            })

            it('clears it on a made touchstart that only has `touches`', () => {
                startLost()

                next.start({
                    target: source,
                    touches: [first],
                    preventDefault: vi.fn(),
                } as unknown as TouchEvent)

                expect(wrapper.vm.isDraggingRow).toBe(false)
                expect(wrapper.vm.isDraggingColumn).toBe(false)
                expect(wrapper.vm.touchDragoverTarget).toBeNull()
            })

            it('leaves a drag of the browser alone', () => {
                wrapper.vm.$data[lost.flag as 'isDraggingRow'] = true

                next.start(touchEvent([first]))

                expect(wrapper.vm.$data[lost.flag as 'isDraggingRow']).toBe(true)
            })

            it('leaves a running drag alone when a second finger touches', () => {
                startLost()

                next.start(touchEvent([second], [first, second]))

                expect(wrapper.vm.$data[lost.flag as 'isDraggingRow']).toBe(true)
                expect(wrapper.vm.touchDragId).toBe(1)
                expect(wrapper.vm.touchDragoverTarget).toBe(other)
            })
        })

        it('forgets the element under the finger when the table is unmounted', () => {
            const freshWrapper = mount(HostComponent, { props: { draggableColumn: true } })
            freshWrapper.vm.handleColumnTouchStart(touchEvent([first]))
            freshWrapper.vm.handleColumnTouchMove(touchEvent([first]))
            expect(freshWrapper.vm.touchDragoverTarget).toBe(other)
            const { vm } = freshWrapper

            freshWrapper.unmount()

            expect(vm.touchDragoverTarget).toBeNull()
        })
    })

    describe('_draggedCellEl lifecycle', () => {
        it('creates _draggedCellEl once draggable becomes true, and removes it on unmount', async () => {
            const freshWrapper = mount(HostComponent, {
                props: { draggable: false, draggableColumn: false },
            })
            expect(freshWrapper.vm.$data._draggedCellEl).toBeUndefined()

            await freshWrapper.setProps({ draggable: true })
            expect(freshWrapper.vm.$data._draggedCellEl).toBeDefined()

            freshWrapper.unmount()
        })
    })
})
