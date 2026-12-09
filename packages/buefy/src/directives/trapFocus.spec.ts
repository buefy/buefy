import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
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
        // variable, so unmounting an earlier element tried to remove the most recently
        // mounted element's handler instead of its own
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

describe('v-trap-focus updates (#4397)', () => {
    const Host = defineComponent({
        props: {
            on: { type: Boolean, default: true },
            show: { type: Boolean, default: true },
        },
        render() {
            // wrapped in a <section> so the trapped <div> is not the mount root,
            // which @vue/test-utils decorates with its own listeners
            return h('section', [
                withDirectives(
                    h(
                        'div',
                        { class: 'trapped' },
                        this.show
                            ? [
                                  h('button', { class: 'first' }, 'first'),
                                  h('button', { class: 'last' }, 'last'),
                              ]
                            : [h('span', 'loading')],
                    ),
                    [[trapFocus, this.on]],
                ),
            ])
        },
    })

    function tabFromLast(wrapper: ReturnType<typeof mount>) {
        const last = wrapper.find<HTMLElement>('.last').element
        pressTab(last)
        return document.activeElement
    }

    afterEach(() => {
        vi.restoreAllMocks()
        document.body.innerHTML = ''
    })

    it('starts trapping when the value changes from false to true', async () => {
        const wrapper = mount(Host, { attachTo: document.body, props: { on: false } })
        await wrapper.setProps({ on: true })
        expect(tabFromLast(wrapper)).toBe(wrapper.find('.first').element)
        wrapper.unmount()
    })

    it('stops trapping when the value changes from true to false', async () => {
        const wrapper = mount(Host, { attachTo: document.body, props: { on: true } })
        await wrapper.setProps({ on: false })
        expect(tabFromLast(wrapper)).toBe(wrapper.find('.last').element)
        wrapper.unmount()
    })

    it('traps focusable content rendered after mount', async () => {
        const wrapper = mount(Host, { attachTo: document.body, props: { show: false } })
        await wrapper.setProps({ show: true })
        expect(tabFromLast(wrapper)).toBe(wrapper.find('.first').element)
        wrapper.unmount()
    })

    it('adds the keydown handler only once across re-renders and removes it on unmount', async () => {
        const added = vi.spyOn(HTMLElement.prototype, 'addEventListener')
        const removed = vi.spyOn(HTMLElement.prototype, 'removeEventListener')
        const wrapper = mount(Host, { attachTo: document.body, props: { show: false } })
        await wrapper.setProps({ show: true })
        await wrapper.setProps({ show: false })
        await wrapper.setProps({ show: true })

        // only count listeners on the trapped element itself
        const el = wrapper.find('.trapped').element
        const keydownOn = (spy: typeof added | typeof removed) =>
            spy.mock.calls.filter(([type], i) => type === 'keydown' && spy.mock.contexts[i] === el)
        expect(keydownOn(added)).toHaveLength(1)

        wrapper.unmount()
        expect(keydownOn(removed)).toHaveLength(1)
    })
})

describe('v-trap-focus edge cases', () => {
    afterEach(() => {
        document.body.innerHTML = ''
    })

    it('keeps trapping after a re-render when used without a value', async () => {
        // a bare `v-trap-focus` defaults to on, in `updated` as well as on mount
        const Bare = defineComponent({
            props: { label: { type: String, default: 'a' } },
            render() {
                return h('section', [
                    withDirectives(
                        h('div', [
                            h('button', { class: 'first' }, this.label),
                            h('button', { class: 'last' }, 'last'),
                        ]),
                        [[trapFocus]],
                    ),
                ])
            },
        })
        const wrapper = mount(Bare, { attachTo: document.body })
        await wrapper.setProps({ label: 'b' })

        pressTab(wrapper.find<HTMLElement>('.last').element)
        expect(document.activeElement).toBe(wrapper.find('.first').element)
        wrapper.unmount()
    })

    it('lets Tab through when there are no tabbable elements', () => {
        // only a programmatically focusable child: nothing to trap, so the key
        // event must not be cancelled (and must not throw)
        const NoTabbables = defineComponent({
            render() {
                return withDirectives(
                    h('div', [h('span', { class: 'prog', tabindex: '-1' }, 'x')]),
                    [[trapFocus, true]],
                )
            },
        })
        const wrapper = mount(NoTabbables, { attachTo: document.body })
        const target = wrapper.find<HTMLElement>('.prog').element
        target.focus()
        const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })

        expect(() => target.dispatchEvent(event)).not.toThrow()
        expect(event.defaultPrevented).toBe(false)
        wrapper.unmount()
    })
})
