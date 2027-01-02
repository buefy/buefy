import { nextTick } from 'vue'

/** jsdom has no drags. The table only makes these, and the parts don't depend on them. */
const globals = {
    DataTransfer: class {},
    DragEvent: class extends Event {},
}

/** Drags a row of a table with a finger, which shows a copy of it. */
export const dragRow = async (row: HTMLElement) => {
    for (const [name, value] of Object.entries(globals)) {
        if (!(name in window)) Object.assign(globalThis, { [name]: value })
    }
    document.elementFromPoint ??= () => null
    const touches = [{ identifier: 1, clientX: 0, clientY: 0, target: row }]
    const send = async (type: string) => {
        const event = new Event(type, { bubbles: true, cancelable: true })
        row.dispatchEvent(Object.assign(event, { touches, changedTouches: touches }))
        await nextTick()
    }
    // only a row that was tapped moves with a finger
    row.click()
    await nextTick()
    await send('touchstart')
    await send('touchmove')
}
