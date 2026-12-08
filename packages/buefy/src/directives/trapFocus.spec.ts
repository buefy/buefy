import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, withDirectives } from 'vue'
import trapFocus from './trapFocus'

const Trapped = defineComponent({
    render() {
        return withDirectives(
            h('div', [
                h('button', { class: 'first' }, 'first'),
                h('button', { class: 'last' }, 'last'),
            ]),
            [[trapFocus, true]],
        )
    },
})

function pressTab(target: HTMLElement, shiftKey = false) {
    target.focus()
    target.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true }),
    )
}

describe('v-trap-focus', () => {
    afterEach(() => {
        document.body.innerHTML = ''
    })

    it('wraps focus from the last to the first focusable element', () => {
        const wrapper = mount(Trapped, { attachTo: document.body })
        pressTab(wrapper.find<HTMLElement>('.last').element)
        expect(document.activeElement).toBe(wrapper.find('.first').element)
        wrapper.unmount()
    })

    it('keeps trapping focus in one element after another trapped element unmounts', () => {
        const first = mount(Trapped, { attachTo: document.body })
        const second = mount(Trapped, { attachTo: document.body })

        first.unmount()

        pressTab(second.find<HTMLElement>('.last').element)
        expect(document.activeElement).toBe(second.find('.first').element)
        pressTab(second.find<HTMLElement>('.first').element, true)
        expect(document.activeElement).toBe(second.find('.last').element)
        second.unmount()
    })

    it('removes the handler of the element being unmounted', () => {
        // Regression for #3846: the handler was stored in a single module-level
        // variable, so unmounting an earlier element tried to remove the most recent
        // element's handler and left its own attached, retaining the detached element
        const first = mount(Trapped, { attachTo: document.body })
        const second = mount(Trapped, { attachTo: document.body })
        const firstRoot = first.element as HTMLElement
        const firstLast = first.find<HTMLElement>('.last').element

        first.unmount()
        // re-attach the detached element to observe whether its listener is gone
        document.body.appendChild(firstRoot)
        pressTab(firstLast)
        expect(document.activeElement).toBe(firstLast)
        second.unmount()
    })
})
