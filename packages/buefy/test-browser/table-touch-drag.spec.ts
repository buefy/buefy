import { cdp } from 'vitest/browser'
import { expect, it, onTestFinished } from 'vitest'

import { mount } from './mount'

type Point = { x: number; y: number }

/** A real touch from Chrome. Vitest's `userEvent` only has the mouse. */
const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', point?: Point) => {
    // CDP counts from the runner's page, which shows the tests in a scaled frame
    const frame = window.frameElement!.getBoundingClientRect()
    const scale = frame.width / window.innerWidth
    const session = cdp() as unknown as {
        send: (method: string, params: object) => Promise<void>
    }
    return session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: point
            ? [{ x: frame.left + point.x * scale, y: frame.top + point.y * scale }]
            : [],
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
    const wrapper = document.querySelector('.table-wrapper')!
    wrapper.scrollTop = 100
    expect([window.scrollY, wrapper.scrollTop]).toEqual([500, 100])
}

const table = (props: string) => `
    <div style="height: 600px"></div>
    <b-table :data="state.rows" ${props} sticky-header height="300px" :mobile-cards="false">
        <b-table-column v-slot="{ row }" field="a" label="A">{{ row.a }}</b-table-column>
        <b-table-column v-slot="{ row }" field="b" label="B">{{ row.b }}</b-table-column>
        <b-table-column v-slot="{ row }" field="c" label="C">{{ row.id }}</b-table-column>
    </b-table>
    <div style="height: 2000px"></div>`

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
    const [source, over, destination] = document.querySelectorAll('thead th .th-wrap')

    expect(await dragByTouch(source, over, destination)).toEqual(DRAG_EVENTS)
})
