import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, withDirectives } from 'vue'
import clickOutside, { instances } from './clickOutside'

function makeComponent(handler: (event: Event) => void) {
    return defineComponent({
        render() {
            return withDirectives(h('div', { class: 'inside' }, 'inside'), [
                [clickOutside, handler],
            ])
        },
    })
}

describe('v-click-outside', () => {
    it('calls the handler only for clicks outside the element', () => {
        const handler = vi.fn()
        const wrapper = mount(makeComponent(handler), { attachTo: document.body })

        wrapper.find('.inside').element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
        expect(handler).not.toHaveBeenCalled()

        document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }))
        expect(handler).toHaveBeenCalledTimes(1)
        wrapper.unmount()
    })

    it('stops calling the handler after unmount', () => {
        const handler = vi.fn()
        const wrapper = mount(makeComponent(handler), { attachTo: document.body })
        wrapper.unmount()

        document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }))
        expect(handler).not.toHaveBeenCalled()
    })

    it('swaps the handler on update (object form) and still cleans up on unmount', async () => {
        const Dynamic = defineComponent({
            props: { options: { type: [Function, Object], required: true } },
            render() {
                return withDirectives(h('div', { class: 'inside' }, 'inside'), [
                    [clickOutside, this.options],
                ])
            },
        })
        const before = instances.length
        const first = vi.fn()
        const second = vi.fn()
        const middleware = vi.fn(() => true)
        const wrapper = mount(Dynamic, {
            attachTo: document.body,
            props: { options: first },
        })

        await wrapper.setProps({ options: { handler: second, middleware } })
        document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }))
        expect(first).not.toHaveBeenCalled()
        expect(second).toHaveBeenCalledTimes(1)
        expect(middleware).toHaveBeenCalledTimes(1)

        wrapper.unmount()
        document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }))
        expect(second).toHaveBeenCalledTimes(1)
        expect(instances.length).toBe(before)
    })

    it('does not retain unmounted elements', () => {
        // Regression for #4103: unmounted instances were never removed from the
        // module-level list, keeping every element and its handlers alive
        const before = instances.length
        for (let i = 0; i < 5; i++) {
            mount(makeComponent(vi.fn()), { attachTo: document.body }).unmount()
        }
        expect(instances.length).toBe(before)
    })
})
