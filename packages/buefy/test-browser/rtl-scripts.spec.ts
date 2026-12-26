import { userEvent } from 'vitest/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'

import { mount } from './mount'

const find = (selector: string) => document.querySelector<HTMLElement>(selector)!
const box = (selector: string) => find(selector).getBoundingClientRect()

// What a script moves or measures. `rtl.spec.ts` has what only the styles decide.
describe.each(['ltr', 'rtl'] as const)('in a %s page', (dir) => {
    beforeEach(() => {
        document.documentElement.dir = dir
    })
    afterEach(() => {
        document.documentElement.removeAttribute('dir')
    })

    /** How far a box is from the start edge of another one, in reading direction. */
    const indent = (outer: DOMRect, inner: DOMRect) =>
        dir === 'ltr' ? inner.left - outer.left : outer.right - inner.right

    /** `amount` in reading direction, as a distance to the right. */
    const toRight = (amount: number) => (dir === 'ltr' ? amount : -amount)

    describe('Table', () => {
        const rows = [{ id: 1, name: 'Anna', city: 'Utrecht', date: 'May' }]
        // `own` is for a cell with numbers or names in another direction than the page
        const table = `<div style="width: 300px">
            <b-table :data="state.rows" checkable sticky-checkbox :mobile-cards="false">
                <b-table-column field="id" label="ID" width="50" sticky
                    :th-attrs="() => ({ dir: state.own, class: 'id' })"
                    :td-attrs="() => ({ dir: state.own, class: 'id' })"
                    v-slot="{ row }">{{ row.id }}</b-table-column>
                <b-table-column field="name" label="Name" v-slot="{ row }">
                    <div style="width: 600px">{{ row.name }}</div>
                </b-table-column>
                <b-table-column field="date" label="Date" width="60" sticky
                    :th-attrs="() => ({ class: 'date' })" :td-attrs="() => ({ class: 'date' })"
                    v-slot="{ row }">{{ row.date }}</b-table-column>
                <b-table-column field="city" label="City" v-slot="{ row }">
                    <div style="width: 600px">{{ row.city }}</div>
                </b-table-column>
            </b-table>
        </div>`

        it.each([undefined, 'ltr', 'rtl', 'auto'])(
            'keeps sticky columns at the start while scrolling, with dir="%s" on a cell',
            (own) => {
                mount(table, { rows, own })
                const wrapper = find('.table-wrapper')
                wrapper.scrollLeft = toRight(800)
                expect(wrapper.scrollLeft).toBe(toRight(800))
                for (const part of ['thead', 'tbody']) {
                    const at = (cell: string) =>
                        indent(box('.table-wrapper'), box(`${part} ${cell}`))
                    expect(at('.checkbox-cell')).toBeCloseTo(0, 0)
                    expect(at('.id')).toBeCloseTo(40, 0)
                    expect(at('.date')).toBeCloseTo(90, 0)
                }
            },
        )

        it('keeps a sticky checkbox at the start in a table in a sticky cell', () => {
            mount(
                `<b-table :data="state.rows" checkable sticky-checkbox :mobile-cards="false">
                    <b-table-column label="ID" width="50" sticky>
                        <div class="inner" style="width: 200px">
                            <b-table :data="state.rows" checkable sticky-checkbox scrollable :mobile-cards="false">
                                <b-table-column label="Name">
                                    <div style="width: 600px">Anna</div>
                                </b-table-column>
                            </b-table>
                        </div>
                    </b-table-column>
                </b-table>`,
                { rows },
            )
            const wrapper = find('.inner .table-wrapper')
            wrapper.scrollLeft = toRight(300)
            expect(wrapper.scrollLeft).toBe(toRight(300))
            const cell = box('.inner td.checkbox-cell')
            expect(indent(box('.inner .table-wrapper'), cell)).toBeCloseTo(0, 0)
        })
    })

    describe('Slider', () => {
        /** Presses, moves and releases the mouse. `dx` is to the right. */
        const drag = async (selector: string, ...moves: number[]) => {
            const { left, top, width, height } = box(selector)
            const at = { clientX: left + width / 2, clientY: top + height / 2 }
            const send = (type: string, dx: number, target: EventTarget) =>
                target.dispatchEvent(
                    new MouseEvent(type, {
                        ...at,
                        clientX: at.clientX + dx,
                        bubbles: true,
                        cancelable: true,
                    }),
                )
            send('mousedown', 0, find(selector))
            for (const dx of moves) {
                send('mousemove', dx, document)
                await nextTick()
            }
            send('mouseup', moves[moves.length - 1], document)
            await nextTick()
        }
        /** How far the middle of an element is from the start of the track, from 0 to 100. */
        const place = (element: Element) => {
            const rect = element.getBoundingClientRect()
            const track = box('.b-slider-track')
            const middle = new DOMRect(rect.left + rect.width / 2, 0, 0, 0)
            return (indent(track, middle) / track.width) * 100
        }
        const all = (selector: string) => Array.from(document.querySelectorAll(selector))

        it('puts the bar, the thumbs and the ticks at their values', () => {
            mount(
                `<div style="width: 400px; margin: 50px">
                    <b-slider :model-value="[20, 60]" :step="20" ticks />
                </div>`,
            )
            const track = box('.b-slider-track')
            const bar = box('.b-slider-fill')
            expect(indent(track, bar)).toBeCloseTo(80, 0)
            expect(bar.width).toBeCloseTo(160, 0)
            const [first, second] = all('.b-slider-thumb-wrapper').map(place)
            expect(first).toBeCloseTo(20, 0)
            expect(second).toBeCloseTo(60, 0)
            all('.b-slider-tick').forEach((tick, index) => {
                expect(place(tick)).toBeCloseTo(20 * (index + 1), 0)
            })
            expect(all('.b-slider-tick')).toHaveLength(4)
        })

        it.each(['ltr', 'rtl', 'auto'])('puts a tick with dir="%s" at its value', (own) => {
            mount(
                `<div style="width: 400px; margin: 50px">
                    <b-slider><b-slider-tick :value="20" :dir="state.own">Low</b-slider-tick></b-slider>
                </div>`,
                { own },
            )
            expect(place(find('.b-slider-tick'))).toBeCloseTo(20, 0)
            expect(place(find('.b-slider-tick-label'))).toBeCloseTo(20, 0)
        })

        it('takes the value under the pointer', async () => {
            const state = mount(
                `<div style="width: 400px; margin: 50px"><b-slider v-model="state.value" /></div>`,
                { value: 50 },
            )
            const x = dir === 'ltr' ? 80 : 320
            await userEvent.click(find('.b-slider-track'), { position: { x, y: 2 } })
            expect(state.value).toBe(20)
            expect(place(find('.b-slider-thumb-wrapper'))).toBeCloseTo(20, 0)
        })

        it('moves the thumb with the pointer', async () => {
            const state = mount(
                `<div style="width: 400px; margin: 50px"><b-slider v-model="state.value" /></div>`,
                { value: 50 },
            )
            await drag('.b-slider-thumb', 10, 40)
            expect(state.value).toBe(50 + toRight(10))
            await drag('.b-slider-thumb', -80)
            expect(state.value).toBe(50 - toRight(10))
        })

        it('moves the thumb in the direction of the arrow key', async () => {
            const state = mount(
                `<div style="width: 400px; margin: 50px"><b-slider v-model="state.value" /></div>`,
                { value: 50 },
            )
            const thumb = find('.b-slider-thumb')
            thumb.focus()
            const press = async (key: string) => {
                const before = state.value
                await userEvent.keyboard(`{${key}}`)
                return state.value - before
            }
            expect(await press('ArrowRight')).toBe(toRight(1))
            expect(await press('ArrowLeft')).toBe(toRight(-1))
            expect(await press('ArrowUp')).toBe(1)
            expect(await press('ArrowDown')).toBe(-1)
            await press('Home')
            expect(state.value).toBe(0)
            await press('End')
            expect(state.value).toBe(100)
        })

        it('follows the `dir` of an element around it, also when that changes', async () => {
            const state = mount(
                `<div :dir="state.own" style="width: 400px; margin: 50px">
                    <b-slider v-model="state.value" />
                </div>`,
                { value: 20, own: dir === 'ltr' ? 'rtl' : 'ltr' },
            )
            const thumb = find('.b-slider-thumb')
            thumb.focus()
            expect(place(thumb)).toBeCloseTo(80, 0)
            await userEvent.keyboard('{ArrowRight}')
            expect(state.value).toBe(20 - toRight(1))
            state.own = dir
            await nextTick()
            expect(place(thumb)).toBeCloseTo(state.value, 0)
            await userEvent.keyboard('{ArrowRight}')
            expect(state.value).toBe(20)
        })
    })
})
