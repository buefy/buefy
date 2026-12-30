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
