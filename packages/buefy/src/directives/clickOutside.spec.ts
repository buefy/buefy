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
