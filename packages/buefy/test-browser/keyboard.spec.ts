import axe from 'axe-core'
import { page, userEvent } from 'vitest/browser'
import { describe, expect, it, onTestFinished } from 'vitest'
import { defineComponent, h, markRaw } from 'vue'

import { part } from '../test-adapters/parts'
import { mount } from './mount'
import './short-animations.css'

/* Menus and navbars without a mouse, with the default actions of the browser that jsdom lacks. */

const press = (key: string) => userEvent.keyboard(key === 'Space' ? '[Space]' : `{${key}}`)
const focusedText = () => document.activeElement?.textContent?.trim()
const button = (name: string) => page.getByRole('button', { name, exact: true })
const focus = (name: string) => (button(name).element() as HTMLElement).focus()

/** Presses Tab until the focus leaves the page or repeats, and returns where it stopped. */
const tabStops = async () => {
    const stops: string[] = []
    for (let i = 0; i < 20; i++) {
        await userEvent.tab()
        const text = focusedText()
        if (document.activeElement === document.body || !text || stops.includes(text)) break
        stops.push(text)
    }
    return stops
}

/** Makes the page higher than the window, so that Space would scroll it. */
const makePageScroll = () => {
    const filler = document.createElement('div')
    filler.style.height = '5000px'
    document.body.append(filler)
    onTestFinished(() => {
        filler.remove()
        window.scrollTo(0, 0)
    })
}
/** Scrolling starts a moment after the key press, and can be smooth. */
const expectNoScroll = async () => {
    await new Promise((resolve) => setTimeout(resolve, 200))
    expect(window.scrollY).toBe(0)
}

/** Returns the problems that axe finds, with their elements. */
const findViolations = async () => {
    const { violations } = await axe.run(document.body, {
        runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
    })
    return violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])
}

/** Renders a link the way the one of vue-router does. */
const RouterLink = markRaw(
    defineComponent({
        props: { to: { type: String, required: true } },
        setup:
            (props, { slots }) =>
            () =>
                h('a', { href: props.to }, slots.default?.()),
    }),
)

describe('Menu', () => {
    const menu = `<b-menu :accordion="false"><b-menu-list label="Menu">
        <b-menu-item label="Info" @click="clicks.push('Info')" />
        <b-menu-item label="Closed"><b-menu-item label="Hidden" /></b-menu-item>
        <b-menu-item label="Open" expanded>
            <b-menu-item label="Users" @click="clicks.push('Users')" />
            <b-menu-item label="Off" disabled @click="clicks.push('Off')" />
        </b-menu-item>
        <b-menu-item label="Link" href="#menu-link" />
        <b-menu-item label="Off link" href="#off" disabled />
        <b-menu-item label="Route" :tag="RouterLink" to="#menu-route" />
        <b-menu-item label="Native" tag="button" @click="clicks.push('Native')" />
        <b-menu-item label="Native off" tag="button" disabled />
    </b-menu-list></b-menu>`
    const data = () => ({ clicks: [] as string[], RouterLink, open: false })
    const stops = ['Info', 'Closed', 'Open', 'Users', 'Link', 'Route', 'Native']

    it('can be reached with Tab, without disabled and hidden items', async () => {
        mount(menu, data())
        expect(await tabStops()).toEqual(stops)
    })

    it('shows where the focus is', async () => {
        mount(menu, data())
        await userEvent.tab()
        const { outlineStyle, outlineWidth } = getComputedStyle(document.activeElement!)
        expect([outlineStyle, outlineWidth]).toEqual(['solid', '2px'])
    })

    it.each(['Enter', 'Space'])('clicks once with %s and does not scroll', async (key) => {
        const { clicks } = mount(menu, data())
        makePageScroll()
        for (const name of ['Info', 'Users', 'Native']) {
            focus(name)
            await press(key)
        }
        expect(clicks).toEqual(['Info', 'Users', 'Native'])
        await expectNoScroll()
    })

    it.each(['Enter', 'Space'])('opens and closes a submenu with %s', async (key) => {
        mount(menu, data())
        focus('Closed')
        const state = () => document.activeElement!.getAttribute('aria-expanded')
        expect(state()).toBe('false')
        await press(key)
        await expect.element(button('Hidden')).toBeVisible()
        expect(state()).toBe('true')
        await press(key)
        await expect.poll(() => button('Hidden').query()).toBeNull()
        expect(state()).toBe('false')
    })

    it.each([
        ['Link', '#menu-link'],
        ['Route', '#menu-route'],
    ])('follows the item "%s" with Enter', async (name, hash) => {
        onTestFinished(() => history.replaceState(null, '', ' '))
        mount(menu, data())
        const link = page.getByRole('link', { name, exact: true }).element() as HTMLElement
        link.focus()
        await press('Enter')
        await expect.poll(() => location.hash).toBe(hash)
    })

    it.each([
        ['sidebar', `<b-sidebar v-model="open" type="is-light" overlay>${menu}</b-sidebar>`],
        [
            'modal, which keeps the focus,',
            `<b-modal v-model="open" :can-cancel="['escape']"><div class="box">${menu}</div></b-modal>`,
        ],
    ])('works in a %s', async (name, template) => {
        const state = mount(template, { ...data(), open: true })
        await expect.element(button('Info')).toBeVisible()
        await expect.poll(() => document.querySelector('[class*="-enter-active"]')).toBeNull()
        focus('Info')
        await press('Space')
        await press('Enter')
        expect(state.clicks).toEqual(['Info', 'Info'])
        expect(state.open).toBe(true)
        if (name === 'sidebar') return
        // the disabled button after the last item doesn't count
        focus('Native')
        await userEvent.tab()
        expect(focusedText()).toBe('Info')
        await userEvent.tab({ shift: true })
        expect(focusedText()).toBe('Native')
    })

    it.each(['Enter', 'Space'])('works in a dropdown with %s', async (key) => {
        const state = mount(
            `<b-dropdown :mobile-modal="false" trap-focus>
                <template #trigger><button>More</button></template>
                <b-dropdown-item custom :focusable="false" aria-role="listitem">${menu}</b-dropdown-item>
            </b-dropdown>`,
            data(),
        )
        focus('More')
        await press('Enter')
        await expect.element(button('Info')).toBeVisible()
        focus('Info')
        await press(key)
        expect(state.clicks).toEqual(['Info'])
        focus('Native')
        await userEvent.tab()
        expect(focusedText()).toBe('Info')
    })

    it('has no accessibility problems', async () => {
        mount(
            `<main>${menu}<b-menu><b-menu-list aria-role="menu">
                <b-menu-item label="A" aria-role="menuitem" />
                <b-menu-item label="B" aria-role="menuitem" disabled />
            </b-menu-list></b-menu></main>`,
            data(),
        )
        expect(await findViolations()).toEqual([])
    })
})

describe('Navbar', () => {
    const navbar = `<b-navbar v-model="open">
        <template #start>
            <b-navbar-item @click="clicks.push('Action')">Action</b-navbar-item>
            <b-navbar-item>Text</b-navbar-item>
            <b-navbar-item href="#navbar-link">Link</b-navbar-item>
            <b-navbar-dropdown label="More" @active-change="changes.push($event)">
                <b-navbar-item @click="clicks.push('Log out')">Log out</b-navbar-item>
            </b-navbar-dropdown>
        </template>
    </b-navbar>`
    const data = () => ({
        open: false,
        clicks: [] as string[],
        changes: [] as boolean[],
        RouterLink,
    })

    it('can be reached with Tab, without items that do nothing', async () => {
        mount(navbar, data())
        expect(await tabStops()).toEqual(['Action', 'Link', 'More'])
    })

    it.each(['Enter', 'Space'])('clicks an item once with %s and does not scroll', async (key) => {
        const { clicks } = mount(navbar, data())
        makePageScroll()
        focus('Action')
        await press(key)
        expect(clicks).toEqual(['Action'])
        await expectNoScroll()
    })

    it.each(['Enter', 'Space'])('uses a dropdown with %s', async (key) => {
        const { clicks, changes } = mount(navbar, data())
        makePageScroll()
        focus('More')
        const more = document.activeElement!
        expect(more.getAttribute('aria-expanded')).toBe('false')
        await press(key)
        expect(changes).toEqual([true])
        expect(more.getAttribute('aria-expanded')).toBe('true')
        await userEvent.tab()
        expect(focusedText()).toBe('Log out')
        await press(key)
        expect(clicks).toEqual(['Log out'])
        expect(changes).toEqual([true, false])
        expect(more.getAttribute('aria-expanded')).toBe('false')
        await expectNoScroll()
    })

    // the browser clicks on a button and, with Enter, on a link
    it.each([
        ['a button', 'tag="button"'],
        ['a link', 'href="#x"'],
        ['a router link', ':tag="RouterLink" to="#x"'],
        ['a div', 'tag="div"'],
    ])('toggles a dropdown once if it is %s', async (_name, attributes) => {
        const { changes } = mount(
            `<b-navbar><template #start>
                <b-navbar-dropdown label="More" ${attributes} @active-change="changes.push($event)" />
            </template></b-navbar>`,
            data(),
        )
        makePageScroll()
        const more = document.querySelector<HTMLElement>(part('navbar.dropdown-link'))!
        more.focus()
        await press('Enter')
        expect(changes).toEqual([true])
        await press('Space')
        expect(changes).toEqual([true, false])
        await expectNoScroll()
    })

    it.each(['Enter', 'Space'])('toggles the burger with %s and does not scroll', async (key) => {
        await page.viewport(400, 800)
        onTestFinished(() => page.viewport(1200, 800))
        const state = mount(navbar, data())
        makePageScroll()
        focus('menu')
        await press(key)
        expect(state.open).toBe(true)
        expect(document.activeElement!.getAttribute('aria-expanded')).toBe('true')
        await press(key)
        expect(state.open).toBe(false)
        await expectNoScroll()
    })

    it('has no accessibility problems', async () => {
        mount(`<main>${navbar.replace('label="More"', 'label="More" active')}</main>`, data())
        expect(await findViolations()).toEqual([])
    })
})

describe('with key listeners of the app', () => {
    const data = () => ({ clicks: [] as string[], keys: [] as string[] })
    const template = `<main><b-menu><b-menu-list>
            <b-menu-item label="Esc" @click="clicks.push('Esc')" @keydown.esc="keys.push('Esc')">
                <b-menu-item label="Inside" />
            </b-menu-item>
            <b-menu-item label="Own" role="button" tabindex="0" @click="clicks.push('Own')"
                @keyup.enter="clicks.push('Own')" />
        </b-menu-list></b-menu>
        <b-navbar><template #start>
            <b-navbar-item @click="clicks.push('Item')" @keydown.esc="keys.push('Item')">Item</b-navbar-item>
            <b-navbar-dropdown label="More" @keydown.esc="keys.push('More')" />
        </template></b-navbar></main>`

    it('makes no button that does not work', async () => {
        const { clicks } = mount(template, data())
        expect(await tabStops()).toEqual(['Own', 'More'])
        expect(page.getByRole('button', { name: 'Esc' }).query()).toBeNull()
        expect(page.getByRole('button', { name: 'More' }).query()).toBeNull()
        focus('Own')
        await press('Enter')
        expect(clicks).toEqual(['Own'])
        expect(await findViolations()).toEqual([])
    })
})
