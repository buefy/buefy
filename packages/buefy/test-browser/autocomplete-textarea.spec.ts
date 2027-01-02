import { userEvent } from 'vitest/browser'
import { expect, it } from 'vitest'

import { mount } from './mount'
import { part } from '../test-adapters/parts'

/*
 * Enter and the arrow keys in an autocomplete with `type="textarea"`, where the browser needs them
 * too (#4743).
 */

const create = async (attributes = '', text = 'one\ntwo') => {
    const state = mount(
        `<b-autocomplete v-model="text" type="textarea" ${attributes}
            :data="['one more', 'two more']" @select="(item) => selected = item" />`,
        { text, selected: null as string | null },
    )
    const textarea = document.querySelector('textarea')!
    textarea.focus()
    textarea.setSelectionRange(text.length, text.length)
    // the list opens after the focus
    await new Promise((resolve) => setTimeout(resolve, 50))
    const line = () => textarea.value.slice(0, textarea.selectionStart).split('\n').length
    const isOpen = () => document.querySelector(part('autocomplete.menu'))!.checkVisibility()
    return { state, line, isOpen }
}

it('moves the cursor with the arrow keys while the list is closed', async () => {
    const { line, isOpen } = await create()
    expect(line()).toBe(2)
    await userEvent.keyboard('{ArrowUp}')
    expect(line()).toBe(1)
    await userEvent.keyboard('{ArrowDown}')
    expect(line()).toBe(2)
    expect(isOpen()).toBe(false)
})

it('moves the highlight while the list is open', async () => {
    const { state, line, isOpen } = await create('open-on-focus')
    expect(isOpen()).toBe(true)
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowUp}')
    expect(line()).toBe(2)
    expect(
        document.querySelector(part('autocomplete.option', 'highlighted'))!.textContent,
    ).toContain('one more')
    await userEvent.keyboard('{Enter}')
    expect(state).toEqual({ text: 'one more', selected: 'one more' })
})

it('adds a new line with Enter', async () => {
    const { state } = await create()
    await userEvent.keyboard('{Enter}a')
    expect(state).toEqual({ text: 'one\ntwo\na', selected: null })
})

it('adds a new line with Shift+Enter, or after Escape, with keep-first', async () => {
    const { state, isOpen } = await create('open-on-focus keep-first')
    expect(document.querySelector(part('autocomplete.option', 'highlighted'))).not.toBeNull()
    await userEvent.keyboard('{Shift>}{Enter}{/Shift}')
    expect(state).toEqual({ text: 'one\ntwo\n', selected: null })
    await userEvent.keyboard('{Escape}')
    await expect.poll(isOpen).toBe(false)
    await userEvent.keyboard('{Enter}')
    expect(state).toEqual({ text: 'one\ntwo\n\n', selected: null })
})
