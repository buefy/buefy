import { createApp } from 'vue'
import { describe, expect, it, onTestFinished } from 'vitest'
import { userEvent } from 'vitest/browser'

import { createTestApp } from './app'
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
