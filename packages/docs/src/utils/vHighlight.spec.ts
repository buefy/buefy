import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'

type Callback = (entries: { isIntersecting: boolean; target: Element }[]) => void

let show: Callback
const observe = vi.fn()
const unobserve = vi.fn()

beforeEach(() => {
    vi.resetModules()
    vi.stubGlobal(
        'IntersectionObserver',
        class {
            observe = observe
            unobserve = unobserve
            constructor(callback: Callback) {
                show = callback
            }
        },
    )
})
afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
})

async function mountCode(directive: string) {
    const { default: highlight } = await import('./vHighlight')
    return mount(
        {
            props: { code: { type: String, default: 'const a = 1' } },
            template: `<pre ${directive}><code class="typescript">{{ code }}</code></pre>`,
        },
        { global: { directives: { highlight } } },
    )
}

describe('v-highlight', () => {
    it('colors code at once, and again when it changes', async () => {
        const wrapper = await mountCode('v-highlight')
        expect(wrapper.find('.hljs-keyword').text()).toBe('const')
        await wrapper.setProps({ code: 'let b = 2' })
        expect(wrapper.find('.hljs-keyword').text()).toBe('let')
        expect(observe).not.toHaveBeenCalled()
    })

    it('waits until the code is near the window', async () => {
        const wrapper = await mountCode('v-highlight.lazy')
        const target = wrapper.element
        // The padding is there from the start
        expect(wrapper.get('code').classes()).toContain('hljs')
        show([{ isIntersecting: false, target }])
        await wrapper.setProps({ code: 'let b = 2' })
        expect(wrapper.find('.hljs-keyword').exists()).toBe(false)

        show([{ isIntersecting: true, target }])
        expect(wrapper.find('.hljs-keyword').text()).toBe('let')
        expect(unobserve).toHaveBeenCalledWith(target)
        await wrapper.setProps({ code: 'const c = 3' })
        expect(wrapper.find('.hljs-keyword').text()).toBe('const')
    })

    it('colors all of it for print', async () => {
        const wrapper = await mountCode('v-highlight.lazy')
        window.dispatchEvent(new Event('beforeprint'))
        expect(wrapper.find('.hljs-keyword').exists()).toBe(true)
    })

    it('forgets code that has left the page', async () => {
        const wrapper = await mountCode('v-highlight.lazy')
        const target = wrapper.element
        wrapper.unmount()
        expect(unobserve).toHaveBeenCalledWith(target)
        show([{ isIntersecting: true, target }])
        expect(target.querySelector('.hljs-keyword')).toBeNull()
    })
})
