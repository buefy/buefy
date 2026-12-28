import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { defineComponent } from 'vue'

import { useSteadyFocus } from './useSteadyFocus'

const Page = defineComponent({
    setup: useSteadyFocus,
    template: '<textarea /><iframe title="Result" @move="onFramePointer" />',
})
let page: ReturnType<typeof mount>
let editor: HTMLElement
let frame: HTMLElement

beforeEach(() => {
    vi.useFakeTimers()
    page = mount(Page, { attachTo: document.body })
    editor = page.get('textarea').element
    frame = page.get('iframe').element
    editor.focus()
})
afterEach(() => {
    page.unmount()
    vi.useRealTimers()
})

const press = (key: string) =>
    editor.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
function moveToFrame(wait: number) {
    vi.advanceTimersByTime(wait)
    frame.focus()
    window.dispatchEvent(new Event('blur'))
    vi.runAllTimers()
}

it('returns the focus that the result takes while somebody types', () => {
    press('a')
    moveToFrame(1000)
    expect(document.activeElement).toBe(editor)
})

it('is not misled by a mouse that rests on the result', () => {
    frame.dispatchEvent(new Event('move'))
    press('a')
    moveToFrame(1000)
    expect(document.activeElement).toBe(editor)
})

it('forgets a mouse that has left the result', () => {
    press('a')
    frame.dispatchEvent(new Event('move'))
    editor.dispatchEvent(new Event('pointermove', { bubbles: true }))
    moveToFrame(1000)
    expect(document.activeElement).toBe(editor)
})

it.each<[string, string, number, string?]>([
    ['Tab', 'Tab', 10],
    ['a pause', 'a', 3000],
    ['the mouse, which this page sees', 'a', 1000, 'pointerover'],
    ['the mouse, which only the result sees', 'a', 1000, 'move'],
])('lets the reader go to the result: %s', (_, key, wait, event) => {
    press(key)
    if (event) frame.dispatchEvent(new Event(event, { bubbles: true }))
    moveToFrame(wait)
    expect(document.activeElement).toBe(frame)
})
