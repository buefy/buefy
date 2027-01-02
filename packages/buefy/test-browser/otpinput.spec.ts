import { createApp } from 'vue'
import { describe, expect, it, onTestFinished } from 'vitest'
import { cdp, server, userEvent } from 'vitest/browser'

import { createTestApp } from './app'
import { findTestDocument, type DomNode } from './emulate'
import { part } from '../test-adapters/parts'
import { mount } from './mount'

const find = <T extends HTMLElement = HTMLElement>(
    selector: string,
    root: ParentNode = document,
) => {
    const element = root.querySelector<T>(selector)
    if (!element) throw new Error(`Nothing matches ${selector}`)
    return element
}
const field = (root?: ParentNode) => find<HTMLInputElement>('.b-otpinput-native', root)
const cells = (root: ParentNode = document) =>
    Array.from(root.querySelectorAll('.b-otpinput-cell'), (cell) => cell.textContent?.trim())
const code = (root?: ParentNode) => cells(root).join('')

/** Sets pseudo-classes that a script can't, such as `:autofill`. */
const forceState = async (selector: string, forcedPseudoClasses: string[]) => {
    const session = cdp() as unknown as {
        send: (method: string, params?: object) => Promise<{ root: DomNode; nodeId: number }>
    }
    await session.send('DOM.enable')
    await session.send('CSS.enable')
    const { root } = await session.send('DOM.getDocument', { depth: -1, pierce: true })
    const { nodeId } = await session.send('DOM.querySelector', {
        nodeId: findTestDocument(root)!.nodeId,
        selector,
    })
    await session.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses })
}

describe('a reset of the form', () => {
    const template = `<form><b-otpinput name="code" aria-label="Code" v-model="state.code" />
        <button type="reset">Reset</button></form>`

    it.each(['a click', 'a script'])('by %s clears the boxes and the model', async (by) => {
        const state = mount(template, { code: '123' })
        const form = find<HTMLFormElement>('form')
        if (by === 'a click') await userEvent.click(find('button'))
        else form.reset()
        await expect.poll(() => state.code).toBe('')
        await expect.poll(() => code()).toBe('')
        expect(field().value).toBe('')
        expect(new FormData(form).get('code')).toBe('')

        await userEvent.click(field())
        await userEvent.keyboard('45')
        await expect.poll(() => state.code).toBe('45')
        expect(code()).toBe('45')
    })

    // unlike with `form.reset()`, Vue renders what the listener sets before the browser resets
    it('sends the code that the app sets after a click on a reset button', async () => {
        const state = mount(
            `<form @reset="state.code = '42'"><b-otpinput aria-label="Code" name="code" v-model="state.code" />
                <button type="reset">Reset</button></form>`,
            { code: '123' },
        )
        await userEvent.click(find('button'))
        await new Promise((resolve) => setTimeout(resolve, 50))
        expect(state.code).toBe('42')
        expect(code()).toBe('42')
        expect(new FormData(find<HTMLFormElement>('form')).get('code')).toBe('42')
    })

    it('is noticed in a shadow root', async () => {
        const host = document.createElement('div')
        const root = host.attachShadow({ mode: 'open' })
        document.body.append(host)
        const app = createTestApp(
            `<form><b-otpinput aria-label="Code" model-value="123" /></form>`,
            createApp,
        )
        // the types of Vue leave out what it supports
        app.mount(root as unknown as Element)
        onTestFinished(() => {
            app.unmount()
            host.remove()
        })
        expect(code(root)).toBe('123')
        find<HTMLFormElement>('form', root).reset()
        await expect.poll(() => code(root)).toBe('')
    })
})

describe.each(['ltr', 'rtl'])('the arrow keys in %s', (dir) => {
    it.each([
        ['{ArrowLeft}', [1, 4], [1, 1]],
        ['{ArrowRight}', [1, 4], [4, 4]],
        ['{ArrowLeft}', [2, 2], [1, 1]],
        ['{ArrowRight}', [2, 2], [3, 3]],
        ['{Shift>}{ArrowLeft}{/Shift}', [2, 2], [1, 2]],
        ['{Shift>}{ArrowRight}{/Shift}', [2, 2], [2, 3]],
    ])('%s goes the way it points, from %j to %j', async (keys, [start, end], expected) => {
        mount(
            `<div dir="${dir}"><b-otpinput aria-label="Code" model-value="123456" />
                <input id="native" dir="ltr" value="123456" /></div>`,
        )
        // the same as in an input of the browser
        for (const input of [field(), find<HTMLInputElement>('#native')]) {
            input.focus()
            input.setSelectionRange(start, end)
            await userEvent.keyboard(keys)
            expect([input.selectionStart, input.selectionEnd]).toEqual(expected)
        }
    })
})

// Only Chromium can be told to treat an input as filled in by the browser
it.runIf(server.browser === 'chromium')('hides the look of autofill, not the focus', async () => {
    mount(`<b-otpinput aria-label="Code" model-value="123" />`)
    await userEvent.click(field())
    await expect.poll(() => cells().length).toBe(6)
    expect(getComputedStyle(field()).opacity).toBe('1')

    await forceState('.b-otpinput-native', ['autofill'])
    expect(field().matches(':autofill')).toBe(true)
    expect(getComputedStyle(field()).opacity).toBe('0')

    expect(document.activeElement).toBe(field())
    const cell = find(part('otpinput.cell', 'focused'))
    expect(cell.checkVisibility({ opacityProperty: true })).toBe(true)
    expect(getComputedStyle(cell).boxShadow).toContain('3px')
    expect(getComputedStyle(cell, '::after').borderInlineStartStyle).toBe('solid')
    await userEvent.keyboard('4')
    await expect.poll(() => code()).toBe('1234')
})
