import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import Buefy, { BDropdown, BDropdownItem } from '../../index'
import { hasOnlyClassOf, part } from '../../../test-adapters/parts'

const PLAIN = '<b-dropdown-item value="a">A</b-dropdown-item>'
const LINK = '<b-dropdown-item has-link><a href="#">A</a></b-dropdown-item>'
const CUSTOM = '<b-dropdown-item custom>A</b-dropdown-item>'
const SEARCH = '<b-dropdown-item custom :focusable="false"><input /></b-dropdown-item>'
const SEPARATOR = '<b-dropdown-item separator />'

const mountMenu = (attributes: string, items = PLAIN, trigger = '<button>Open</button>') =>
    mount({
        components: { BDropdown, BDropdownItem },
        template: `<b-dropdown ${attributes}>
            <template #trigger>${trigger}</template>${items}
        </b-dropdown>`,
    })

/** The attributes of the first item that this is about. */
const getItem = (wrapper: ReturnType<typeof mountMenu>) => {
    const item = wrapper.get(`${part('dropdown.content')} > *`)
    return ['role', 'aria-selected', 'aria-checked'].map((name) => item.attributes(name))
}

describe('roles of BDropdown', () => {
    it.each([
        ['aria-role="menu"', PLAIN, ['menuitem', undefined, undefined]],
        ['aria-role="listbox"', PLAIN, ['option', 'false', undefined]],
        ['aria-role="list"', PLAIN, ['listitem', undefined, undefined]],
        ['aria-role="dialog"', PLAIN, [undefined, undefined, undefined]],
        ['model-value="a"', PLAIN, [undefined, undefined, undefined]],
        // a menu with a value
        ['aria-role="menu" model-value="a"', PLAIN, ['menuitemradio', undefined, 'true']],
        ['aria-role="menu" model-value="b"', PLAIN, ['menuitemradio', undefined, 'false']],
        ['aria-role="menu" :model-value="null"', PLAIN, ['menuitemradio', undefined, 'false']],
        [
            `aria-role="menu" multiple :model-value="['a']"`,
            PLAIN,
            ['menuitemcheckbox', undefined, 'true'],
        ],
        ['aria-role="listbox" model-value="a"', PLAIN, ['option', 'true', undefined]],
        // links and other content
        ['aria-role="menu" model-value="a"', LINK, ['menuitem', undefined, undefined]],
        ['aria-role="menu" model-value="a"', CUSTOM, ['menuitem', undefined, undefined]],
        ['aria-role="menu"', SEARCH, [undefined, undefined, undefined]],
        ['aria-role="listbox"', SEARCH, [undefined, undefined, undefined]],
        ['aria-role="list"', SEARCH, ['listitem', undefined, undefined]],
        // separators
        ['aria-role="menu"', SEPARATOR, [undefined, undefined, undefined]],
        ['aria-role="list"', SEPARATOR, ['none', undefined, undefined]],
        ['aria-role="listbox"', SEPARATOR, ['none', undefined, undefined]],
    ])('%s gives %s the attributes %j', (attributes, item, expected) => {
        expect(getItem(mountMenu(attributes, item))).toEqual(expected)
    })

    it('leaves a separator outside of a dropdown alone', () => {
        const wrapper = mount(BDropdownItem, { props: { separator: true } })
        const { element } = wrapper
        expect(element.matches(`hr${part('dropdown.divider')}`)).toBe(true)
        expect(hasOnlyClassOf('dropdown.divider', element)).toBe(true)
        expect(element.getAttributeNames()).toEqual(['class'])
    })

    it('keeps the role that the app set on an item', () => {
        const items = '<b-dropdown-item value="a" aria-role="menuitem">A</b-dropdown-item>'
        const wrapper = mountMenu('aria-role="menu" model-value="a"', items)
        expect(getItem(wrapper)).toEqual(['menuitem', undefined, undefined])
    })

    // a native role replaces the one of the item, so the state has to fit it
    it.each([
        ['menu', 'role="menuitem"', ['menuitem', undefined, undefined]],
        ['menu', 'role="presentation"', ['presentation', undefined, undefined]],
        ['listbox', 'role="presentation"', ['presentation', undefined, undefined]],
        ['menu', 'role="menuitemcheckbox"', ['menuitemcheckbox', undefined, 'true']],
        ['list', 'role="option"', ['option', 'true', undefined]],
        ['menu', 'role="menuitem" aria-role="menuitemradio"', ['menuitem', undefined, undefined]],
    ])('in a %s, %s on an item decides the state too', (role, attributes, expected) => {
        const items = `<b-dropdown-item value="a" ${attributes}>A</b-dropdown-item>`
        const wrapper = mountMenu(`aria-role="${role}" model-value="a"`, items)
        expect(getItem(wrapper)).toEqual(expected)
    })

    it('follows a native role that changes', async () => {
        const items = '<b-dropdown-item value="a" :role="$attrs.role">A</b-dropdown-item>'
        const wrapper = mountMenu('aria-role="menu" model-value="a"', items)
        await wrapper.setProps({ role: 'menuitem' } as object)
        expect(getItem(wrapper)).toEqual(['menuitem', undefined, undefined])
        await wrapper.setProps({ role: 'menuitemradio' } as object)
        expect(getItem(wrapper)).toEqual(['menuitemradio', undefined, 'true'])
    })

    it.each(['', ':value="null"'])('an item with %s as its value is never a radio', (value) => {
        const items = `<b-dropdown-item ${value}>Clear</b-dropdown-item>`
        const wrapper = mountMenu('aria-role="menu" model-value="a"', items)
        expect(getItem(wrapper)).toEqual(['menuitem', undefined, undefined])
    })

    // the list of values can have it
    it('an item without a value can be checked with multiple', () => {
        const items = '<b-dropdown-item :value="null">None</b-dropdown-item>'
        const wrapper = mountMenu('aria-role="menu" multiple :model-value="[null]"', items)
        expect(getItem(wrapper)).toEqual(['menuitemcheckbox', undefined, 'true'])
    })

    it('follows a role that changes', async () => {
        const wrapper = mountMenu(':aria-role="$attrs.role"')
        expect(getItem(wrapper)[0]).toBeUndefined()
        await wrapper.setProps({ role: 'list' } as object)
        expect(getItem(wrapper)[0]).toBe('listitem')
    })

    it.each([
        ['', 'true'],
        ['aria-role="list"', 'true'],
        ['aria-role="menu"', 'menu'],
        ['aria-role="listbox"', 'listbox'],
        ['aria-role="dialog"', 'dialog'],
    ])('with %s, the trigger has the popup %s', (attributes, expected) => {
        const trigger = mountMenu(attributes).get(part('dropdown.trigger'))
        expect(trigger.attributes('aria-haspopup')).toBe(expected)
    })

    it.each([
        ['aria-role="listbox" multiple', 'true'],
        ['aria-role="listbox"', undefined],
        ['aria-role="menu" multiple', undefined],
    ])('%s has aria-multiselectable %s', (attributes, expected) => {
        const content = mountMenu(attributes).get(part('dropdown.content'))
        expect(content.attributes('aria-multiselectable')).toBe(expected)
    })

    describe('name', () => {
        const openMenu = async (attributes: string, trigger?: string) => {
            vi.useFakeTimers()
            const wrapper = mountMenu(attributes, PLAIN, trigger)
            await wrapper.get('button').trigger('click')
            vi.runAllTimers()
            vi.useRealTimers()
            await nextTick()
            return wrapper
        }
        const nameOf = (wrapper: ReturnType<typeof mountMenu>) => [
            wrapper.attributes('aria-label'),
            wrapper.get(part('dropdown.content')).attributes('aria-label'),
        ]

        it.each([
            ['aria-role="listbox"', undefined, [undefined, 'Open']],
            ['aria-role="listbox"', '<button aria-label="B">A</button>', [undefined, 'B']],
            ['aria-role="dialog"', undefined, [undefined, 'Open']],
            ['aria-role="menu"', undefined, [undefined, undefined]],
            // of the app
            ['aria-role="listbox" aria-label="Fruit"', undefined, [undefined, 'Fruit']],
            ['aria-role="dialog" aria-label="Fruit"', undefined, [undefined, 'Fruit']],
            ['aria-role="menu" aria-label="Fruit"', undefined, [undefined, 'Fruit']],
            ['aria-label="Fruit"', undefined, ['Fruit', undefined]],
        ])('%s with the trigger %s: %j', async (attributes, trigger, expected) => {
            expect(nameOf(await openMenu(attributes, trigger))).toEqual(expected)
        })

        it('is as before without automatic roles', async () => {
            const off = ':automatic-roles="false"'
            expect(nameOf(await openMenu(`${off} aria-role="listbox"`))).toEqual([
                undefined,
                undefined,
            ])
            expect(nameOf(await openMenu(`${off} aria-role="dialog" aria-label="A"`))).toEqual([
                'A',
                'Open',
            ])
        })
    })

    describe('turned off', () => {
        it.each(['menu', 'listbox', 'list', 'dialog'])('adds nothing to a %s', (role) => {
            const attributes = `aria-role="${role}" multiple :automatic-roles="false"`
            const wrapper = mountMenu(attributes, PLAIN + SEPARATOR)
            expect(getItem(wrapper)).toEqual([undefined, undefined, undefined])
            expect(wrapper.get('hr').attributes('role')).toBeUndefined()
            expect(wrapper.get(part('dropdown.trigger')).attributes('aria-haspopup')).toBe('true')
            const content = wrapper.get(part('dropdown.content'))
            expect(content.attributes('aria-multiselectable')).toBeUndefined()
        })

        it('leaves the state of a native role to the app', () => {
            const items = '<b-dropdown-item value="a" role="option">A</b-dropdown-item>'
            const off = 'aria-role="listbox" model-value="a" :automatic-roles="false"'
            expect(getItem(mountMenu(off, items))).toEqual(['option', undefined, undefined])
        })

        it('for a whole app', () => {
            const wrapper = mount(
                { template: `<b-dropdown aria-role="menu">${PLAIN}</b-dropdown>` },
                { global: { plugins: [[Buefy, { defaultDropdownAutomaticRoles: false }]] } },
            )
            expect(wrapper.get(part('dropdown.item')).attributes('role')).toBeUndefined()
        })
    })
})
