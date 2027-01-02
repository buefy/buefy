import { mount, shallowMount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import BIcon from '@components/icon/Icon.vue'
import type { ComponentIconAlias } from '@utils/config'
import config from '@utils/config'
import { getIconAliases, resolveAlias } from '@utils/iconAliases'
import { part, stateClass } from '../../../test-adapters/parts'

describe('BIcon', () => {
    it('render correctly', () => {
        const wrapper = shallowMount(BIcon)

        expect(wrapper.html()).toMatchSnapshot()
    })

    it('is vue instance', () => {
        const wrapper = shallowMount(BIcon)

        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BIcon')
    })

    it('render icon when icon property is passed', () => {
        const wrapper = shallowMount(BIcon, {
            props: { icon: 'eye' },
        })

        expect(wrapper.element.matches(part('icon'))).toBe(true)
        const classes = wrapper.find('i').classes()
        expect(classes).toContain('mdi')
        expect(classes).toContain('mdi-eye')
        expect(classes).toContain('mdi-24px')
    })

    it('render a colored icon when type is passed', () => {
        const wrapper = shallowMount(BIcon, {
            props: {
                icon: 'eye',
                type: 'is-primary',
            },
        })

        expect(wrapper.classes()).toContain(stateClass('icon', 'type:primary'))
    })

    it('returns correct color for newType when type is passed as an object', () => {
        const wrapper = shallowMount(BIcon, {
            props: {
                icon: 'eye',
                type: { 'is-primary': true },
            },
        })

        expect(wrapper.vm.newType).toEqual('has-text-primary')
    })

    it('render icon package correctly when the pack property is is passed.', () => {
        const wrapper = shallowMount(BIcon, {
            props: {
                icon: 'eye',
                pack: 'fa',
            },
        })

        expect(wrapper.find('i').classes()).toContain('fa-eye')
    })

    it('use both packages when the both property is is passed', async () => {
        const wrapper = shallowMount(BIcon, {
            props: {
                icon: 'eye',
                both: true,
            },
        })

        expect(wrapper.find('i').classes()).toContain('mdi-eye')
        await wrapper.setProps({ pack: 'fa' })

        const equivalentIcons: Record<string, string> = {
            check: 'check',
            information: 'info-circle',
            'check-circle': 'check-circle',
            alert: 'exclamation-triangle',
            'alert-circle': 'exclamation-circle',
            'arrow-up': 'arrow-up',
            'chevron-right': 'angle-right',
            'chevron-left': 'angle-left',
            'chevron-down': 'angle-down',
            eye: 'eye',
            'eye-off': 'eye-slash',
            'menu-down': 'caret-down',
            'menu-up': 'caret-up',
            'menu-right': 'caret-right',
            'folder-outline': 'folder',
            'folder-open-outline': 'folder-open',
            'file-outline': 'file',
            'alert-circle-outline': 'exclamation-circle',
            loading: 'spinner',
            other: 'other',
        }

        const expectEquivalentIcon = async (icon: string, expected: string) => {
            await wrapper.setProps({ icon })
            expect(wrapper.find('i').classes()).toContain(`fa-${expected}`)
        }

        for (const icon in equivalentIcons) {
            await expectEquivalentIcon(icon, equivalentIcons[icon])
        }
    })

    it('display size when size propery is passed', async () => {
        const wrapper = shallowMount(BIcon, {
            props: {
                icon: 'eye',
            },
        })

        expect(wrapper.find('i').classes()).toContain('mdi-24px')
        await wrapper.setProps({ size: 'is-small' })
        expect(wrapper.find('i').classes()).toContain('mdi')
        expect(wrapper.find('i').classes()).toContain('mdi-eye')
        await wrapper.setProps({ size: 'is-medium' })
        expect(wrapper.find('i').classes()).toContain('mdi-36px')
        await wrapper.setProps({ size: 'is-large' })
        expect(wrapper.find('i').classes()).toContain('mdi-48px')
    })

    it('overrides icon font size when customSize property is passed', () => {
        const wrapper = shallowMount(BIcon, {
            props: {
                icon: 'eye',
                pack: 'fa',
                customSize: 'fa-2x',
            },
        })

        expect(wrapper.find('i').classes()).toContain('fa')
        expect(wrapper.find('i').classes()).toContain('fa-2x')
    })

    it('render custom classes when customClass property is passed', () => {
        const wrapper = shallowMount(BIcon, {
            props: {
                icon: 'eye',
                customClass: 'foo-bar',
            },
        })

        expect(wrapper.find('i').classes()).toContain('foo-bar')
    })

    it('renders inline SVG when alias resolves to a SvgIconAlias', () => {
        const wrapper = shallowMount(BIcon, {
            props: { alias: 'chevronLeft' },
        })

        const svg = wrapper.find('svg')
        expect(svg.exists()).toBe(true)
        expect(svg.attributes('aria-hidden')).toBe('true')
        const path = svg.find('path')
        expect(path.exists()).toBe(true)
        expect(path.attributes('fill')).toBe('currentColor')
        expect(path.attributes('d')).toBeTruthy()
    })

    it('renders viewBox from the alias on the SVG element', () => {
        const wrapper = shallowMount(BIcon, {
            props: { alias: 'checkboxOn' },
        })

        expect(wrapper.find('svg').attributes('viewBox')).toBe('0 0 1 1')
    })

    it('falls back to 0 0 24 24 viewBox when alias has none', () => {
        const wrapper = shallowMount(BIcon, {
            props: { alias: 'chevronLeft' },
        })

        expect(wrapper.find('svg').attributes('viewBox')).toBe('0 0 24 24')
    })

    it('finds the same alias as in the list of all aliases', () => {
        const original = config.iconAliases
        const own = { type: 'svg', path: 'M0' } as const
        config.iconAliases = { own, check: undefined } as unknown as typeof original
        for (const name of ['own', 'check', 'chevronLeft', 'missing']) {
            expect(resolveAlias(name)).toBe(getIconAliases()[name])
        }
        config.iconAliases = original
    })

    it('renders a component alias (ComponentIconAlias)', () => {
        const FakeIcon = { name: 'FakeIcon', template: '<span />' }
        const alias: ComponentIconAlias = {
            type: 'component',
            component: FakeIcon,
            icon: ['fas', 'check'],
        }

        const original = config.iconAliases
        config.iconAliases = { customAlias: alias }

        const wrapper = shallowMount(BIcon, {
            props: { alias: 'customAlias' },
        })

        const fakeIcon = wrapper.findComponent(FakeIcon)
        expect(fakeIcon.exists()).toBe(true)

        config.iconAliases = original
    })

    it('alias prop takes precedence over icon/pack when both are provided', () => {
        const wrapper = shallowMount(BIcon, {
            props: {
                alias: 'chevronLeft',
                icon: 'eye',
                pack: 'mdi',
            },
        })

        // Should render SVG (from alias), not <i> (from pack)
        expect(wrapper.find('svg').exists()).toBe(true)
        expect(wrapper.find('i').exists()).toBe(false)
    })

    describe('alias for an icon of a pack (CssIconAlias)', () => {
        const original = { ...config }
        afterEach(() => {
            Object.assign(config, original)
        })

        it('renders the icon of the pack, with its prefix and sizes', () => {
            config.iconAliases = {
                themeDark: { type: 'css', pack: 'fas', icon: 'moon' },
                star: { type: 'css', pack: 'mdi', icon: 'star' },
            }
            const fa = shallowMount(BIcon, { props: { alias: 'themeDark', size: 'is-large' } })
            expect(fa.find('svg').exists()).toBe(false)
            expect(fa.get('i').classes()).toEqual(['fas', 'fa-moon', 'fa-2x'])
            expect(fa.element.matches(part('icon', 'size:large'))).toBe(true)
            expect(fa.classes()).toHaveLength(2)
            const mdi = shallowMount(BIcon, { props: { alias: 'star' } })
            expect(mdi.get('i').classes()).toEqual(['mdi', 'mdi-star', 'mdi-24px'])
        })

        it('uses a custom pack, and wins over icon and pack', () => {
            config.customIconPacks = { xi: { iconPrefix: 'xi-', sizes: { default: 'xi-1x' } } }
            config.iconAliases = { menuDown: { type: 'css', pack: 'xi', icon: 'down' } }
            const wrapper = shallowMount(BIcon, {
                props: { alias: 'menuDown', icon: 'eye', pack: 'mdi', both: true },
            })
            expect(wrapper.get('i').classes()).toEqual(['xi', 'xi-down', 'xi-1x'])
        })

        it('is passed to the default icon component', () => {
            const FakeIcon = { name: 'FakeIcon', props: ['icon'], template: '<span />' }
            config.defaultIconComponent = 'fake-icon'
            config.iconAliases = { check: { type: 'css', pack: 'fas', icon: 'check' } }
            const wrapper = mount(BIcon, {
                props: { alias: 'check' },
                global: { components: { FakeIcon } },
            })
            expect(wrapper.getComponent(FakeIcon).props('icon')).toEqual(['fas', 'check'])
        })
    })
})
