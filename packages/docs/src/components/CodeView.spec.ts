import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import CodeView from './CodeView.vue'

/** How wide the text is. The block itself is 300 pixels wide. */
let textWidth: number
let resized: () => void
const disconnect = vi.fn()

beforeEach(() => {
    // jsdom has no layout
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(300)
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(() => textWidth)
    vi.stubGlobal(
        'ResizeObserver',
        class {
            observe = vi.fn()
            disconnect = disconnect
            constructor(callback: () => void) {
                resized = callback
            }
        },
    )
    // The code is never near the window, so it keeps its own class and text
    vi.stubGlobal(
        'IntersectionObserver',
        class {
            observe = vi.fn()
            unobserve = vi.fn()
        },
    )
})

afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
})

async function mountCode(width: number, props = {}) {
    textWidth = width
    const wrapper = mount(CodeView, {
        props: { code: 'npm install buefy', lang: 'bash', ...props },
    })
    resized()
    await wrapper.vm.$nextTick()
    return wrapper
}

describe('CodeView', () => {
    it('can be reached with Tab, and has a name, when it scrolls', async () => {
        const code = (await mountCode(500, { expanded: true })).get('code')
        expect(code.attributes()).toMatchObject({
            tabindex: '0',
            role: 'group',
            'aria-label': 'Code, bash',
        })
    })

    it('is no Tab stop when all of the code is visible', async () => {
        const wrapper = await mountCode(300, { expanded: true })
        expect(wrapper.get('code').attributes()).toEqual({ class: 'bash hljs' })

        textWidth = 500
        resized()
        await wrapper.vm.$nextTick()
        expect(wrapper.get('code').attributes('tabindex')).toBe('0')
    })

    it('is no Tab stop while the code is hidden', async () => {
        const wrapper = await mountCode(500)
        expect(wrapper.get('code').attributes('tabindex')).toBeUndefined()

        await wrapper.get('.codeview-showcode').trigger('click')
        expect(wrapper.get('code').attributes('tabindex')).toBe('0')
    })

    it('has no buttons under the cover while the code is hidden', async () => {
        const wrapper = await mountCode(300)
        const texts = () => wrapper.findAll('button').map((button) => button.text())
        expect(texts()).toEqual(['Show code'])

        await wrapper.get('.codeview-showcode').trigger('click')
        expect(texts()).toEqual(['Copy', 'Hide', 'Hide code'])

        await wrapper.get('.codeview-hidecode').trigger('click')
        expect(texts()).toEqual(['Show code'])
    })

    it('keeps the focus in the block when the pressed button is gone', async () => {
        const wrapper = await mountCode(300)
        document.body.append(wrapper.element)
        await wrapper.get('.codeview-showcode').trigger('click')
        await wrapper.vm.$nextTick()
        expect(document.activeElement?.textContent).toBe('Copy')
        await wrapper.get('.codeview-hidecode').trigger('click')
        await wrapper.vm.$nextTick()
        expect(document.activeElement?.textContent).toBe('Show code')
        wrapper.unmount()
    })

    it('has only Copy when the code is always visible', async () => {
        const wrapper = await mountCode(300, { expanded: true })
        expect(wrapper.findAll('button').map((button) => button.text())).toEqual(['Copy'])
    })

    it('stops watching its size when it leaves the page', async () => {
        const wrapper = await mountCode(500)
        disconnect.mockClear()
        wrapper.unmount()
        expect(disconnect).toHaveBeenCalledOnce()
    })
})
