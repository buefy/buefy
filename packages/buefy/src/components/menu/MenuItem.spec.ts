import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BMenuItem from '@components/menu/MenuItem.vue'

let wrapper: VueWrapper<InstanceType<typeof BMenuItem>>

describe('BMenuItem', () => {
    beforeEach(() => {
        wrapper = shallowMount(BMenuItem)
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BMenuItem')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('sets newActive when modelValue is changed', async () => {
        await wrapper.setProps({ modelValue: true })
        expect(wrapper.vm.newActive).toBeTruthy()
    })

    it('sets newExpanded when expanded is changed', async () => {
        await wrapper.setProps({ expanded: true })
        expect(wrapper.vm.newExpanded).toBeTruthy()
    })

    it('manage onClick', async () => {
        wrapper.vm.reset = vi.fn()

        await wrapper.setProps({ disabled: true })
        wrapper.vm.onClick()

        await wrapper.setProps({ disabled: false })
        wrapper.vm.onClick()

        expect(wrapper.vm.reset).toHaveBeenCalledTimes(1)
        expect(wrapper.vm.newExpanded).toBeTruthy()
        expect(wrapper.emitted()['update:expanded'][0]).toContainEqual(true)
    })

    describe('for the keyboard', () => {
        type Options = {
            attrs?: Record<string, unknown>
            props?: Record<string, unknown>
            slots?: Record<string, string>
        }
        const RouterLink = { template: '<a href="/x"><slot /></a>' }
        const children = { default: '<li />' }
        const attributesOf = (options: Options) => {
            const item = mount(BMenuItem, options).find('li > *')
            return Object.fromEntries(
                ['role', 'tabindex', 'aria-disabled', 'aria-expanded'].flatMap((name) =>
                    item.attributes(name) === undefined ? [] : [[name, item.attributes(name)]],
                ),
            )
        }

        it.each([
            ['an item without link', {}, { role: 'button', tabindex: '0' }],
            ['a link', { attrs: { href: '#' } }, {}],
            ['a router link', { props: { tag: RouterLink } }, {}],
            ['a button', { props: { tag: 'button' } }, {}],
            [
                'a menu item in the sense of ARIA',
                { props: { ariaRole: 'menuitem' } },
                { role: 'button', tabindex: '0' },
            ],
            [
                'a closed submenu',
                { slots: children },
                { role: 'button', tabindex: '0', 'aria-expanded': 'false' },
            ],
            [
                'an open submenu of a router link',
                { props: { tag: RouterLink, expanded: true }, slots: children },
                { 'aria-expanded': 'true' },
            ],
            [
                'a disabled item',
                { props: { disabled: true } },
                { role: 'button', tabindex: '-1', 'aria-disabled': 'true' },
            ],
            [
                'a disabled link',
                { props: { disabled: true }, attrs: { href: '#' } },
                { tabindex: '-1', 'aria-disabled': 'true' },
            ],
            [
                'attributes of the app',
                { attrs: { role: 'link', tabindex: '3', 'aria-expanded': 'true' } },
                { role: 'link', tabindex: '3', 'aria-expanded': 'true' },
            ],
            // `$attrs` doesn't tell that this is only for Escape
            ['an app with a key listener', { attrs: { onKeydown: vi.fn() }, slots: children }, {}],
            [
                'a role and a key listener of the app',
                { attrs: { onKeyup: vi.fn(), role: 'button' }, slots: children },
                { role: 'button', 'aria-expanded': 'false' },
            ],
            [
                'a link with a key listener of the app',
                { attrs: { onKeyup: vi.fn(), href: '#' }, slots: children },
                { 'aria-expanded': 'false' },
            ],
        ])('has the right attributes for %s', (_name, options, expected) => {
            expect(attributesOf(options)).toEqual(expected)
        })

        const press = async (key: string, options: Options = {}, rest = {}) => {
            const onClick = vi.fn()
            const { attrs, ...others } = options
            const wrapper = mount(BMenuItem, { attrs: { onClick, ...attrs }, ...others })
            await wrapper.find('li > *').trigger('keydown', { key, ...rest })
            return { onClick, wrapper }
        }

        it.each(['Enter', ' '])('clicks once with "%s"', async (key) => {
            const { onClick, wrapper } = await press(key, { slots: children })

            expect(onClick).toHaveBeenCalledTimes(1)
            expect(onClick.mock.calls[0][0]).toBeInstanceOf(MouseEvent)
            expect(wrapper.emitted('update:expanded')).toEqual([[true]])
            expect(wrapper.find('li > a').attributes('aria-expanded')).toBe('true')
        })

        it.each([
            ['another key', 'a', {}, {}],
            ['a held key', 'Enter', {}, { repeat: true }],
            ['a disabled item', 'Enter', { props: { disabled: true } }, {}],
            ['a link', 'Enter', { attrs: { href: '#' } }, {}],
            ['a button', 'Enter', { props: { tag: 'button' } }, {}],
            ['an app with a keydown listener', 'Enter', { attrs: { onKeydown: vi.fn() } }, {}],
            ['an app with a keyup listener', 'Enter', { attrs: { onKeyupOnce: vi.fn() } }, {}],
        ])('does not click for %s', async (_name, key, options, rest) => {
            const { onClick, wrapper } = await press(key, options, rest)

            expect(onClick).not.toHaveBeenCalled()
            expect(wrapper.emitted('update:expanded')).toBeUndefined()
        })

        it('leaves the keys to an input in the label', async () => {
            const wrapper = mount(BMenuItem, { slots: { label: '<input>' } })
            const event = new KeyboardEvent('keydown', {
                key: ' ',
                bubbles: true,
                cancelable: true,
            })
            wrapper.find('input').element.dispatchEvent(event)

            expect(event.defaultPrevented).toBe(false)
            expect(wrapper.emitted('update:expanded')).toBeUndefined()
        })
    })

    it.each([
        ['toggles with v-model:expanded', 'v-model:expanded="open"', [false, true, false]],
        ['stays open with only expanded', 'expanded', [true, true, true]],
        ['toggles without the prop', '', [true, false, true]],
    ])('%s', async (_name, attributes, states) => {
        const menu = mount({
            components: { BMenuItem },
            data: () => ({ open: true }),
            template: `<b-menu-item label="A" ${attributes}><li /></b-menu-item>`,
        })
        const link = menu.find('a')
        for (const state of states) {
            await link.trigger('click')
            expect(link.attributes('aria-expanded')).toBe(String(state))
        }
        expect(menu.findComponent(BMenuItem).emitted('update:expanded')).toEqual(
            states.map((state) => [state]),
        )
    })

    describe('with fallthrough attributes', () => {
        const attrs = {
            class: 'fallthrough-class',
            style: 'font-size: 2rem;',
            id: 'fallthrough-id',
        }

        it('should apply class, style, and id to the root <li> element, if compatFallthrough is true (default)', () => {
            const wrapper = shallowMount(BMenuItem, {
                attrs,
                props: {
                    tag: 'a',
                },
            })

            const root = wrapper.find('li')
            expect(root.classes(attrs.class)).toBe(true)
            expect(root.attributes('style')).toBe(attrs.style)
            expect(root.attributes('id')).toBe(attrs.id)

            const tag = wrapper.find('a')
            expect(tag.classes(attrs.class)).toBe(false)
            expect(tag.attributes('style')).toBeUndefined()
            expect(tag.attributes('id')).toBeUndefined()
        })

        it('should apply class, style, and id to the underlying tag, if compatFallthrough is false', () => {
            const wrapper = shallowMount(BMenuItem, {
                attrs,
                props: {
                    tag: 'a',
                    compatFallthrough: false,
                },
            })

            const root = wrapper.find('li')
            expect(root.classes(attrs.class)).toBe(false)
            expect(root.attributes('style')).toBeUndefined()
            expect(root.attributes('id')).toBeUndefined()

            const tag = wrapper.find('a')
            expect(tag.classes(attrs.class)).toBe(true)
            expect(tag.attributes('style')).toBe(attrs.style)
            expect(tag.attributes('id')).toBe(attrs.id)
        })
    })
})
