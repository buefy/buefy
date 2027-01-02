import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import Buefy from '../../index'
import BDropdown from './Dropdown.vue'
import { hasOnlyClassOf, part } from '../../../test-adapters/parts'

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
        const items = wrapper.findAll<HTMLElement>(
            `${part('dropdown.item')}[tabindex], .has-link a`,
        )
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
            ['a letter with Ctrl', 'c', { ctrlKey: true }],
            ['a letter with Cmd', 'c', { metaKey: true }],
            ['a letter of an input method', 'c', { isComposing: true }],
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
            for (const key of ['ArrowUp', 'Home', 'End', 'c']) {
                expect(press(key)).toBe(true)
                expect(document.activeElement).toBe(input)
            }
        })

        describe('with a search field', () => {
            const names = ['Apple', 'Cherry']
                .map((name) => `<b-dropdown-item>${name}</b-dropdown-item>`)
                .join('')
            const isInField = () => document.activeElement === wrapper.find('.field').element
            const input = '<input class="field">'

            it.each([
                ['outside of an item', `<div>${input}</div>`],
                ['in a custom item', `<b-dropdown-item custom>${input}</b-dropdown-item>`],
                [
                    'in a custom item without a tab stop',
                    `<b-dropdown-item custom :focusable="false">${input}</b-dropdown-item>`,
                ],
                ['of the type search', '<input class="field" type="search">'],
            ])('go from it to the items and back, %s', async (_, field) => {
                mountMenu('', { items: field + names })
                await open()
                wrapper.find<HTMLElement>('.field').element.focus()
                expect(press('ArrowDown')).toBe(false)
                expect(focused()).toBe('Apple')
                expect(press('ArrowDown')).toBe(false)
                expect(focused()).toBe('Cherry')
                expect(press('ArrowUp')).toBe(false)
                expect(focused()).toBe('Apple')
                expect(press('ArrowUp')).toBe(false)
                expect(isInField()).toBe(true)
                expect(press('ArrowUp')).toBe(true)
                expect(isInField()).toBe(true)
            })

            it('leave its other keys alone', async () => {
                mountMenu('', { items: input + names })
                await open()
                wrapper.find<HTMLElement>('.field').element.focus()
                for (const key of ['c', ' ', 'Enter', 'Home', 'End', 'ArrowLeft']) {
                    expect(press(key)).toBe(true)
                    expect(isInField()).toBe(true)
                }
                expect(press('ArrowDown', { shiftKey: true })).toBe(true)
                expect(press('ArrowDown', { isComposing: true })).toBe(true)
                expect(isInField()).toBe(true)
            })

            it.each([
                '<input class="field" type="number">',
                '<input class="field" type="date">',
                '<input class="field" type="range">',
                '<input class="field" type="radio">',
                '<input class="field" type="checkbox">',
                '<input class="field" list="names">',
                '<input class="field" role="combobox">',
                '<input class="field" readonly>',
                '<textarea class="field"></textarea>',
                '<select class="field"><option>A</option></select>',
                '<b-autocomplete class="field" :data="[]" />',
                '<b-dropdown><template #trigger><input class="field"></template></b-dropdown>',
                '<b-dropdown-item>Name <input class="field"></b-dropdown-item>',
            ])('leave Up and Down to %s', async (field) => {
                mountMenu('', { items: field + names })
                await open()
                const control = wrapper.find<HTMLElement>('input, textarea, select').element
                control.focus()
                press('ArrowDown')
                expect(document.activeElement).toBe(control)
                focus('Apple')
                press('ArrowUp')
                expect(document.activeElement).not.toBe(control)
            })

            it('open the menu with the focus in it', async () => {
                mountMenu('aria-role="listbox"', { items: input + names })
                for (const key of ['Enter', 'ArrowDown']) {
                    wrapper.find('button').element.focus()
                    press(key)
                    if (key === 'Enter') wrapper.find('button').element.click()
                    await settle()
                    expect(isInField()).toBe(true)
                    // the key is still down
                    expect(press('Enter', { repeat: true })).toBe(false)
                    expect(press(' ', { repeat: true })).toBe(false)
                    dropdown().toggle()
                    await settle()
                }
                wrapper.find('button').element.focus()
                press('ArrowUp')
                await settle()
                expect(focused()).toBe('Cherry')
            })

            it.each([
                [
                    'is a form',
                    `<b-dropdown-item custom>${input}<button disabled>Send</button></b-dropdown-item>`,
                    'Open',
                ],
                ['is a form with a button', `${input}<button>Send</button>`, 'Open'],
                [
                    'is a form with two fields',
                    `<b-dropdown-item custom>${input}<input></b-dropdown-item>`,
                    'Open',
                ],
                ['has it at the end', names + input, 'Apple'],
            ])('open a menu as before if it %s', async (_, items, text) => {
                // also inside of a field
                mountMenu('class="control"', {
                    items: items.replace('custom', 'custom :focusable="false"'),
                })
                wrapper.find('button').element.focus()
                press('ArrowDown')
                await settle()
                expect(focused()).toBe(text)
            })

            it.each([
                ['outside of an item', input],
                ['in a custom item', `<b-dropdown-item custom>${input}</b-dropdown-item>`],
                [
                    'with a button that clears it',
                    '<b-input custom-class="field" icon-right="close" icon-right-clickable />',
                ],
                [
                    'with a text',
                    `${input}<b-dropdown-item custom :focusable="false">None</b-dropdown-item>`,
                ],
            ])('open it with the focus in it while it has no results, %s', async (_, items) => {
                mountMenu('', { items })
                wrapper.find('button').element.focus()
                press('ArrowDown')
                await settle()
                expect(isInField()).toBe(true)
                // the key is still down
                expect(press('Enter', { repeat: true })).toBe(false)
                expect(press(' ', { repeat: true })).toBe(false)
                expect(press('ArrowDown')).toBe(true)
                expect(isInField()).toBe(true)
            })

            it('do nothing with it if they are off', async () => {
                mountMenu(':keyboard-navigation="false"', { items: input + names })
                await open()
                wrapper.find<HTMLElement>('.field').element.focus()
                expect(press('ArrowDown')).toBe(true)
                expect(isInField()).toBe(true)
                focus('Apple')
                expect(press('ArrowUp')).toBe(true)
                expect(focused()).toBe('Apple')
            })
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

        it('find an item by its first letters', async () => {
            mountMenu()
            await open()
            focus('Date')
            for (const [key, item] of [
                ['c', 'Cherry'],
                ['i', 'Citron'],
            ]) {
                expect(press(key)).toBe(false)
                expect(focused()).toBe(item)
            }
            vi.advanceTimersByTime(501)
            for (const item of ['Cherry', 'Citron', 'Cherry']) {
                press('C', { shiftKey: true })
                expect(focused()).toBe(item)
            }
            vi.advanceTimersByTime(501)
            expect(press('x')).toBe(true)
            expect(focused()).toBe('Cherry')
        })

        describe('with names of several words', () => {
            const cities = `
                <b-dropdown-item value="oslo">Oslo</b-dropdown-item>
                <b-dropdown-item value="york">New
                    York</b-dropdown-item>
                <b-dropdown-item value="jersey"><b>New</b>  <i>Jersey</i></b-dropdown-item>`
            const name = () => focused()!.replace(/\s+/g, ' ')
            const mountCities = async () => {
                mountMenu('', { items: cities })
                await open()
                wrapper.find<HTMLElement>(part('dropdown.item')).element.focus()
            }

            it('count Space as a part of the name', async () => {
                await mountCities()
                for (const key of 'new') press(key)
                expect(name()).toBe('New York')
                expect(press(' ')).toBe(false)
                expect(press(' ', { repeat: true })).toBe(false)
                expect(name()).toBe('New York')
                press('j')
                expect(name()).toBe('New Jersey')
                await settle()
                expect(wrapper.vm.$data).toEqual({ value: null })
                expect(dropdown().isOpen).toBe(true)
            })

            it('do not scroll the page with a Space that finds nothing', async () => {
                await mountCities()
                expect(press('x')).toBe(true)
                expect(press(' ')).toBe(false)
                expect(name()).toBe('Oslo')
                expect(wrapper.vm.$data).toEqual({ value: null })
            })

            it.each([
                ['nothing typed before', 'york', () => undefined],
                ['a pause', 'jersey', () => (press('n'), vi.advanceTimersByTime(501))],
                ['another key', 'york', () => (press('n'), press('Home'), press('ArrowDown'))],
            ])('choose an item with Space after %s', async (_, value, prepare) => {
                await mountCities()
                press('ArrowDown')
                prepare()
                expect(press(' ')).toBe(false)
                await settle()
                expect(wrapper.vm.$data).toEqual({ value })
            })
        })

        it('forget the letters when the menu closes', async () => {
            mountMenu()
            await open()
            focus('Apple')
            press('c')
            dropdown().toggle()
            await settle()
            await open()
            focus('Apple')
            press('d')
            expect(focused()).toBe('Date')
        })

        it('keep the focus on an item with multiple', async () => {
            mountMenu('multiple', { value: [] })
            await open()
            focus('Apple')
            press(' ')
            await settle()
            expect(wrapper.vm.$data).toEqual({ value: ['apple'] })
            expect(focused()).toBe('Apple')
        })

        it('do not move the focus of an inline menu by itself', () => {
            mountMenu('inline')
            expect(document.activeElement).toBe(document.body)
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
            for (const key of ['ArrowDown', 'End', 'c']) expect(press(key)).toBe(true)
            expect(focused()).toBe('Apple')
        })
    })

    describe('on the trigger', () => {
        const text = '<p>Open</p>'
        const focusTrigger = () => {
            const trigger = wrapper.find<HTMLElement>(part('dropdown.trigger')).element
            const control = trigger.querySelector<HTMLElement>('button, input, textarea')
            ;(control ?? trigger).focus()
        }
        const release = async (key: string) => {
            document.activeElement!.dispatchEvent(
                new KeyboardEvent('keyup', { key, bubbles: true }),
            )
            await settle()
        }
        /** The browser clicks on a button with Enter and Space, and jsdom doesn't. */
        const clickWithKey = async (key: string) => {
            const trigger = wrapper.find('button').element
            press(key)
            if (key === ' ') {
                trigger.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true }))
            }
            trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }))
            await settle()
            if (key === 'Enter') await release(key)
        }

        describe.each([
            ['click', ''],
            ['hover', ':triggers="[\'hover\']"'],
        ])('that opens with a %s', (_, triggers) => {
            it.each(['Enter', ' '])('"%s" goes to the first item', async (key) => {
                mountMenu(triggers, { trigger: text })
                focusTrigger()
                press(key)
                await release(key)
                expect(dropdown().isOpen).toBe(true)
                expect(focused()).toBe('Apple')
            })

            it.each(['Enter', ' '])('"%s" on a button goes to the first item', async (key) => {
                mountMenu(triggers)
                focusTrigger()
                await clickWithKey(key)
                expect(dropdown().isOpen).toBe(true)
                expect(focused()).toBe('Apple')
            })

            it.each([
                ['ArrowDown', text, 'Apple'],
                ['ArrowDown', '<button>Open</button>', 'Apple'],
                ['ArrowDown', '<input readonly>', 'Apple'],
                ['ArrowUp', text, 'Date'],
                ['ArrowUp', '<button>Open</button>', 'Date'],
            ])('"%s" on %s opens and goes to %s', async (key, trigger, item) => {
                mountMenu(triggers, { trigger })
                focusTrigger()
                expect(press(key)).toBe(false)
                await settle()
                expect(dropdown().isOpen).toBe(true)
                expect(focused()).toBe(item)
                await release(key)
                expect(dropdown().isOpen).toBe(true)
            })
        })

        it.each([
            ['Enter', 'aria-role="listbox"', 'Date'],
            ['ArrowDown', 'aria-role="listbox"', 'Date'],
            ['ArrowUp', 'aria-role="listbox"', 'Date'],
            ['ArrowDown', 'aria-role="menu"', 'Apple'],
        ])('"%s" with %s and a selected item goes to %s', async (key, attributes, item) => {
            mountMenu(attributes, { trigger: text, value: 'date' })
            focusTrigger()
            press(key)
            await settle()
            expect(focused()).toBe(item)
        })

        it('leaves the focus alone if it opens with a click or by itself', async () => {
            mountMenu()
            focusTrigger()
            await wrapper.find('button').trigger('click')
            await settle()
            expect(dropdown().isOpen).toBe(true)
            expect(focused()).toBe('Open')
            dropdown().toggle()
            await settle()
            await open()
            expect(focused()).toBe('Open')
        })

        it('forgets a key that opened nothing', async () => {
            mountMenu()
            focusTrigger()
            press(' ')
            await release(' ')
            await wrapper.find('button').trigger('click')
            await settle()
            expect(dropdown().isOpen).toBe(true)
            expect(focused()).toBe('Open')
        })

        it('stays in a text field if the app opens the menu while the user types', async () => {
            mountMenu('ref="menu"', { trigger: '<input @keydown="$refs.menu.toggle()">' })
            focusTrigger()
            press(' ')
            await release(' ')
            expect(dropdown().isOpen).toBe(true)
            expect(document.activeElement).toBe(wrapper.find('input').element)
        })

        it('does nothing if the menu is removed while it opens', async () => {
            mountMenu('v-if="!value" @active-change="value = true"', { trigger: text })
            focusTrigger()
            press('Enter')
            await settle()
            expect(wrapper.find(part('dropdown')).exists()).toBe(false)
            expect(document.activeElement).toBe(document.body)
        })

        it.each(['keydown', 'keyup'])(
            'goes to the first item if the app opens it on %s',
            async (on) => {
                mountMenu('ref="menu" :triggers="[\'hover\']"', {
                    trigger: `<button @${on}.enter="$refs.menu.toggle()">Open</button>`,
                })
                focusTrigger()
                press('Enter')
                await release('Enter')
                expect(dropdown().isOpen).toBe(true)
                expect(focused()).toBe('Apple')
            },
        )

        it('leaves the focus where the app put it', async () => {
            mountMenu('@active-change="$refs.search.focus()"', {
                trigger: text,
                items: '<b-dropdown-item>One</b-dropdown-item><input ref="search">',
            })
            focusTrigger()
            press('Enter')
            await settle()
            expect(document.activeElement).toBe(wrapper.find('input').element)
        })

        it('goes into a menu that is open already', async () => {
            mountMenu(':triggers="[\'focus\']"')
            focusTrigger()
            await settle()
            expect(dropdown().isOpen).toBe(true)
            expect(focused()).toBe('Open')
            expect(press('ArrowUp')).toBe(false)
            expect(focused()).toBe('Date')
        })

        it.each([
            ['the focus trigger', ':triggers="[\'focus\']" :can-close="[\'escape\']"'],
            ['a context menu', ':triggers="[\'contextmenu\']"'],
            ['a disabled menu', 'disabled'],
            ['a dialog', 'aria-role="dialog"'],
            ['the switch', ':keyboard-navigation="false"'],
        ])('leaves the arrow keys alone with %s', async (_, attributes) => {
            mountMenu(attributes)
            focusTrigger()
            await settle()
            dropdown().isActive = false
            await settle()
            for (const key of ['ArrowDown', 'ArrowUp']) expect(press(key)).toBe(true)
            await settle()
            expect(dropdown().isOpen).toBe(false)
        })

        it.each(['aria-role="dialog"', ':keyboard-navigation="false"'])(
            'opens with Enter and keeps the focus with %s',
            async (attributes) => {
                mountMenu(attributes, { trigger: text })
                focusTrigger()
                press('Enter')
                await settle()
                expect(dropdown().isOpen).toBe(true)
                expect(document.activeElement!.matches(part('dropdown.trigger'))).toBe(true)
                expect(hasOnlyClassOf('dropdown.trigger', document.activeElement!)).toBe(true)
            },
        )

        it.each([
            ['a text field', '<input>'],
            ['a text area', '<textarea />'],
            ['a number', '<input type="number">'],
            ['a handler of the app', '<button @keydown.down.prevent>Open</button>'],
        ])('leaves the arrow keys to %s', async (_, trigger) => {
            mountMenu('', { trigger })
            focusTrigger()
            press('ArrowDown')
            await settle()
            expect(dropdown().isOpen).toBe(false)
        })

        it.each(['ArrowDown', 'ArrowUp'])(
            'leaves "%s" to a text field while the menu is open',
            async (key) => {
                // the app finds the items of its own autocomplete with these keys
                mountMenu(':triggers="[\'focus\']"', { trigger: '<input>' })
                focusTrigger()
                await settle()
                expect(dropdown().isOpen).toBe(true)
                expect(press(key)).toBe(true)
                expect(document.activeElement).toBe(wrapper.find('input').element)
            },
        )

        it('has nowhere to go in a menu without items', async () => {
            mountMenu('', { trigger: text, items: '<p>Text</p>' })
            focusTrigger()
            press('Enter')
            await settle()
            expect(dropdown().isOpen).toBe(true)
            expect(document.activeElement!.matches(part('dropdown.trigger'))).toBe(true)
            expect(hasOnlyClassOf('dropdown.trigger', document.activeElement!)).toBe(true)
            expect(press('ArrowDown')).toBe(true)
        })
    })

    describe('when the item with the focus goes away', () => {
        const mountList = (attributes = '', before = '') => {
            wrapper = mount(
                {
                    template: `<div><b-dropdown ${attributes}>
                        <template #trigger><button class="open">Open</button></template>${before}
                        <b-dropdown-item v-for="name in names" :key="name">
                            {{ name }}</b-dropdown-item></b-dropdown><input class="outside"></div>`,
                    data: () => ({ names: ['Apple', 'Berry', 'Cherry'] }),
                },
                { attachTo: document.body, global: { plugins: [Buefy] } },
            )
            vi.advanceTimersByTime(1)
        }
        const setNames = (...names: string[]) => wrapper.setData({ names })
        const field = '<input class="field">'

        it('go to the next item, or to the one before', async () => {
            mountList()
            await open()
            focus('Berry')
            await setNames('Apple', 'Cherry')
            expect(focused()).toBe('Cherry')
            await setNames('Apple')
            expect(focused()).toBe('Apple')
            await setNames()
            expect(focused()).toBe('Open')
            expect(dropdown().isOpen).toBe(true)
        })

        it('go to the search field', async () => {
            mountList('', field)
            await open()
            focus('Berry')
            await setNames('Apple')
            expect(document.activeElement!.className).toBe('field')
            focus('Apple')
            await setNames()
            expect(document.activeElement!.className).toBe('field')
        })

        it('work in an inline menu', async () => {
            mountList('inline')
            focus('Berry')
            await setNames('Apple', 'Cherry')
            expect(focused()).toBe('Cherry')
            await setNames()
            expect(document.activeElement).toBe(document.body)
        })

        it('leave the focus where the user or the app has put it', async () => {
            mountList()
            await open()
            focus('Berry')
            const outside = wrapper.find<HTMLElement>('.outside').element
            outside.focus()
            await setNames('Apple', 'Cherry')
            expect(document.activeElement).toBe(outside)
            focus('Cherry')
            ;(document.activeElement as HTMLElement).blur()
            await vi.advanceTimersByTimeAsync(0)
            await setNames('Apple')
            expect(document.activeElement).toBe(document.body)
        })

        it.each([':keyboard-navigation="false"', 'aria-role="dialog"'])(
            'leave the focus alone with %s',
            async (attributes) => {
                mountList(attributes)
                await open()
                focus('Berry')
                await setNames('Apple', 'Cherry')
                expect(document.activeElement).toBe(document.body)
            },
        )

        it('take the focus as a click where :focus-visible is unknown', async () => {
            const { matches } = Element.prototype
            vi.spyOn(Element.prototype, 'matches').mockImplementation(function (
                this: Element,
                selector: string,
            ) {
                if (selector.includes(':focus-visible')) throw new SyntaxError(selector)
                return matches.call(this, selector)
            })
            onTestFinished(() => {
                vi.restoreAllMocks()
            })
            mountList('', field)
            await open()
            focus('Berry')
            await setNames('Apple', 'Cherry')
            expect(focused()).toBe('Cherry')
        })

        it('leave the focus alone after the page was away in keep-alive', async () => {
            wrapper = mount(
                {
                    template: `<keep-alive><list v-if="isShown" :names="names" /></keep-alive>`,
                    components: {
                        List: {
                            props: ['names'],
                            template: `<b-dropdown inline><b-dropdown-item v-for="name in names"
                                :key="name">{{ name }}</b-dropdown-item></b-dropdown>`,
                        },
                    },
                    data: () => ({ isShown: true, names: ['Apple', 'Berry', 'Cherry'] }),
                },
                { attachTo: document.body, global: { plugins: [Buefy] } },
            )
            focus('Berry')
            await wrapper.setData({ isShown: false })
            await wrapper.setData({ isShown: true })
            expect(document.activeElement).toBe(document.body)
            await wrapper.setData({ names: ['Apple', 'Cherry'] })
            expect(focused()).not.toBe('Cherry')
            expect(document.activeElement).toBe(document.body)
        })

        it('end with the component', async () => {
            const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect')
            onTestFinished(() => disconnect.mockRestore())
            mountList()
            await open()
            focus('Berry')
            disconnect.mockClear()
            wrapper.unmount()
            expect(disconnect).toHaveBeenCalledOnce()
            await settle()
            expect(document.activeElement).toBe(document.body)
        })

        it('leave the focus alone if the menu closes too', async () => {
            mountList()
            await open()
            focus('Berry')
            dropdown().toggle()
            await setNames('Apple', 'Cherry')
            await settle()
            expect(document.activeElement).toBe(document.body)
        })
    })

    describe('on the trigger of a context menu', () => {
        const contextMenu = `:triggers="['contextmenu']"`
        const area = '<a href="#first">First</a> <button>Row</button>'
        const row = () => wrapper.find('button').element
        const requestMenu = (init: MouseEventInit = {}) =>
            row().dispatchEvent(
                new MouseEvent('contextmenu', { bubbles: true, cancelable: true, ...init }),
            )

        it.each([
            ['ContextMenu', {}],
            ['F10', { shiftKey: true }],
        ])('open it with %s, to the first item, and return', async (key, init) => {
            mountMenu(contextMenu, { trigger: area })
            row().focus()
            press(key, init)
            requestMenu()
            await settle()
            expect(focused()).toBe('Apple')
            press('Enter')
            await settle()
            expect(dropdown().isOpen).toBe(false)
            expect(wrapper.vm.$data).toEqual({ value: 'apple' })
            expect(document.activeElement).toBe(row())
        })

        it.each([
            ['the right button', undefined, { button: 2 }],
            ['the right button after the key', 'ContextMenu', { button: 2 }],
            ['Ctrl and a click on a Mac', 'Control', { ctrlKey: true }],
            ['a long touch', undefined, {}],
            ['F10 without Shift', 'F10', {}],
        ])('leave the focus alone with %s', async (_, key, init) => {
            mountMenu(contextMenu, { trigger: area })
            row().focus()
            if (key) press(key)
            requestMenu(init)
            await settle()
            expect(dropdown().isOpen).toBe(true)
            expect(document.activeElement).toBe(row())
            // the key counts only once
            requestMenu()
            await settle()
            requestMenu()
            await settle()
            expect(dropdown().isOpen).toBe(true)
            expect(document.activeElement).toBe(row())
        })

        it('forget a key that opened nothing when a pointer goes down', async () => {
            mountMenu(contextMenu, { trigger: area })
            row().focus()
            press('ContextMenu')
            row().dispatchEvent(new Event('pointerdown', { bubbles: true }))
            // a long touch, or Ctrl and a click on a Mac
            requestMenu()
            await settle()
            expect(dropdown().isOpen).toBe(true)
            expect(document.activeElement).toBe(row())
        })

        it('leave the focus alone if they are off', async () => {
            mountMenu(`${contextMenu} :keyboard-navigation="false"`, { trigger: area })
            row().focus()
            press('ContextMenu')
            requestMenu()
            await settle()
            expect(dropdown().isOpen).toBe(true)
            expect(document.activeElement).toBe(row())
            focus('Apple')
            press('Enter')
            // as before 3.6
            expect(document.activeElement!.textContent).toBe('First')
        })
    })

    it('keep a click in a custom item working while a test stops the clock', () => {
        wrapper = mount(
            {
                template: `<b-dropdown inline><b-dropdown-item custom>
                    <button @click="clicks++">Add</button></b-dropdown-item></b-dropdown>`,
                data: () => ({ clicks: 0 }),
            },
            { global: { plugins: [Buefy] } },
        )
        // `trigger()` would make the event newer than the listeners
        wrapper.find('button').element.click()
        expect(wrapper.vm.$data).toEqual({ clicks: 1 })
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
