import { page, userEvent } from 'vitest/browser'
import { describe, expect, it, onTestFinished } from 'vitest'
import { defineCustomElement } from 'vue'

import * as Buefy from '../src'
import { part, stateClass } from '../test-adapters/parts'
import { mount } from './mount'

/*
 * What counts as a click inside of a menu. `event.target` doesn't tell: seen from the document it
 * is the custom element that Buefy runs in, or an element that its own click has removed.
 */

const {
    BAutocomplete,
    BColorpicker,
    BDatepicker,
    BDropdown,
    BDropdownItem,
    BNavbar,
    BNavbarDropdown,
    BTaginput,
    BThemeSwitcher,
    BTimepicker,
    BTooltip,
} = Buefy
const components = {
    BAutocomplete,
    BColorpicker,
    BDatepicker,
    BDropdown,
    BDropdownItem,
    BNavbar,
    BNavbarDropdown,
    BTaginput,
    BThemeSwitcher,
    BTimepicker,
    BTooltip,
}

const text = (value: string) => page.getByText(value, { exact: true })

const opener = () => page.getByRole('button', { name: 'Open' }).or(page.getByPlaceholder('Open'))

let count = 0
const define = (options: object) => {
    const tag = `x-test-${count++}`
    customElements.define(tag, defineCustomElement(options))
    return tag
}

/** Mounts a template in a normal app, in a custom element, or in one inside of another one. */
const mountIn = (place: string, template: string, data = {}) => {
    if (place === 'an app') {
        mount(template, data)
        return
    }
    const content = { components, template, data: () => ({ ...data }) }
    let tag = define(content)
    if (place === 'a nested custom element') {
        tag = define({
            template: `<div><${tag} /></div>`,
            compilerOptions: { isCustomElement: (name: string) => name.startsWith('x-test') },
        })
    }
    const element = document.createElement(tag)
    document.body.append(element)
    onTestFinished(() => element.remove())
}
const places = ['an app', 'a custom element', 'a nested custom element']

describe.each(places)('in %s', (place) => {
    // the outside is a part of the same custom element
    const outside = '<p style="margin: 500px 0 0 700px">Outside</p>'

    it.each([
        [
            'dropdown',
            `<b-dropdown><template #trigger><button>Open</button></template><p>Inside</p></b-dropdown>`,
        ],
        [
            'dropdown in the body',
            `<b-dropdown append-to-body>
                <template #trigger><button>Open</button></template><p>Inside</p>
            </b-dropdown>`,
        ],
        [
            'autocomplete',
            `<b-autocomplete open-on-focus placeholder="Open" :data="['a']">
                <template #header><p>Inside</p></template>
            </b-autocomplete>`,
        ],
        [
            'autocomplete in the body',
            `<b-autocomplete open-on-focus append-to-body placeholder="Open" :data="['a']">
                <template #header><p>Inside</p></template>
            </b-autocomplete>`,
        ],
        [
            'taginput',
            `<b-taginput autocomplete open-on-focus placeholder="Open" :data="['a']">
                <template #header><p>Inside</p></template>
            </b-taginput>`,
        ],
        [
            'tooltip',
            `<b-tooltip :triggers="['click']" :auto-close="['outside']">
                <button>Open</button><template #content><p>Inside</p></template>
            </b-tooltip>`,
        ],
        ['datepicker', `<b-datepicker placeholder="Open"><p>Inside</p></b-datepicker>`],
        ['timepicker', `<b-timepicker placeholder="Open"><p>Inside</p></b-timepicker>`],
        [
            'colorpicker',
            `<b-colorpicker>
                <template #trigger><button>Open</button></template>
                <template #footer><p>Inside</p></template>
            </b-colorpicker>`,
        ],
    ])('keeps a %s open with a click inside, and closes it outside', async (_name, template) => {
        mountIn(place, `<div>${template}${outside}</div>`)
        await opener().click()
        await expect.element(text('Inside')).toBeVisible()
        await text('Inside').click()
        // the menu would take a moment to close
        await new Promise((resolve) => setTimeout(resolve, 200))
        await expect.element(text('Inside')).toBeVisible()
        await text('Outside').click()
        await expect.element(text('Inside')).not.toBeVisible()
    })

    it('closes a tooltip with a click inside if `auto-close` says so', async () => {
        mountIn(
            place,
            `<b-tooltip :triggers="['click']" :auto-close="['inside']">
                <button>Open</button><template #content><p>Inside</p></template>
            </b-tooltip>`,
        )
        await page.getByRole('button', { name: 'Open' }).click()
        await text('Inside').click()
        await expect.element(text('Inside')).not.toBeVisible()
    })

    it('keeps a navbar and its dropdown open with a click inside', async () => {
        mountIn(
            place,
            `<div>
                <b-navbar><template #start>
                    <b-navbar-dropdown label="Open"><p>Inside</p></b-navbar-dropdown>
                </template></b-navbar>
                ${outside}
            </div>`,
        )
        const press = (value: string) => (text(value).element() as HTMLElement).click()
        const burger = page.getByRole('button', { name: 'menu', includeHidden: true })
        ;(burger.element() as HTMLElement).click() // only visible on small screens
        press('Open')
        const dropdown = () => text('Open').element().parentElement!.className
        const menu = () => text('Open').element().closest(part('navbar.menu'))!.className
        await expect.poll(dropdown).toContain(stateClass('navbar.dropdown', 'open'))
        await expect.poll(menu).toContain(stateClass('navbar.menu', 'open'))
        press('Inside')
        await new Promise((resolve) => setTimeout(resolve, 100))
        expect(dropdown()).toContain(stateClass('navbar.dropdown', 'open'))
        expect(menu()).toContain(stateClass('navbar.menu', 'open'))
        press('Outside')
        await expect.poll(dropdown).not.toContain(stateClass('navbar.dropdown', 'open'))
        expect(menu()).not.toContain(stateClass('navbar.menu', 'open'))
    })

    it('returns the focus to the trigger of a dropdown', async () => {
        mountIn(
            place,
            `<b-dropdown>
                <template #trigger><button>Open</button></template>
                <b-dropdown-item>Item</b-dropdown-item>
            </b-dropdown>`,
        )
        const open = page.getByRole('button', { name: 'Open' })
        await open.click()
        await userEvent.tab()
        await userEvent.keyboard('{Enter}')
        await expect.element(text('Item')).not.toBeVisible()
        const root = open.element().getRootNode() as Document | ShadowRoot
        await expect.poll(() => root.activeElement).toBe(open.element())
    })
})

describe.each(places)('a theme switcher in %s', (place) => {
    it('returns the focus to its button', async () => {
        mountIn(place, '<b-theme-switcher variant="dropdown" />')
        const button = page.getByRole('button').element()
        const root = button.getRootNode() as Document | ShadowRoot
        await userEvent.click(button)
        await expect.poll(() => root.activeElement?.matches('input:checked')).toBe(true)
        await userEvent.keyboard('{Enter}')
        await expect.poll(() => root.activeElement).toBe(button)
    })
})

describe('an element that its own click removes', () => {
    const more = '<button v-if="!more" @click="more = true">More</button><p v-else>All</p>'
    it.each([
        [
            'dropdown',
            `<b-dropdown><template #trigger><button>Open</button></template>${more}</b-dropdown>`,
        ],
        [
            'autocomplete',
            `<b-autocomplete open-on-focus placeholder="Open" :data="['a']">
                <template #header>${more}</template>
            </b-autocomplete>`,
        ],
        [
            'tooltip',
            `<b-tooltip :triggers="['click']" :auto-close="['outside']">
                <button>Open</button><template #content>${more}</template>
            </b-tooltip>`,
        ],
    ])('does not close a %s', async (_name, template) => {
        mountIn('an app', template, { more: false })
        await opener().click()
        await text('More').click()
        await new Promise((resolve) => setTimeout(resolve, 200))
        await expect.element(text('All')).toBeVisible()
    })
})

// Vue removes the item between the two listeners of a real click. A click from code doesn't do that.
describe('a navbar item that its own click removes', () => {
    const item = '<b-navbar-item v-if="loggedIn" @click="loggedIn = false">Log out</b-navbar-item>'

    it('closes the open burger menu', async () => {
        await page.viewport(400, 800)
        onTestFinished(() => page.viewport(1200, 800))
        const state = mount(
            `<b-navbar v-model="open"><template #start>${item}</template></b-navbar>`,
            { open: false, loggedIn: true },
        )
        await page.getByRole('button', { name: 'menu' }).click()
        expect(state.open).toBe(true)
        await text('Log out').click()
        await expect.element(text('Log out')).not.toBeInTheDocument()
        expect(state).toEqual({ open: false, loggedIn: false })
    })

    it('closes its dropdown', async () => {
        const state = mount(
            `<b-navbar><template #start>
                <b-navbar-dropdown label="Open" @active-change="open = $event">${item}</b-navbar-dropdown>
            </template></b-navbar>`,
            { open: false, loggedIn: true },
        )
        await text('Open').click()
        await expect.poll(() => state.open).toBe(true)
        await text('Log out').click()
        await expect.poll(() => state).toEqual({ open: false, loggedIn: false })
    })

    it('can remove the whole navbar', async () => {
        const state = mount(
            `<b-navbar v-if="loggedIn"><template #start>
                <b-navbar-dropdown label="Open">${item}</b-navbar-dropdown>
            </template></b-navbar>`,
            { loggedIn: true },
        )
        await text('Open').click()
        await text('Log out').click()
        await expect.element(text('Open')).not.toBeInTheDocument()
        expect(state.loggedIn).toBe(false)
    })
})
