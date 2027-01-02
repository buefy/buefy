import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BNavbarDropdown from '@components/navbar/NavbarDropdown.vue'
import BNavbarItem from '@components/navbar/NavbarItem.vue'
import { part, stateClass } from '../../../test-adapters/parts'

let wrapper: VueWrapper<InstanceType<typeof BNavbarDropdown>>

describe('BNavbarDropdown', () => {
    beforeEach(() => {
        wrapper = shallowMount(BNavbarDropdown)
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BNavbarDropdown')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('sets newActive when active prop is changed', async () => {
        await wrapper.setProps({ active: true })
        expect(wrapper.vm.newActive).toBeTruthy()

        await wrapper.setProps({ active: false })
        expect(wrapper.vm.newActive).toBeFalsy()
    })

    it('sets newActive when menu is shown/closed', () => {
        wrapper.vm.showMenu()
        expect(wrapper.vm.newActive).toBeTruthy()

        wrapper.vm.closeMenu()
        expect(wrapper.vm.newActive).toBeFalsy()
    })

    describe('for the keyboard', () => {
        const mountLink = (options = {}) => {
            const wrapper = mount(BNavbarDropdown, options)
            return { wrapper, link: wrapper.find(part('navbar.dropdown-link')) }
        }

        it.each(['Enter', ' '])('toggles with "%s" and says whether it is open', async (key) => {
            const { wrapper, link } = mountLink()

            expect(link.attributes('role')).toBe('button')
            expect(link.attributes('aria-expanded')).toBe('false')
            for (const [index, expanded] of ['true', 'false'].entries()) {
                await link.trigger('keyup', { key })
                expect(link.attributes('aria-expanded')).toBe(expanded)
                expect(wrapper.emitted('active-change')).toHaveLength(index + 1)
            }
        })

        it.each([
            ['a link', { attrs: { href: '#' } }],
            ['a button', { props: { tag: 'button' } }],
        ])('leaves Enter to the browser for %s', async (_name, options) => {
            const { wrapper, link } = mountLink(options)

            expect(link.attributes('role')).toBeUndefined()
            // the browser clicks before the key is up
            await link.trigger('click')
            await link.trigger('keyup', { key: 'Enter' })
            expect(wrapper.emitted('active-change')).toEqual([[true]])
        })

        it('leaves Space to an app that listens to keys', async () => {
            const { wrapper, link } = mountLink({ attrs: { onKeyup: vi.fn() } })

            expect(link.attributes('role')).toBeUndefined()
            expect(link.attributes('aria-expanded')).toBeUndefined()
            await link.trigger('keyup', { key: ' ' })
            expect(wrapper.emitted('active-change')).toBeUndefined()
        })

        it.each([
            ['a link', { attrs: { onKeyup: vi.fn(), href: '#' } }],
            ['a role of the app', { attrs: { onKeyup: vi.fn(), role: 'button' } }],
        ])('says whether it is open with a key listener and %s', (_name, options) => {
            expect(mountLink(options).link.attributes('aria-expanded')).toBe('false')
        })

        it('leaves Space to an input in the label', async () => {
            const { wrapper } = mountLink({ slots: { label: '<input>' } })
            const event = new KeyboardEvent('keydown', {
                key: ' ',
                bubbles: true,
                cancelable: true,
            })

            wrapper.find('input').element.dispatchEvent(event)
            await wrapper.find('input').trigger('keyup', { key: ' ' })
            expect(event.defaultPrevented).toBe(false)
            expect(wrapper.emitted('active-change')).toBeUndefined()
        })
    })

    describe('without close-on-click', () => {
        const mountMenu = (props = {}) =>
            mount(
                {
                    components: { BNavbarDropdown, BNavbarItem },
                    data: () => ({ props }),
                    template: `
                        <b-navbar-dropdown label="Info" :close-on-click="false" v-bind="props">
                            <b-navbar-item href="#">About</b-navbar-item>
                        </b-navbar-dropdown>`,
                },
                { attachTo: document.body },
            )

        it('stays closed when clicking elsewhere on the page', async () => {
            const wrapper = mountMenu()

            document.body.click()
            await wrapper.vm.$nextTick()

            expect(wrapper.classes()).not.toContain(stateClass('navbar.dropdown', 'open'))
            expect(wrapper.findComponent(BNavbarDropdown).emitted('active-change')).toBeUndefined()
            wrapper.unmount()
        })

        it('stays open when clicking an item', async () => {
            const wrapper = mountMenu()

            await wrapper.find(part('navbar.dropdown-link')).trigger('click')
            await wrapper.find(part('navbar.item')).trigger('click')

            expect(wrapper.classes()).toContain(stateClass('navbar.dropdown', 'open'))
            wrapper.unmount()
        })

        it('is not pinned open by clicking an item of a hoverable menu', async () => {
            const wrapper = mountMenu({ hoverable: true })

            await wrapper.find(part('navbar.item')).trigger('click')

            expect(wrapper.classes()).toContain(stateClass('navbar.dropdown', 'hoverable'))
            expect(wrapper.classes()).not.toContain(stateClass('navbar.dropdown', 'open'))
            wrapper.unmount()
        })
    })

    describe('with fallthrough attributes', () => {
        const attrs = {
            class: 'fallthrough-class',
            style: 'font-size: 2rem;',
            id: 'fallthrough-id',
        }

        it('should apply class, style, and id to the root <div> element if compatFallthrough is true (default)', () => {
            const wrapper = shallowMount(BNavbarDropdown, {
                attrs,
                props: {
                    tag: 'a',
                },
            })

            const root = wrapper.find(part('navbar.dropdown'))
            expect(root.classes(attrs.class)).toBe(true)
            expect(root.attributes('style')).toBe(attrs.style)
            expect(root.attributes('id')).toBe(attrs.id)

            const tag = wrapper.find(part('navbar.dropdown-link'))
            expect(tag.classes(attrs.class)).toBe(false)
            expect(tag.attributes('style')).toBeUndefined()
            expect(tag.attributes('id')).toBeUndefined()
        })

        it('should apply class, style, and id to the underlying tag if compatFallthrough is false', () => {
            const wrapper = shallowMount(BNavbarDropdown, {
                attrs,
                props: {
                    compatFallthrough: false,
                    tag: 'a',
                },
            })

            const root = wrapper.find(part('navbar.dropdown'))
            expect(root.classes(attrs.class)).toBe(false)
            expect(root.attributes('style')).toBeUndefined()
            expect(root.attributes('id')).toBeUndefined()

            const tag = wrapper.find(part('navbar.dropdown-link'))
            expect(tag.classes(attrs.class)).toBe(true)
            expect(tag.attributes('style')).toBe(attrs.style)
            expect(tag.attributes('id')).toBe(attrs.id)
        })
    })
})
