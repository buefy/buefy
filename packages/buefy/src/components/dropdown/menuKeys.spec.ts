import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import Buefy from '../../index'
import BDropdown from './Dropdown.vue'

enableAutoUnmount(afterEach)

const fruits = `
    <b-dropdown-item value="apple">Apple</b-dropdown-item>
    <b-dropdown-item separator />
    <b-dropdown-item value="cherry" disabled>Cherry</b-dropdown-item>
    <b-dropdown-item custom :focusable="false">Note</b-dropdown-item>
    <b-dropdown-item has-link><a href="#citron">Citron</a></b-dropdown-item>
    <b-dropdown-item custom>Search <input></b-dropdown-item>
    <b-dropdown-item value="date">Date</b-dropdown-item>`

describe('The menu keys of BDropdown', () => {
    let wrapper: VueWrapper
    const onKeydown = vi.fn()

    const mountMenu = (
        attributes = '',
        {
            items = fruits,
            trigger = '<button>Open</button>',
            value = null as unknown,
            options = {},
        } = {},
    ) => {
        wrapper = mount(
            {
                template: `<b-dropdown v-model="value" ${attributes}>
                    <template #trigger>${trigger}</template>${items}</b-dropdown>`,
                data: () => ({ value }),
                methods: { onKeydown },
            },
            { attachTo: document.body, global: { plugins: [[Buefy, options]] } },
        )
        // Vue ignores an event that is as old as its listener
        vi.advanceTimersByTime(1)
    }
    const dropdown = () => wrapper.findComponent(BDropdown).vm
    const focused = () => document.activeElement?.textContent?.trim()
    const focus = (text: string) => {
        const items = wrapper.findAll<HTMLElement>('.dropdown-item[tabindex], .has-link a')
        items.find((item) => item.text() === text)!.element.focus()
        expect(focused()).toBe(text)
    }
    /** `toggle()` opens the menu in a timeout. */
    const settle = () => vi.runAllTimersAsync()
    /** @returns Whether the browser would still do something with the key. */
    const press = (key: string, init: KeyboardEventInit = {}) =>
        document.activeElement!.dispatchEvent(
            new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }),
        )
    const open = async () => {
        dropdown().toggle()
        await settle()
        expect(dropdown().isOpen).toBe(true)
    }

    beforeEach(() => {
        vi.useFakeTimers()
        onKeydown.mockReset()
    })
    afterEach(() => {
        vi.useRealTimers()
    })

    describe('in the menu', () => {
        it('go from item to item, and stop at the ends', async () => {
            mountMenu()
            await open()
            focus('Apple')
            const stops = ['Cherry', 'Citron', 'Search', 'Date', 'Date']
            for (const stop of stops) {
                expect(press('ArrowDown')).toBe(false)
                expect(focused()).toBe(stop)
            }
            for (const stop of ['Search', 'Citron', 'Cherry', 'Apple', 'Apple']) {
                expect(press('ArrowUp')).toBe(false)
                expect(focused()).toBe(stop)
            }
            expect(press('End')).toBe(false)
            expect(focused()).toBe('Date')
            expect(press('Home')).toBe(false)
            expect(focused()).toBe('Apple')
        })

        it('stop at a disabled item, which does nothing', async () => {
            mountMenu()
            await open()
            focus('Apple')
            press('ArrowDown')
            expect(document.activeElement!.getAttribute('aria-disabled')).toBe('true')
            press('Enter')
            press(' ')
            await settle()
            expect(dropdown().isOpen).toBe(true)
            expect(wrapper.vm.$data).toEqual({ value: null })
            expect(wrapper.findAll('[aria-disabled]')).toHaveLength(1)
        })

        it.each([
            ['Ctrl', 'ArrowDown', { ctrlKey: true }],
            ['Alt', 'ArrowDown', { altKey: true }],
            ['Cmd', 'ArrowDown', { metaKey: true }],
            ['an input method', 'ArrowDown', { isComposing: true }],
            ['an old input method', 'ArrowDown', { keyCode: 229 }],
            ['another key', 'ArrowRight', {}],
        ])('leave %s alone', async (_, key, init) => {
            mountMenu()
            await open()
            focus('Apple')
            expect(press(key, init)).toBe(true)
            expect(focused()).toBe('Apple')
        })

        it('leave the keys of a text field in an item alone', async () => {
            mountMenu()
            await open()
            const input = wrapper.find('input').element
            input.focus()
            for (const key of ['ArrowDown', 'ArrowUp', 'Home', 'End']) {
                expect(press(key)).toBe(true)
                expect(document.activeElement).toBe(input)
            }
        })

        it('leave a key to the app if it calls preventDefault()', async () => {
            mountMenu('', {
                items: `<b-dropdown-item @keydown.down.prevent="onKeydown">One</b-dropdown-item>
                    <b-dropdown-item>Two</b-dropdown-item>`,
            })
            await open()
            focus('One')
            press('ArrowDown')
            expect(onKeydown).toHaveBeenCalledTimes(1)
            expect(focused()).toBe('One')
        })

        it('leave the items of a menu inside to that menu', async () => {
            mountMenu('', {
                items: `<b-dropdown-item>One</b-dropdown-item>
                    <b-dropdown-item custom :focusable="false">
                        <b-dropdown inline>
                            <b-dropdown-item>In A</b-dropdown-item>
                            <b-dropdown-item>In B</b-dropdown-item>
                        </b-dropdown>
                    </b-dropdown-item>
                    <b-dropdown-item>Two</b-dropdown-item>`,
            })
            await open()
            focus('One')
            press('ArrowDown')
            expect(focused()).toBe('Two')
            focus('In A')
            press('ArrowDown')
            expect(focused()).toBe('In B')
            press('ArrowDown')
            expect(focused()).toBe('In B')
        })

        it.each(['', 'aria-role="list"', 'aria-role="menu"', 'aria-role="listbox"', 'inline'])(
            'work with "%s"',
            async (attributes) => {
                mountMenu(attributes)
                if (attributes !== 'inline') await open()
                focus('Apple')
                press('ArrowDown')
                expect(focused()).toBe('Cherry')
            },
        )

        it.each([
            ['aria-role="dialog"', {}],
            [':keyboard-navigation="false"', {}],
            ['', { defaultDropdownKeyboardNavigation: false }],
            ['inline disabled', {}],
        ])('do nothing with "%s" and the options %o', async (attributes, options) => {
            mountMenu(attributes, { options })
            if (!attributes.includes('inline')) await open()
            focus('Apple')
            for (const key of ['ArrowDown', 'End']) expect(press(key)).toBe(true)
            expect(focused()).toBe('Apple')
        })
    })

    it.each(['b-datepicker', 'b-timepicker', 'b-clockpicker', 'b-colorpicker'])(
        'are off in %s, which has its own keys',
        (picker) => {
            wrapper = mount(
                { template: `<${picker} :mobile-native="false" />` },
                { global: { plugins: [Buefy] } },
            )
            expect(dropdown().hasMenuKeys).toBe(false)
        },
    )
})
