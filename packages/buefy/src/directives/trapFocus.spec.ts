import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, withDirectives } from 'vue'
import trapFocus from './trapFocus'

// A `.trapped` div with v-trap-focus, holding a `.first` and a `.last` button
const Trapped = defineComponent({
    props: {
        // the directive value
        on: { type: Boolean, default: true },
        // use a bare `v-trap-focus` (no value) instead
        bare: Boolean,
        // false renders a placeholder instead of the buttons
        show: { type: Boolean, default: true },
        // false renders only a programmatically focusable (tabindex -1) child
        tabbable: { type: Boolean, default: true },
        label: { type: String, default: 'first' },
    },
    render() {
        let children
        if (!this.tabbable) {
            children = [h('span', { class: 'prog', tabindex: '-1' }, 'x')]
        } else if (this.show) {
            children = [
                h('button', { class: 'first' }, this.label),
                h('button', { class: 'last' }, 'last'),
            ]
        } else {
            children = [h('span', 'loading')]
        }
        // wrapped in a <section> so the trapped <div> is not the mount root,
        // which @vue/test-utils decorates with its own listeners
        return h('section', [
            withDirectives(h('div', { class: 'trapped' }, children), [
                this.bare ? [trapFocus] : [trapFocus, this.on],
            ]),
        ])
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
        const wrapper = mount(Trapped, { attachTo: document.body, props: { on: false } })
        await wrapper.setProps({ on: true })
        expect(tabFromLast(wrapper)).toBe(wrapper.find('.first').element)
        wrapper.unmount()
    })

    it('stops trapping when the value changes from true to false', async () => {
        const wrapper = mount(Trapped, { attachTo: document.body, props: { on: true } })
        await wrapper.setProps({ on: false })
        expect(tabFromLast(wrapper)).toBe(wrapper.find('.last').element)
        wrapper.unmount()
    })

    it('traps focusable content rendered after mount', async () => {
        const wrapper = mount(Trapped, { attachTo: document.body, props: { show: false } })
        await wrapper.setProps({ show: true })
        expect(tabFromLast(wrapper)).toBe(wrapper.find('.first').element)
        wrapper.unmount()
    })

    it('adds the keydown handler only once across re-renders and removes it on unmount', async () => {
        const added = vi.spyOn(HTMLElement.prototype, 'addEventListener')
        const removed = vi.spyOn(HTMLElement.prototype, 'removeEventListener')
        const wrapper = mount(Trapped, { attachTo: document.body, props: { show: false } })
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
        const wrapper = mount(Trapped, { attachTo: document.body, props: { bare: true } })
        await wrapper.setProps({ label: 'b' })

        pressTab(wrapper.find<HTMLElement>('.last').element)
        expect(document.activeElement).toBe(wrapper.find('.first').element)
        wrapper.unmount()
    })

    it('goes back to the end from a button that Tab skips before the first one', () => {
        const wrapper = mount(Trapped, { attachTo: document.body })
        const [skipped, only] = ['.first', '.last'].map(
            (el) => wrapper.find<HTMLElement>(el).element,
        )
        skipped.tabIndex = -1
        only.focus()
        skipped.focus()
        pressTab(skipped, true)
        expect(document.activeElement).toBe(only)
        wrapper.unmount()
    })

    it('leaves out buttons that Tab skips, unless there are no others', () => {
        const wrapper = mount(Trapped, { attachTo: document.body })
        const [first, last] = ['.first', '.last'].map((el) => wrapper.find<HTMLElement>(el).element)
        last.tabIndex = -1
        pressTab(first)
        expect(document.activeElement).toBe(first)
        pressTab(first, true)
        expect(document.activeElement).toBe(first)

        first.tabIndex = -1
        pressTab(first, true)
        expect(document.activeElement).toBe(last)
        wrapper.unmount()
    })

    it('lets Tab through when there are no tabbable elements', () => {
        // only a programmatically focusable child: nothing to trap, so the key
        // event must not be cancelled (and must not throw)
        const wrapper = mount(Trapped, { attachTo: document.body, props: { tabbable: false } })
        const target = wrapper.find<HTMLElement>('.prog').element
        target.focus()
        const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })

        expect(() => target.dispatchEvent(event)).not.toThrow()
        expect(event.defaultPrevented).toBe(false)
        wrapper.unmount()
    })

    it('wraps backwards from what comes before the first tabbable element', () => {
        // e.g. the root of a modal, or a title that the app focuses
        const Page = {
            directives: { trapFocus },
            template: `<section><div v-trap-focus class="trapped" tabindex="-1">
                <h1 tabindex="-1">Title</h1><button class="first" /><button class="last" />
            </div></section>`,
        }
        const wrapper = mount(Page, { attachTo: document.body })
        for (const selector of ['.trapped', 'h1']) {
            pressTab(wrapper.find<HTMLElement>(selector).element, true)
            expect(document.activeElement).toBe(wrapper.find('.last').element)
        }
        wrapper.unmount()
    })

    it('skips a button that Tab skips, unless there is nothing else', async () => {
        const Page = {
            directives: { trapFocus },
            props: { more: { type: Boolean, default: true } },
            template: `<section><div v-trap-focus>
                <button v-if="more" class="first" /><button v-if="more" class="last" />
                <button class="skipped" tabindex="-1" />
            </div></section>`,
        }
        const wrapper = mount(Page, { attachTo: document.body })
        const element = (selector: string) => wrapper.find<HTMLElement>(selector).element
        pressTab(element('.last'))
        expect(document.activeElement).toBe(element('.first'))
        pressTab(element('.first'), true)
        expect(document.activeElement).toBe(element('.last'))

        await wrapper.setProps({ more: false })
        const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
        element('.skipped').dispatchEvent(event)
        expect(event.defaultPrevented).toBe(true)
        wrapper.unmount()
    })

    it('leaves Tab to the browser before the last tabbable element', () => {
        const Page = {
            directives: { trapFocus },
            template: `<section><div v-trap-focus class="trapped" tabindex="-1">
                <h1 tabindex="-1">Title</h1><button class="first" />
                <p class="middle" tabindex="-1" /><button class="last" />
                <p class="end" tabindex="-1" />
            </div></section>`,
        }
        const wrapper = mount(Page, { attachTo: document.body })
        const element = (selector: string) => wrapper.find<HTMLElement>(selector).element
        for (const selector of ['.trapped', 'h1', '.middle']) {
            pressTab(element(selector))
            expect(document.activeElement).toBe(element(selector))
        }
        pressTab(element('.end'))
        expect(document.activeElement).toBe(element('.first'))
        wrapper.unmount()
    })

    it('keeps the focus inside if Tab skips every button', () => {
        const Page = {
            directives: { trapFocus },
            template: `<section><div v-trap-focus>
                <button class="a" tabindex="-1" /><button class="b" tabindex="-1" />
                <button class="c" tabindex="-1" />
            </div></section>`,
        }
        const wrapper = mount(Page, { attachTo: document.body })
        const element = (selector: string) => wrapper.find<HTMLElement>(selector).element
        for (const selector of ['.b', '.c']) {
            pressTab(element(selector))
            expect(document.activeElement).toBe(element('.a'))
        }
        wrapper.unmount()
    })

    it('leaves Tab to a trap inside of another one', () => {
        const Page = {
            directives: { trapFocus },
            template: `<section><div v-trap-focus><button />
                <div v-trap-focus><button class="inner" /><p tabindex="-1" /></div>
            </div></section>`,
        }
        const wrapper = mount(Page, { attachTo: document.body })
        pressTab(wrapper.find<HTMLElement>('p').element)
        expect(document.activeElement).toBe(wrapper.find('.inner').element)
        wrapper.unmount()
    })

    it('keeps Tab in an inner trap at the end or the start of the outer one', () => {
        const Page = {
            directives: { trapFocus },
            template: `<section><div v-trap-focus>
                <div v-trap-focus><button id="a" /><button id="b" /></div>
                <button />
                <div v-trap-focus><button id="c" /><button id="d" /></div>
            </div></section>`,
        }
        const wrapper = mount(Page, { attachTo: document.body })
        const element = (id: string) => wrapper.find<HTMLElement>(`#${id}`).element
        pressTab(element('d'))
        expect(document.activeElement).toBe(element('c'))
        pressTab(element('a'), true)
        expect(document.activeElement).toBe(element('b'))
        wrapper.unmount()
    })

    it('leaves a key alone that something inside has handled', () => {
        const Page = {
            directives: { trapFocus },
            template: `<section><div v-trap-focus>
                <h1 tabindex="-1" @keydown.prevent>Title</h1><button /><button />
            </div></section>`,
        }
        const wrapper = mount(Page, { attachTo: document.body })
        const title = wrapper.find<HTMLElement>('h1').element
        pressTab(title, true)
        expect(document.activeElement).toBe(title)
        wrapper.unmount()
    })

    it('does not look for elements when another key is pressed', () => {
        const wrapper = mount(Trapped, { attachTo: document.body })
        const last = wrapper.find('.last').element
        const query = vi.spyOn(Element.prototype, 'querySelectorAll')
        last.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }))
        expect(query).not.toHaveBeenCalled()
        query.mockRestore()
        wrapper.unmount()
    })
})
