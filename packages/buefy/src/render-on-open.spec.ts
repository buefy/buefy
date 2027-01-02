import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'

import Buefy from './index'
import { BAutocomplete, BDatetimepicker, BDropdown } from './index'
import type { BuefyConfigOptions } from './index'
import { isMobile } from './utils/helpers'
import { anyPart, part, stateClass } from '../test-adapters/parts'

const date = new Date(2026, 0, 15, 10, 30)

const ITEMS = `<template #trigger><button>Open</button></template>
    <b-dropdown-item value="a">A</b-dropdown-item>
    <b-dropdown-item value="b">B</b-dropdown-item>`

/** `$` is where the test puts `render-on-open`, or nothing. */
const menus: Record<string, string> = {
    'a dropdown': `<b-dropdown $ v-model="choice" aria-role="listbox">${ITEMS}</b-dropdown>`,
    'a dropdown in the body': `<b-dropdown $ append-to-body>${ITEMS}</b-dropdown>`,
    'a dropdown that opens upward': `<b-dropdown $ position="is-top-left">${ITEMS}</b-dropdown>`,
    'a datepicker': '<b-datepicker $ v-model="date" locale="en-US" />',
    'a datepicker for months': '<b-datepicker $ v-model="date" type="month" locale="en-US" />',
    'a datepicker with slots': `<b-datepicker $ v-model="date" locale="en-US">
        <template #header><input class="mine" /></template><button>Today</button>
    </b-datepicker>`,
    'a datepicker in the body': '<b-datepicker $ v-model="date" locale="en-US" append-to-body />',
    'a timepicker': '<b-timepicker $ v-model="date" locale="en-US" enable-seconds />',
    'a clockpicker': '<b-clockpicker $ v-model="date" locale="en-US" />',
    'a colorpicker': '<b-colorpicker $ model-value="#ff0000" />',
    'a datetimepicker': '<b-datetimepicker $ v-model="date" locale="en-US" />',
    'a datetimepicker with seconds': `<b-datetimepicker $ v-model="date" locale="en-US"
        :timepicker="{ enableSeconds: true, hourFormat: '24' }" />`,
}

const lists: Record<string, string> = {
    'an autocomplete': `<b-autocomplete $ open-on-focus :data="['One', 'Two']" />`,
    'an autocomplete with groups and slots': `<b-autocomplete $ open-on-focus group-field="name"
        group-options="items" :data="[{ name: 'G', items: ['One', 'Two'] }]">
        <template #header>Header</template><template #footer>Footer</template>
    </b-autocomplete>`,
    'a taginput': `<b-taginput $ autocomplete open-on-focus :data="['One', 'Two']" />`,
}

const wait = () => new Promise((resolve) => setTimeout(resolve))

const mountPage = (template: string, options?: BuefyConfigOptions) =>
    mount(
        { template, data: () => ({ choice: 'b', date: new Date(date) }) },
        { global: { plugins: [[Buefy, options ?? {}]] }, attachTo: document.body },
    )

type Page = ReturnType<typeof mountPage>

const withProp = (template: string, isOn: boolean, other = '') =>
    template.replace('$', isOn ? `render-on-open ${other}` : other)

/**
 * A copy of the page, with the menus that moved to the body. An attribute that was added later
 * comes later in the HTML, so they are sorted.
 */
const copyPage = () => {
    const page = document.body.cloneNode(true) as HTMLElement
    page.querySelectorAll('*').forEach((el) => {
        const attributes = Array.from(el.attributes).sort((a, b) => (a.name < b.name ? -1 : 1))
        attributes.forEach(({ name }) => el.removeAttribute(name))
        attributes.forEach(({ name, value }) => el.setAttribute(name, value))
    })
    return page
}

/** Ids have another number in each app. */
const withoutNumbers = (html: string) => html.replace(/\b((?:b|cp)-[a-z-]+)-\d+\b/g, '$1')

const getHtml = () => withoutNumbers(copyPage().innerHTML)

/** The same, without what `render-on-open` leaves out. */
const getHtmlAround = (selector: string) => {
    const page = copyPage()
    page.querySelectorAll(selector).forEach((content) => content.replaceChildren())
    return withoutNumbers(page.innerHTML)
}

/** Menus without an element in them, also the ones in the body. */
const countEmptyMenus = () =>
    Array.from(document.querySelectorAll(part('dropdown.content'))).filter(
        (content) => content.childElementCount === 0,
    ).length

const clickTrigger = async (wrapper: Page) => {
    await wrapper.get(part('dropdown.trigger')).trigger('click')
    await wait()
    await nextTick()
}

const focusField = async (wrapper: Page) => {
    await wrapper.get('input').trigger('focus')
    await nextTick()
}

/** What a page shows closed, open for the first time, and closed again. */
const record = async (
    template: string,
    open: (wrapper: Page) => Promise<void>,
    close: (wrapper: Page) => Promise<void>,
    content: string,
) => {
    const wrapper = mountPage(template)
    await nextTick()
    const closed = { around: getHtmlAround(content), all: getHtml() }
    await open(wrapper)
    const opened = getHtml()
    await close(wrapper)
    const closedAgain = getHtml()
    wrapper.unmount()
    return { closed, opened, closedAgain }
}

const closeMenu = async (wrapper: Page) => {
    wrapper.findAllComponents({ name: 'BDropdown' }).forEach((dropdown) => {
        dropdown.vm.isActive = false
    })
    await nextTick()
}

const closeList = async (wrapper: Page) => {
    wrapper.getComponent({ name: 'BAutocomplete' }).vm.isActive = false
    await nextTick()
}

const findIn = (html: string, selector: string) =>
    new DOMParser().parseFromString(html, 'text/html').querySelectorAll(selector)

describe('render-on-open', () => {
    // a list that stays listens to the clicks of later tests
    enableAutoUnmount(afterEach)

    afterEach(() => {
        vi.restoreAllMocks()
        document.body.innerHTML = ''
    })

    describe.each(Object.keys(menus))('of %s', (name) => {
        const content = part('dropdown.content')

        it('leaves out only the content of the closed menu', async () => {
            const eager = await record(
                withProp(menus[name], false),
                clickTrigger,
                closeMenu,
                content,
            )
            const lazy = await record(withProp(menus[name], true), clickTrigger, closeMenu, content)
            expect(lazy.closed.around).toBe(eager.closed.around)
            expect(lazy.closed.all.length).toBeLessThan(eager.closed.all.length)
            expect(findIn(lazy.closed.all, content)).not.toHaveLength(0)
            expect(findIn(lazy.closed.all, part('dropdown.item'))).toHaveLength(0)
        })

        it('is the same as without it once the menu has opened, and after it closed', async () => {
            const eager = await record(
                withProp(menus[name], false),
                clickTrigger,
                closeMenu,
                content,
            )
            const lazy = await record(withProp(menus[name], true), clickTrigger, closeMenu, content)
            expect(eager.opened).toContain(stateClass('dropdown', 'open'))
            expect(lazy.opened).toBe(eager.opened)
            expect(lazy.closedAgain).toBe(eager.closedAgain)
        })

        it('changes nothing in an inline menu', async () => {
            const inline = (isOn: boolean) => withProp(menus[name], isOn, 'inline')
            const eager = mountPage(inline(false))
            expect(eager.find(part('dropdown', 'inline')).exists()).toBe(true)
            await nextTick()
            const expected = getHtml()
            eager.unmount()
            mountPage(inline(true))
            await nextTick()
            expect(getHtml()).toBe(expected)
        })
    })

    describe.each(Object.keys(lists))('of %s', (name) => {
        const content = '[role="listbox"]'

        it('leaves out only the options of the closed list', async () => {
            const eager = await record(withProp(lists[name], false), focusField, closeList, content)
            const lazy = await record(withProp(lists[name], true), focusField, closeList, content)
            expect(lazy.closed.around).toBe(eager.closed.around)
            expect(eager.closed.all).toContain('role="option"')
            expect(lazy.closed.all).not.toContain('>One<')
            // `aria-controls` of the field points to it
            expect(lazy.closed.all).toContain('role="listbox"')
        })

        it('is the same as without it once the list has opened, and after it closed', async () => {
            const eager = await record(withProp(lists[name], false), focusField, closeList, content)
            const lazy = await record(withProp(lists[name], true), focusField, closeList, content)
            expect(eager.opened).toContain('>One<')
            expect(lazy.opened).toBe(eager.opened)
            expect(lazy.closedAgain).toBe(eager.closedAgain)
        })
    })

    it.each(['datepicker', 'timepicker', 'clockpicker', 'datetimepicker'])(
        'changes nothing in the native %s of a phone',
        async (name) => {
            vi.spyOn(isMobile, 'any').mockReturnValue(true)
            const eager = mountPage(`<b-${name} />`)
            await nextTick()
            const expected = getHtml()
            expect(eager.find(part('dropdown.menu')).exists()).toBe(false)
            eager.unmount()
            mountPage(`<b-${name} render-on-open />`)
            await nextTick()
            expect(getHtml()).toBe(expected)
        },
    )

    describe('as an option of the app', () => {
        const all = Object.values({ ...menus, ...lists })
            .map((template) => withProp(template, false))
            .join('')

        it('is off by default', async () => {
            const wrapper = mountPage(all)
            await nextTick()
            expect(countEmptyMenus()).toBe(0)
            expect(
                wrapper.findAll(
                    `${anyPart('autocomplete', 'taginput.autocomplete')} [role="option"]`,
                ),
            ).toHaveLength(6)
        })

        it('turns it on for all menus, pickers and lists', async () => {
            const wrapper = mountPage(all, { defaultRenderOnOpen: true })
            await nextTick()
            const count = (selector: string) => document.querySelectorAll(selector).length
            expect(countEmptyMenus()).toBe(Object.keys(menus).length)
            expect(
                count(`${anyPart('autocomplete', 'taginput.autocomplete')} [role="listbox"]`),
            ).toBe(Object.keys(lists).length)
            expect(
                count(`${anyPart('autocomplete', 'taginput.autocomplete')} [role="option"]`),
            ).toBe(0)
            expect(wrapper.findAllComponents({ name: 'BDropdownItem' })).toHaveLength(0)
            expect(wrapper.findAllComponents({ name: 'BDatepickerTable' })).toHaveLength(0)
            expect(wrapper.findAllComponents({ name: 'BSelect' })).toHaveLength(0)
        })

        it('can be turned off for one of them', async () => {
            const wrapper = mountPage(
                `<b-dropdown :render-on-open="false">${ITEMS}</b-dropdown>
                <b-datepicker :render-on-open="false" />
                <b-autocomplete :render-on-open="false" :data="['One']" />
                <b-timepicker />`,
                { defaultRenderOnOpen: true },
            )
            await nextTick()
            expect(countEmptyMenus()).toBe(1)
            expect(wrapper.findAll('[role="option"]')).toHaveLength(1)
        })

        it('is an option of each app on a page', async () => {
            const mountApp = (options?: BuefyConfigOptions) =>
                mountPage(`<b-dropdown>${ITEMS}</b-dropdown><b-datepicker />`, options)
            const pages = [
                mountApp({ defaultRenderOnOpen: true }),
                mountApp(),
                mountApp({ defaultRenderOnOpen: true }),
                mountApp({ defaultRenderOnOpen: false }),
            ]
            await nextTick()
            const count = (page: Page) =>
                page
                    .findAll(part('dropdown.content'))
                    .filter((el) => el.element.childElementCount > 0).length
            expect(pages.map(count)).toEqual([0, 2, 0, 2])
            // also in what an app renders later
            for (const page of pages) await clickTrigger(page)
            expect(pages.map(count)).toEqual([1, 2, 1, 2])
        })

        it('leaves the small menu of the theme switcher as it is', async () => {
            const wrapper = mountPage('<b-theme-switcher variant="dropdown" />', {
                defaultRenderOnOpen: true,
            })
            await nextTick()
            expect(wrapper.findAll(`${part('dropdown.content')} input[type="radio"]`)).toHaveLength(
                3,
            )
        })
    })

    describe('of a dropdown', () => {
        const mountMenu = (attributes = '', items = ITEMS) =>
            mountPage(`<b-dropdown render-on-open ${attributes}>${items}</b-dropdown>`)
        const getItems = (wrapper: Page) => wrapper.findAll(part('dropdown.item'))

        it.each(['', 'render-on-open'])(
            'gives the default slot no argument of its own (%s)',
            async (attribute) => {
                const wrapper = mountPage(
                    `<b-dropdown ${attribute} v-slot="props">
                        <b-dropdown-item>{{ JSON.stringify(props) }}</b-dropdown-item>
                    </b-dropdown>`,
                )
                wrapper.getComponent({ name: 'BDropdown' }).vm.isActive = true
                await nextTick()
                expect(wrapper.get(part('dropdown.item')).text()).toBe('{}')
            },
        )

        it('renders the content when a method of the dropdown opens it', async () => {
            const wrapper = mountMenu()
            wrapper.getComponent({ name: 'BDropdown' }).vm.toggle()
            await wait()
            expect(getItems(wrapper)).toHaveLength(2)
        })

        it('renders the content when the pointer opens it', async () => {
            const wrapper = mountMenu(`:triggers="['hover']"`)
            await wrapper.get(part('dropdown.trigger')).trigger('mouseenter')
            expect(getItems(wrapper)).toHaveLength(2)
            await wrapper.get(part('dropdown')).trigger('mouseleave')
            expect(getItems(wrapper)).toHaveLength(2)
        })

        it('does not render the content of a disabled dropdown', async () => {
            const wrapper = mountMenu('disabled')
            await clickTrigger(wrapper)
            expect(getItems(wrapper)).toHaveLength(0)
        })

        it('shows a value that was set while it was closed', async () => {
            const wrapper = mountMenu('v-model="choice"')
            await wrapper.setData({ choice: 'a' })
            await clickTrigger(wrapper)
            expect(wrapper.get(part('dropdown.item', 'selected')).text()).toBe('A')
        })

        it('still selects a value with selectItem() while it is closed', async () => {
            const wrapper = mountMenu('v-model="choice"')
            wrapper.getComponent({ name: 'BDropdown' }).vm.selectItem('a')
            expect(wrapper.vm.choice).toBe('a')
        })

        it('keeps the content of a menu that is no longer inline', async () => {
            const wrapper = mountPage(
                `<b-dropdown render-on-open :inline="choice === 'b'">${ITEMS}</b-dropdown>`,
            )
            expect(getItems(wrapper)).toHaveLength(2)
            await wrapper.setData({ choice: 'a' })
            expect(getItems(wrapper)).toHaveLength(2)
        })

        it('renders the content of a menu that becomes inline, and keeps it', async () => {
            const wrapper = mountPage(
                `<b-dropdown render-on-open :inline="choice === 'a'">${ITEMS}</b-dropdown>`,
            )
            expect(getItems(wrapper)).toHaveLength(0)
            await wrapper.setData({ choice: 'a' })
            expect(getItems(wrapper)).toHaveLength(2)
            await wrapper.setData({ choice: 'b' })
            expect(getItems(wrapper)).toHaveLength(2)
        })

        it('keeps the content of a menu that is disabled while it is open', async () => {
            const wrapper = mountPage(
                `<b-dropdown render-on-open :disabled="choice === 'a'">${ITEMS}</b-dropdown>`,
            )
            await clickTrigger(wrapper)
            await wrapper.setData({ choice: 'a' })
            expect(getItems(wrapper)).toHaveLength(2)
        })

        it('renders nothing for a menu that opens and closes at once', async () => {
            const wrapper = mountMenu()
            const dropdown = wrapper.getComponent({ name: 'BDropdown' }).vm
            dropdown.isActive = true
            dropdown.isActive = false
            await nextTick()
            expect(getItems(wrapper)).toHaveLength(0)
        })

        it('renders the content when the prop is turned off, and keeps it', async () => {
            const wrapper = mountPage(
                `<b-dropdown :render-on-open="choice === 'b'">${ITEMS}</b-dropdown>`,
            )
            expect(getItems(wrapper)).toHaveLength(0)
            await wrapper.setData({ choice: 'a' })
            expect(getItems(wrapper)).toHaveLength(2)
            await wrapper.setData({ choice: 'b' })
            expect(getItems(wrapper)).toHaveLength(2)
        })

        it('sets a ref of the page inside the menu when it opens', async () => {
            const wrapper = mountMenu(
                '',
                `<template #trigger><button>Open</button></template>
                <b-dropdown-item custom><input ref="search" /></b-dropdown-item>`,
            )
            expect(wrapper.vm.$refs.search).toBeUndefined()
            await clickTrigger(wrapper)
            expect(wrapper.vm.$refs.search).toBeInstanceOf(HTMLInputElement)
        })

        it('keeps what the user did in the menu when it closes', async () => {
            const wrapper = mountMenu(
                '',
                `<template #trigger><button>Open</button></template>
                <b-dropdown-item custom><input class="search" /></b-dropdown-item>`,
            )
            await clickTrigger(wrapper)
            const search = wrapper.get('.search').element
            await closeMenu(wrapper)
            await clickTrigger(wrapper)
            expect(wrapper.get('.search').element).toBe(search)
        })
    })

    describe('in an app that extends a component', () => {
        const mountOwn = (components: Record<string, object>, template: string) =>
            mount(
                { template, components },
                { global: { plugins: [Buefy] }, attachTo: document.body },
            )
        /** Names that an app can have chosen for its own data, values and methods. */
        const OWN = [
            'hasRenderedContent',
            'rendersContent',
            'contentSlot',
            'hasRenderedOptions',
            'rendersOptions',
            'renderedData',
            'unopenedTimepicker',
        ]
        const ownData = () => Object.fromEntries(OWN.map((name) => [name, 'mine']))
        const ownComputed = Object.fromEntries(OWN.map((name) => [name, () => []]))

        describe.each(['', 'render-on-open'])('with "%s"', (attribute) => {
            it.each([
                ['data', { data: ownData }],
                ['computed values', { computed: ownComputed }],
                ['methods', { methods: ownComputed }],
            ])('leaves %s of the app with any name to a dropdown', async (_, own) => {
                const OwnDropdown = { extends: BDropdown, ...own }
                const wrapper = mountOwn(
                    { OwnDropdown },
                    `<own-dropdown ${attribute}>${ITEMS}</own-dropdown>`,
                )
                expect(wrapper.findAll(part('dropdown.item'))).toHaveLength(attribute ? 0 : 2)
                await wrapper.get(part('dropdown.trigger')).trigger('click')
                await wait()
                expect(wrapper.findAll(part('dropdown.item'))).toHaveLength(2)
                wrapper.getComponent(OwnDropdown).vm.isActive = false
                await nextTick()
                expect(wrapper.findAll(part('dropdown.item'))).toHaveLength(2)
            })

            it.each([
                ['data', { data: ownData }],
                ['computed values', { computed: ownComputed }],
                ['methods', { methods: ownComputed }],
            ])('leaves %s of the app with any name to an autocomplete', async (_, own) => {
                const OwnAutocomplete = { extends: BAutocomplete, ...own }
                const wrapper = mountOwn(
                    { OwnAutocomplete },
                    `<own-autocomplete ${attribute} open-on-focus :data="['One', 'Two']" />`,
                )
                expect(wrapper.findAll('[role="option"]')).toHaveLength(attribute ? 0 : 2)
                await wrapper.get('input').trigger('focus')
                await nextTick()
                expect(wrapper.findAll('[role="option"]')).toHaveLength(2)
                wrapper.getComponent(OwnAutocomplete).vm.isActive = false
                await nextTick()
                expect(wrapper.findAll('[role="option"]')).toHaveLength(2)
            })

            it.each([
                ['data', { data: ownData }],
                ['computed values', { computed: ownComputed }],
                ['methods', { methods: ownComputed }],
            ])('leaves %s of the app with any name to a datetimepicker', async (_, own) => {
                const wrapper = mountOwn(
                    { OwnPicker: { extends: BDatetimepicker, ...own } },
                    `<own-picker ${attribute} :model-value="new Date(2026, 0, 2, 15, 4, 5)"
                        locale="en-US" :timepicker="{ enableSeconds: true }" />`,
                )
                const text = wrapper.get('input').element.value.replace(/\s/g, ' ')
                expect(text).toBe('1/2/2026, 3:04:05 PM')
            })
        })
    })

    describe('of a menu that starts open', () => {
        const OpenDropdown = { extends: BDropdown, data: () => ({ isActive: true }) }
        const OpenAutocomplete = { extends: BAutocomplete, data: () => ({ isActive: true }) }
        const components = { OpenDropdown, OpenAutocomplete }
        const template = `<open-dropdown render-on-open>${ITEMS}</open-dropdown>
            <open-autocomplete render-on-open :data="['One', 'Two']" />`

        it('keeps its content while it closes, and after that', async () => {
            const wrapper = mount(
                { template, components },
                { global: { plugins: [Buefy] }, attachTo: document.body },
            )
            expect(wrapper.findAll(`a${part('dropdown.item')}:not([role])`)).toHaveLength(2)
            expect(wrapper.findAll('[role="option"]')).toHaveLength(2)
            wrapper.getComponent(OpenDropdown).vm.isActive = false
            wrapper.getComponent(OpenAutocomplete).vm.isActive = false
            await nextTick()
            expect(wrapper.findAll(`a${part('dropdown.item')}:not([role])`)).toHaveLength(2)
            expect(wrapper.findAll('[role="option"]')).toHaveLength(2)
            await wait()
            expect(wrapper.findAll(`a${part('dropdown.item')}:not([role])`)).toHaveLength(2)
            expect(wrapper.findAll('[role="option"]')).toHaveLength(2)
        })

        it('has its content in the HTML of a server', async () => {
            // a list that is rendered here like on a server is never unmounted, and would listen
            // to the clicks of later tests
            vi.spyOn(document, 'addEventListener').mockImplementation(() => {})
            const html = await renderToString(
                createSSRApp({ template, components }).use(Buefy, { defaultRenderOnOpen: true }),
            )
            const items = [part('dropdown.item'), part('autocomplete.option')].join()
            expect(findIn(html, items)).toHaveLength(4)
        })
    })

    describe('in a form that is reset', () => {
        const FORM = `<form>
            <b-dropdown $ v-model="choice">${ITEMS}</b-dropdown>
            <b-datepicker $ v-model="date" locale="en-US" editable />
            <b-timepicker $ v-model="date" locale="en-US" editable />
            <b-datetimepicker $ v-model="date" locale="en-US" editable />
            <b-colorpicker $ v-model="color" />
            <b-autocomplete $ v-model="text" open-on-focus :data="['One', 'Two']" />
        </form>`
        const mountForm = (isOn: boolean) =>
            mount(
                {
                    template: FORM.replace(/\$/g, isOn ? 'render-on-open' : ''),
                    data: () => ({
                        choice: 'b',
                        date: new Date(date),
                        color: '#ff0000',
                        text: 'On',
                    }),
                },
                { global: { plugins: [Buefy] }, attachTo: document.body },
            )
        const getFields = (wrapper: ReturnType<typeof mountForm>) =>
            wrapper
                .findAll(
                    `${part('dropdown.trigger')} input, ${anyPart('autocomplete', 'taginput.autocomplete')} input`,
                )
                .map((input) => {
                    return (input.element as HTMLInputElement).value
                })

        it('keeps the values of the app, as without it', async () => {
            const eager = mountForm(false)
            const lazy = mountForm(true)
            expect(getFields(lazy)).toEqual(getFields(eager))
            for (const wrapper of [eager, lazy]) {
                wrapper.get('form').element.reset()
                // the browser empties the text fields, also without `render-on-open`
                expect(getFields(wrapper)).toEqual(['', '', '', ''])
                await nextTick()
                expect(wrapper.vm.$data).toEqual({
                    choice: 'b',
                    date,
                    color: '#ff0000',
                    text: 'On',
                })
            }
            // a value from the app comes back in both
            for (const wrapper of [eager, lazy]) {
                await wrapper.setData({ date: new Date(2027, 2, 9, 8, 7), text: 'Two' })
            }
            expect(getFields(lazy)).toEqual(getFields(eager))
            expect(getFields(lazy)).toEqual(['3/9/2027', '8:07 AM', '3/9/2027, 8:07 AM', 'Two'])
        })

        it('shows the values of the app in a picker that opens after it', async () => {
            const wrapper = mountForm(true)
            wrapper.get('form').element.reset()
            await nextTick()
            for (const trigger of wrapper.findAll(part('dropdown.trigger'))) {
                await trigger.trigger('click')
            }
            await wait()
            await nextTick()
            expect(wrapper.get(part('dropdown.item', 'selected')).text()).toBe('B')
            expect(wrapper.get(part('datepicker.day', 'selected')).text()).toBe('15')
            const selects = wrapper.findAll(`${part('timepicker')} select`).map((select) => {
                return (select.element as HTMLSelectElement).value
            })
            expect(selects.slice(0, 3)).toEqual(['10', '30', 'AM'])
        })
    })

    describe('of a picker', () => {
        it.each([
            ['datepicker', ''],
            ['datepicker', 'type="month"'],
            ['timepicker', ''],
            ['clockpicker', ''],
            ['datetimepicker', ''],
            ['datetimepicker', `:timepicker="{ enableSeconds: true }"`],
        ])(
            'follows a locale that changes while the %s is closed (%s)',
            async (name, attributes) => {
                const mountPicker = (isOn: boolean) =>
                    mount(
                        {
                            template: `<b-${name} v-model="date" :locale="locale" ${attributes}
                                :render-on-open="isOn" />`,
                            data: () => ({ date: new Date(date), locale: 'en-US', isOn }),
                        },
                        { global: { plugins: [Buefy] }, attachTo: document.body },
                    )
                const htmls = []
                const texts = []
                for (const isOn of [false, true]) {
                    const wrapper = mountPicker(isOn)
                    await wrapper.setData({ locale: 'ja-JP' })
                    texts.push(wrapper.get('input').element.value)
                    await wrapper.get(part('dropdown.trigger')).trigger('click')
                    await wait()
                    await nextTick()
                    htmls.push(getHtml())
                    wrapper.unmount()
                    document.body.innerHTML = ''
                }
                expect(texts[1]).toBe(texts[0])
                expect(htmls[1]).toBe(htmls[0])
                expect(htmls[1]).not.toMatch(/AM|January/)
            },
        )

        it('shows the month of a date that was set while it was closed', async () => {
            const wrapper = mountPage(
                '<b-datepicker render-on-open v-model="date" locale="en-US" />',
            )
            await wrapper.setData({ date: new Date(2027, 4, 20) })
            expect(wrapper.get('input').element.value).toBe('5/20/2027')
            await clickTrigger(wrapper)
            expect(wrapper.get(part('datepicker.day', 'selected')).text()).toBe('20')
            const [month, year] = wrapper.findAll('select')
            expect([month.element.value, year.element.value]).toEqual(['4', '2027'])
        })

        it('shows a time that was set while it was closed', async () => {
            const wrapper = mountPage(
                '<b-timepicker render-on-open v-model="date" locale="en-US" hour-format="24" />',
            )
            await wrapper.setData({ date: new Date(2026, 0, 15, 17, 45) })
            await clickTrigger(wrapper)
            expect(wrapper.findAll('select').map((select) => select.element.value)).toEqual([
                '17',
                '45',
            ])
        })

        it.each(['datepicker', 'timepicker', 'clockpicker', 'datetimepicker'])(
            'validates a closed %s',
            async (name) => {
                const wrapper = mountPage(
                    `<b-field label="When"><b-${name} ref="picker" render-on-open editable required /></b-field>`,
                )
                const picker = wrapper.vm.$refs.picker as {
                    checkHtml5Validity: () => boolean
                    isValid: boolean
                }
                expect(picker.isValid).toBe(true)
                expect(picker.checkHtml5Validity()).toBe(false)
                expect(picker.isValid).toBe(false)
            },
        )

        it('reads a typed date while it is closed', async () => {
            const wrapper = mountPage(
                '<b-datepicker render-on-open v-model="date" locale="en-US" />',
            )
            const input = wrapper.get('input')
            input.element.value = '3/9/2027'
            await input.trigger('change')
            expect(wrapper.vm.date).toEqual(new Date(2027, 2, 9, 12))
        })

        describe.each([
            ['en-US', { enableSeconds: true }],
            ['en-US', { 'enable-seconds': '', 'hour-format': '24' }],
            ['en-GB', { hourFormat: '12' }],
            ['ko', undefined],
            ['ar', { enableSeconds: true }],
            ['de', undefined],
        ])('a closed datetimepicker in %s with the time options %j', (locale, timepicker) => {
            const mountPicker = (isOn: boolean) =>
                mount(
                    {
                        template: `<b-datetimepicker v-model="date" :locale="locale"
                            :timepicker="timepicker" :render-on-open="isOn" />`,
                        data: () => ({ date: null as Date | null, locale, timepicker, isOn }),
                    },
                    { global: { plugins: [Buefy] }, attachTo: document.body },
                )
            const afternoon = new Date(2026, 0, 15, 14, 5, 9)

            it('writes the date like an opened one', async () => {
                const eager = mountPicker(false)
                await eager.setData({ date: afternoon })
                const lazy = mountPicker(true)
                await lazy.setData({ date: afternoon })
                const text = lazy.get('input').element.value
                expect(text).toBe(eager.get('input').element.value)
                expect(text).toMatch(/\d/)
            })

            it('reads what it wrote', async () => {
                const lazy = mountPicker(true)
                await lazy.setData({ date: afternoon })
                const input = lazy.get('input')
                const text = input.element.value
                await lazy.setData({ date: new Date(2020, 0, 1) })
                input.element.value = text
                await input.trigger('change')
                const seconds = /enable/.test(JSON.stringify(timepicker)) ? 9 : 0
                expect(lazy.vm.date).toEqual(new Date(2026, 0, 15, 14, 5, seconds))
            })
        })
    })

    describe('on a server', () => {
        const render = (template: string, options = {}) =>
            renderToString(createSSRApp({ template, data: () => ({ date }) }).use(Buefy, options))
        const LINKS = `<b-dropdown-item has-link><a href="/about">About</a></b-dropdown-item>`

        it('leaves links in a closed menu out of the HTML', async () => {
            expect(await render(`<b-dropdown>${LINKS}</b-dropdown>`)).toContain('href="/about"')
            const html = await render(`<b-dropdown render-on-open>${LINKS}</b-dropdown>`)
            expect(html).not.toContain('href="/about"')
            expect(findIn(html, part('dropdown.content'))).toHaveLength(1)
        })

        it('keeps the links of an inline menu', async () => {
            const html = await render(`<b-dropdown render-on-open inline>${LINKS}</b-dropdown>`)
            expect(html).toContain('href="/about"')
        })

        it('renders pickers without their calendar and fields', async () => {
            const pickers = `<b-datepicker :model-value="date" locale="en-US" />
                <b-datetimepicker :model-value="date" locale="en-US" />
                <b-timepicker :model-value="date" locale="en-US" />`
            const eager = await render(pickers)
            const lazy = await render(pickers, { defaultRenderOnOpen: true })
            expect(eager).toContain('Previous month')
            expect(eager).toContain('<select')
            expect(lazy).not.toContain('Previous month')
            expect(lazy).not.toContain('<select')
            expect(lazy).toContain('value="1/15/2026"')
            expect(lazy.length).toBeLessThan(eager.length / 10)
        })
    })
})
