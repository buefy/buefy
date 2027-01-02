import { mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'

import Buefy, { BAutocomplete, defineCssAdapter } from '../../index'
import type { CssAdapterFunction } from '../../index'

/*
 * With an adapter, `dropdown-content` and `dropdown-footer` are not Buefy's. An app can have them in
 * a slot, for example from Bulma's own HTML.
 */
describe('BAutocomplete with an adapter and its usual classes in a slot', () => {
    let wrapper: VueWrapper
    afterEach(() => wrapper.unmount())

    /** jsdom has no layout. */
    const setSize = (element: Element, sizes: Record<string, number>) => {
        for (const name in sizes) Object.defineProperty(element, name, { value: sizes[name] })
    }

    const show = (slots: Record<string, string>, adapters: CssAdapterFunction[] = [() => 'z']) => {
        wrapper = mount(BAutocomplete, {
            attachTo: document.body,
            props: { data: ['One', 'Two'], openOnFocus: true, checkInfiniteScroll: true },
            slots,
            global: { plugins: [[Buefy, { cssAdapter: adapters.map(defineCssAdapter) }]] },
        })
        const box = wrapper.get('[role="listbox"]').element.parentElement!
        return { box, mine: wrapper.get('#mine').element }
    }
    const scrolls = (element: Element) => {
        element.dispatchEvent(new Event('scroll'))
        return wrapper.emitted('infinite-scroll')?.length ?? 0
    }

    it('listens to its own list', () => {
        const { box, mine } = show({ header: '<div class="dropdown-content" id="mine" />' })
        for (const element of [box, mine]) setSize(element, { clientHeight: 50, scrollHeight: 60 })
        setSize(box.parentElement!, { clientHeight: 60 })
        setSize(mine.parentElement!, { clientHeight: 60 })
        expect(scrolls(mine)).toBe(0)
        expect(scrolls(box)).toBe(1)
    })

    it('measures its own footer', () => {
        const { box, mine } = show({
            header: '<div class="dropdown-footer" id="mine" />',
            footer: 'Footer',
        })
        setSize(box, { clientHeight: 100, scrollHeight: 300 })
        setSize(box.parentElement!, { clientHeight: 100 })
        setSize(mine, { clientHeight: 500 })
        expect(scrolls(box)).toBe(0)
        box.scrollTop = 200
        expect(scrolls(box)).toBe(1)
    })

    // as always without an adapter, for components that extend this one
    it('finds a footer by its class if the list of adapters is empty', () => {
        const header = '<div class="dropdown-footer" id="mine" />'
        const { box, mine } = show({ header, footer: 'Footer' }, [])
        setSize(box, { clientHeight: 100, scrollHeight: 300 })
        setSize(box.parentElement!, { clientHeight: 100 })
        setSize(mine, { clientHeight: 500 })
        expect(scrolls(box)).toBe(1)
    })

    it('scrolls its own list to the hovered option', async () => {
        const { box } = show({ header: '<div class="dropdown-content" id="mine" />' })
        const [, second] = wrapper.findAll('[role="option"]')
        setSize(box, { clientHeight: 100 })
        setSize(second.element, { clientHeight: 20, offsetTop: 150 })
        const input = wrapper.get('input')
        await input.trigger('focus')
        await input.trigger('keydown', { key: 'ArrowDown' })
        await input.trigger('keydown', { key: 'ArrowDown' })
        expect(second.attributes('aria-selected')).toBe('true')
        expect(box.scrollTop).toBe(70)
    })
})

describe('BAutocomplete with an adapter and its list in the body', () => {
    it('updates the classes in the body while the list is open', async () => {
        const adapter = defineCssAdapter((part) => {
            if (part.name === 'autocomplete') return `at-${part.state.position}`
        })
        const wrapper = mount(BAutocomplete, {
            attachTo: document.body,
            props: {
                data: ['One'],
                openOnFocus: true,
                appendToBody: true,
                dropdownPosition: 'bottom' as const,
            },
            global: { plugins: [[Buefy, { cssAdapter: adapter }]] },
        })
        await wrapper.get('input').trigger('focus')
        const body = document.querySelector('[role="listbox"]')!.closest('body > div')!
        const before = body.className
        await wrapper.setProps({ dropdownPosition: 'top' })
        expect([before, body.className]).toEqual(['at-bottom', 'at-top'])
        wrapper.unmount()
    })
})
