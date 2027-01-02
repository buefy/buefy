import { cdp, server } from 'vitest/browser'
import { beforeEach, expect, it, onTestFinished } from 'vitest'

import { part } from '../test-adapters/parts'
import { mount } from './mount'

type Point = { x: number; y: number }

// only Chromium has CDP, and only that can send a real touch
beforeEach(({ skip }) => skip(server.browser !== 'chromium'))

const session = cdp() as unknown as {
    send: (method: string, params: object) => Promise<void>
}

/**
 * A real touch from Chrome. Vitest's `userEvent` only has the mouse. With more than one finger,
 * give each an `id`: `touchStart` and `touchMove` take all of them, `touchEnd` the ones to lift.
 */
const touch = (
    type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel',
    ...points: (Point & { id?: number })[]
) => {
    // CDP counts from the runner's page, which shows the tests in a scaled frame
    const frame = window.frameElement!.getBoundingClientRect()
    const scale = frame.width / window.innerWidth
    return session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: points.map(({ x, y, id }) => ({
            x: frame.left + x * scale,
            y: frame.top + y * scale,
            id,
        })),
    })
}

const center = (el: Element): Point => {
    const { left, top, width, height } = el.getBoundingClientRect()
    return { x: Math.round(left + width / 2), y: Math.round(top + height / 2) }
}

/** Records where each drag event says it is. */
const recordDragEvents = () => {
    const events: DragEvent[] = []
    const record = (event: Event) => events.push(event as DragEvent)
    for (const type of ['dragstart', 'dragleave', 'dragover', 'drop', 'dragend']) {
        document.addEventListener(type, record, true)
        onTestFinished(() => document.removeEventListener(type, record, true))
    }
    return events
}

const expectAt = (event: DragEvent, finger: Point) => {
    // Chrome rounds the position of a touch in a scaled frame differently
    for (const [actual, expected] of [
        [event.clientX, finger.x],
        [event.clientY, finger.y],
        [event.pageX, finger.x + window.scrollX],
        [event.pageY, finger.y + window.scrollY],
    ]) {
        expect(Math.abs(actual - expected), `${event.type}: ${actual}`).toBeLessThan(2)
    }
}

const DRAG_EVENTS = [
    'dragstart',
    'dragover',
    'dragleave',
    'dragover',
    'dragleave',
    'dragover',
    'drop',
    'dragend',
]

/** Drags from the first element over the second onto the third, and checks every position. */
const dragByTouch = async (source: Element, over: Element, destination: Element) => {
    const events = recordDragEvents()
    const [from, via, to] = [source, over, destination].map(center)
    await touch('touchStart', from)
    await touch('touchMove', { x: from.x + 2, y: from.y + 2 })
    await touch('touchMove', via)
    await touch('touchMove', to)
    await touch('touchEnd')
    await expect.poll(() => events[events.length - 1]?.type).toBe('dragend')

    const start = { x: from.x + 2, y: from.y + 2 }
    const fingers = [start, start, via, via, to, to, to, to]
    events.forEach((event, i) => expectAt(event, fingers[i]))
    return events.map((event) => event.type)
}

const rows = () => Array.from({ length: 40 }, (_, i) => ({ id: i, a: `A${i}`, b: `B${i}` }))

const scrollPageAndTable = () => {
    window.scrollTo(0, 500)
    onTestFinished(() => window.scrollTo(0, 0))
    const wrapper = document.querySelector(part('table.wrapper'))!
    wrapper.scrollTop = 100
    expect([window.scrollY, wrapper.scrollTop]).toEqual([500, 100])
}

const table = (props: string) => `
    <div style="height: 600px"></div>
    <b-table :data="state.rows" ${props} sticky-header height="300px" :mobile-cards="false">
        <b-table-column v-slot="{ row }" field="a" label="A" :th-attrs="state.thAttrs">
            <span v-if="row.id !== state.replaced">{{ row.a }}</span>
        </b-table-column>
        <b-table-column v-slot="{ row }" field="b" label="B">{{ row.b }}</b-table-column>
        <b-table-column v-slot="{ row }" field="c" label="C">{{ row.id }}</b-table-column>
    </b-table>
    <div style="height: 2000px"></div>`

it('leaves a drag that the browser starts after a long press alone', async () => {
    const state = mount(
        table(
            `draggable @dragstart="state.events.push('dragstart')" @dragend="state.events.push('dragend')"`,
        ),
        { rows: rows(), events: [] as string[] },
    )
    scrollPageAndTable()
    const cell = document.querySelectorAll('tbody tr td:first-child')[4]
    const native: string[] = []
    const record = (event: Event) => event.isTrusted && native.push(event.type)
    for (const type of ['dragstart', 'touchcancel']) {
        document.addEventListener(type, record, true)
        onTestFinished(() => document.removeEventListener(type, record, true))
    }
    // Chrome makes no long press out of `Input.dispatchTouchEvent`, but out of a mouse button that
    // it holds as a finger
    const holdAsFinger = (enabled: boolean) =>
        session.send('Emulation.setEmitTouchEventsForMouse', { enabled, configuration: 'mobile' })
    await holdAsFinger(true)
    onTestFinished(() => holdAsFinger(false))
    const frame = window.frameElement!.getBoundingClientRect()
    const scale = frame.width / window.innerWidth
    const { x, y } = center(cell)
    const mouse = (type: 'mousePressed' | 'mouseReleased') =>
        session.send('Input.dispatchMouseEvent', {
            type,
            x: frame.left + x * scale,
            y: frame.top + y * scale,
            button: 'left',
            clickCount: 1,
        })
    void mouse('mousePressed')
    await expect.poll(() => native, { timeout: 5000 }).toEqual(['dragstart'])

    // cancels the touch, as a phone does when it starts to drag
    await holdAsFinger(false)
    await expect.poll(() => native).toEqual(['dragstart', 'touchcancel'])
    expect(state.events).toEqual(['dragstart'])
    // not awaited: Chrome doesn't answer while it drags
    void mouse('mouseReleased')
})

it('reports where the finger is while a row is dragged by touch', async () => {
    const state = mount(table('draggable @click="state.taps++"'), { rows: rows(), taps: 0 })
    scrollPageAndTable()
    const cells = [...document.querySelectorAll('tbody tr td:first-child')]
    // the rows that are in view after the table has scrolled
    const [source, over, destination] = cells.slice(4, 7)
    // a row can only be dragged after a tap on it
    await touch('touchStart', center(source))
    await touch('touchEnd')
    await expect.poll(() => state.taps).toBe(1)

    expect(await dragByTouch(source, over, destination)).toEqual(DRAG_EVENTS)
})

it('reports where the finger is while a column is dragged by touch', async () => {
    mount(table('draggable-column'), { rows: rows() })
    scrollPageAndTable()
    const [source, over, destination] = document.querySelectorAll(part('table.header-content'))

    expect(await dragByTouch(source, over, destination)).toEqual(DRAG_EVENTS)
})

const tap = async (element: Element, state: { taps: number }) => {
    const before = state.taps
    await touch('touchStart', center(element))
    await touch('touchEnd')
    await expect.poll(() => state.taps).toBe(before + 1)
}

/** Both kinds of dragging, with the rows and the headers that the tests drag. */
const mountBoth = (attributes = '') => {
    const state = mount(table(`draggable draggable-column @click="state.taps++" ${attributes}`), {
        rows: rows(),
        taps: 0,
        replaced: -1,
    })
    scrollPageAndTable()
    return {
        state,
        cells: [...document.querySelectorAll('tbody tr td:first-child')].slice(4, 7),
        headers: [...document.querySelectorAll(part('table.header-content'))],
    }
}

const dragged = () => getComputedStyle(document.querySelector(part('table.drag-image'))!).display

/** Drags from the first element over the second, and then has the browser cancel the touch. */
const cancelDrag = async (source: Element, over: Element) => {
    const events = recordDragEvents()
    const [from, via] = [source, over].map(center)
    await touch('touchStart', from)
    await touch('touchMove', { x: from.x + 2, y: from.y + 2 })
    await touch('touchMove', via)
    await expect.poll(dragged).toBe('block')
    await touch('touchCancel')
    await expect.poll(() => events[events.length - 1]?.type).toBe('dragend')

    expect(dragged()).toBe('none')
    expectAt(events[events.length - 2], via)
    expectAt(events[events.length - 1], via)
    return events.map((event) => event.type)
}

const CANCELED_EVENTS = ['dragstart', 'dragover', 'dragleave', 'dragover', 'dragleave', 'dragend']

it('ends a canceled row drag without a drop, and allows the next drags', async () => {
    const { state, cells, headers } = mountBoth()
    await tap(cells[0], state)
    expect(await cancelDrag(cells[0], cells[1])).toEqual(CANCELED_EVENTS)

    expect(await dragByTouch(headers[0], headers[1], headers[2])).toEqual(DRAG_EVENTS)
    await tap(cells[1], state)
    // starts where the canceled drag ended
    expect(await dragByTouch(cells[1], cells[0], cells[2])).toEqual(DRAG_EVENTS)
})

it('ends a canceled column drag without a drop, and allows the next drags', async () => {
    const { state, cells, headers } = mountBoth()
    expect(await cancelDrag(headers[0], headers[1])).toEqual(CANCELED_EVENTS)

    await tap(cells[0], state)
    expect(await dragByTouch(cells[0], cells[1], cells[2])).toEqual(DRAG_EVENTS)
    expect(await dragByTouch(headers[1], headers[0], headers[2])).toEqual(DRAG_EVENTS)
})

it("still calls the app's own touchcancel listener of a header, from th-attrs", async () => {
    let canceled = 0
    const thAttrs = () => ({ onTouchcancel: () => canceled++ })
    mount(table('draggable-column'), { rows: rows(), thAttrs })
    scrollPageAndTable()
    const [source, over] = document.querySelectorAll(part('table.header-content'))

    expect(await cancelDrag(source, over)).toEqual(CANCELED_EVENTS)
    expect(canceled).toBe(1)
})

it.each(['row', 'column'])('follows only the first finger of a %s drag', async (kind) => {
    const { state, cells, headers } = mountBoth()
    const [source, over, destination] = kind === 'row' ? cells : headers
    // a second finger can start a drag of its own on a header, or on the tapped row
    const other = kind === 'row' ? source : headers[2]
    if (kind === 'row') await tap(source, state)
    const events = recordDragEvents()
    const [from, via, to] = [source, over, destination].map(center)
    const first = { id: 1, x: from.x + 2, y: from.y + 2 }
    const second = { id: 2, ...center(other) }
    second.x += 30

    await touch('touchStart', { ...from, id: 1 })
    await touch('touchMove', first)
    await touch('touchStart', first, second)
    await touch('touchMove', first, { ...second, x: second.x + 10 })
    await touch('touchEnd', { ...second, x: second.x + 10 })
    expect(events.map((event) => event.type)).toEqual(['dragstart', 'dragover'])
    expect(dragged()).toBe('block')

    await touch('touchStart', first, second)
    await touch('touchMove', { ...via, id: 1 }, second)
    await touch('touchMove', { ...to, id: 1 }, second)
    await touch('touchEnd', { ...to, id: 1 })
    await touch('touchEnd', second)

    await expect.poll(() => events[events.length - 1]?.type).toBe('dragend')
    expect(events.map((event) => event.type)).toEqual(DRAG_EVENTS)
    const fingers = [first, first, via, via, to, to, to, to]
    events.forEach((event, i) => expectAt(event, fingers[i]))
    expect(dragged()).toBe('none')
})

it('has no drag left after a canceled touch that never moved', async () => {
    const { state, cells } = mountBoth()
    await tap(cells[0], state)
    const events = recordDragEvents()
    await touch('touchStart', center(cells[0]))
    await touch('touchCancel')

    await dragByTouch(cells[0], cells[1], cells[2])
    expect(events.map((event) => event.type)).toEqual(DRAG_EVENTS)
})

it('allows the next drags after the touched element was replaced during one', async () => {
    const { state, cells, headers } = mountBoth()
    await tap(cells[0], state)
    const content = cells[0].querySelector('span')!
    const [from, via] = [content, cells[1]].map(center)
    await touch('touchStart', from)
    await touch('touchMove', { x: from.x + 2, y: from.y + 2 })
    await touch('touchMove', via)
    await expect.poll(dragged).toBe('block')
    state.replaced = Number(cells[0].parentElement!.lastElementChild!.textContent)
    await expect.poll(() => content.isConnected).toBe(false)
    // the table hears nothing of this
    await touch('touchEnd')

    // to the left: if the table didn't take the touch, a swipe to the right would leave the page
    expect(await dragByTouch(headers[2], headers[1], headers[0])).toEqual(DRAG_EVENTS)
    expect(dragged()).toBe('none')
    await tap(cells[1], state)
    expect(await dragByTouch(cells[1], cells[0], cells[2])).toEqual(DRAG_EVENTS)
})

it('drags in a table that has scrolled sideways', async () => {
    const wide = (tag: string) => `<div style="width: 500px">${tag}</div>`
    mount(
        `<div style="width: 600px">
            <b-table scrollable draggable-column :mobile-cards="false" :data="[{}]">
                <b-table-column label="A">${wide('A')}</b-table-column>
                <b-table-column label="B">${wide('B')}</b-table-column>
                <b-table-column label="C">${wide('C')}</b-table-column>
            </b-table>
        </div>`,
    )
    const wrapper = document.querySelector(part('table.wrapper'))!
    wrapper.scrollLeft = 380
    expect(wrapper.scrollLeft).toBe(380)
    // the end of A, then B
    const [first, second] = document.querySelectorAll('thead th')
    const events = recordDragEvents()
    const from = { x: Math.round(first.getBoundingClientRect().right - 30), y: center(first).y }
    await touch('touchStart', from)
    await touch('touchMove', { x: from.x + 2, y: from.y + 2 })
    await touch('touchMove', center(second))
    await touch('touchEnd')
    await expect.poll(() => events[events.length - 1]?.type).toBe('dragend')
    const drop = events.find(({ type }) => type === 'drop')!
    expect(second.contains(drop.target as Node)).toBe(true)
    expectAt(drop, center(second))
})
