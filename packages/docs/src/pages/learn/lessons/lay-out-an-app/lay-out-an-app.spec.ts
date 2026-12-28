import { expect, vi } from 'vitest'
import { DOMWrapper } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'

import { testTrack } from '../testTrack'
import { steps } from './steps'

type Part = VueWrapper | DOMWrapper<Element>

/** Waits until a menu, a drawer or a tab has opened or closed. */
const settle = () => vi.advanceTimersByTimeAsync(500)

const body = () => new DOMWrapper(document.body)

function find(page: Part, selector: string, text: string) {
    const found = page.findAll<HTMLElement>(selector).find((element) => element.text() === text)
    if (!found) throw new Error(`No ${selector} has the text "${text}"`)
    return found
}

/** What Enter does with a focused link or button in a browser, and what jsdom has no keys for. */
async function press(page: Part, selector: string, text: string) {
    const { element } = find(page, selector, text)
    element.focus()
    expect(document.activeElement).toBe(element)
    element.click()
    await settle()
}

async function pressEscape() {
    await new DOMWrapper(document.activeElement!).trigger('keyup', { key: 'Escape' })
    await settle()
}

const burger = (page: Part) => page.get('.navbar-burger')
const isNavbarOpen = (page: Part) => page.get('.navbar-menu').classes().includes('is-active')
const texts = (page: Part, selector: string) => page.findAll(selector).map((e) => e.text())

const isUserMenuOpen = (page: Part) => page.get('.dropdown').classes().includes('is-active')

async function openUserMenu(page: Part) {
    await burger(page).trigger('click')
    await press(page, 'button', 'Selma')
    expect(isUserMenuOpen(page)).toBe(true)
}

const drawer = () => body().find<HTMLElement>('.sidebar-content')
const isDrawerOpen = () => drawer().element.style.display !== 'none'

async function openDrawer(page: Part) {
    expect(isDrawerOpen()).toBe(false)
    await press(page, 'main button', 'Pages')
    expect(isDrawerOpen()).toBe(true)
}

/** The tab whose content can be seen. */
const shownTab = (page: Part) =>
    page
        .findAll<HTMLElement>('.tab-item')
        .filter(({ element }) => element.style.display !== 'none')
        .map((tab) => (tab.find('table').exists() ? 'List' : tab.text()))

const facts = [
    ['Throwbacks', '5'],
    ['Best rating', '10'],
    ['Oldest', '1987'],
]

testTrack('lay-out-an-app', steps, {
    '01-navbar': {
        'Click the menu button at the end of the bar. The links and “Add a throwback” open below it.':
            async (page) => {
                expect(isNavbarOpen(page)).toBe(false)
                await burger(page).trigger('click')
                expect(isNavbarOpen(page)).toBe(true)
                expect(texts(page, '.navbar-menu a')).toEqual(['Home', 'News', 'About'])
                expect(texts(page, '.navbar-menu button')).toEqual(['Add a throwback'])
            },
        'Press Tab until the menu button has the focus, then Enter. The links close.': async (
            page,
        ) => {
            await burger(page).trigger('click')
            expect(burger(page).attributes('tabindex')).toBe('0')
            await burger(page).trigger('keyup', { key: 'Enter', keyCode: 13 })
            expect(isNavbarOpen(page)).toBe(false)
        },
        'On a computer, zoom out in the browser with Ctrl and −, on a Mac with Cmd and −. When the result is wide enough, the links are in a row and the menu button is gone. Ctrl and 0 brings you back.':
            async (page) => {
                expect(texts(page, '.navbar-brand > .navbar-item')).toEqual(['Throwbacks'])
                expect(texts(page, '.navbar-start > a')).toEqual(['Home', 'News', 'About'])
                expect(texts(page, '.navbar-end button')).toEqual(['Add a throwback'])
                expect(page.get('[aria-current="page"]').text()).toBe('Home')
            },
    },

    '02-user-menu': {
        'Open the navbar if it is folded, and click “Selma”. “Profile” and “Sign out” appear.':
            async (page) => {
                await openUserMenu(page)
                expect(texts(page, '[role="menuitem"]')).toEqual(['Profile', 'Sign out'])
                expect(find(page, 'button', 'Selma').attributes('aria-expanded')).toBe('true')
            },
        'Click “Sign out”. The menu closes, and a message says “You are signed out.”': async (
            page,
        ) => {
            await openUserMenu(page)
            await find(page, '[role="menuitem"]', 'Sign out').trigger('click')
            await settle()
            expect(isUserMenuOpen(page)).toBe(false)
            expect(body().get('.toast').text()).toBe('You are signed out.')
        },
        'Click next to the heading “All throwbacks”, and open the navbar again if it is folded. Press Tab until “Selma” has the focus, then Enter. The menu opens with the focus on “Profile”, and ↓ moves to “Sign out”.':
            async (page) => {
                // One stop for the button
                expect(page.get('.dropdown-trigger').attributes('tabindex')).toBe('-1')
                await burger(page).trigger('click')
                const button = find(page, 'button', 'Selma')
                ;(button.element as HTMLElement).focus()
                await button.trigger('keydown', { key: 'Enter' })
                // The browser clicks with Enter, and jsdom doesn't
                await button.trigger('click', { detail: 0 })
                await settle()
                for (const text of ['Profile', 'Sign out']) {
                    const item = find(page, '[role="menuitem"]', text)
                    expect(document.activeElement).toBe(item.element)
                    await item.trigger('keydown', { key: 'ArrowDown' })
                }
            },
        'Press Esc. The menu closes, the navbar stays as it is, and “Selma” has the focus again.':
            async (page) => {
                await openUserMenu(page)
                page.get<HTMLElement>('[role="menuitem"]').element.focus()
                await pressEscape()
                expect(isUserMenuOpen(page)).toBe(false)
                expect(isNavbarOpen(page)).toBe(true)
                expect(document.activeElement).toBe(find(page, 'button', 'Selma').element)

                // The menu is closed now, so the next one is for the navbar
                await pressEscape()
                expect(isNavbarOpen(page)).toBe(false)
            },
    },

    '03-side-menu': {
        'Click “Favorites” in the menu, or first “Pages” if you see that button. The heading changes, and “Favorites” is marked in the menu.':
            async (page) => {
                await press(page, '.column .menu a', 'Favorites')
                expect(page.get('h1').text()).toBe('Favorites')
                expect(find(page, '.column .menu a', 'Favorites').classes()).toContain('is-active')
                expect(texts(page, '.column .menu [aria-current="page"]')).toEqual(['Favorites'])
            },
        'Make the result narrow: zoom in with Ctrl and +, or make the window smaller. The menu goes away and the button “Pages” appears.':
            async (page) => {
                expect(page.get('.column:has(.menu)').classes()).toContain('is-hidden-mobile')
                expect(find(page, 'main button', 'Pages').classes()).toContain('is-hidden-tablet')
            },
        'Press Tab until “Pages” has the focus, then Enter. The drawer opens, and its first link has the focus.':
            async (page) => {
                await openDrawer(page)
                const { element } = find(drawer(), 'a', 'All throwbacks')
                expect(document.activeElement).toBe(element)
            },
        'Press Tab until “Close” has the focus, and once more. The first link has it again.':
            async (page) => {
                for (const part of ['nav', 'main']) {
                    expect(page.get(part).attributes()).not.toHaveProperty('inert')
                }
                await openDrawer(page)
                const first = find(drawer(), 'a', 'All throwbacks')
                const last = find(drawer(), 'button', 'Close')
                last.element.focus()
                await last.trigger('keydown', { key: 'Tab' })
                expect(document.activeElement).toBe(first.element)
                await first.trigger('keydown', { key: 'Tab', shiftKey: true })
                expect(document.activeElement).toBe(last.element)
                // What jsdom doesn't act on: nothing behind the drawer can get the focus
                for (const part of ['nav', 'main']) {
                    expect(page.get(part).attributes('inert')).toBe('true')
                }
            },
        'Press Esc. The drawer closes, and “Pages” has the focus again.': async (page) => {
            await openDrawer(page)
            await pressEscape()
            expect(isDrawerOpen()).toBe(false)
            expect(document.activeElement).toBe(find(page, 'main button', 'Pages').element)
        },
    },

    '04-tabs': {
        'Click “Settings”. The checkbox appears, and the last line says “Open tab: settings”.':
            async (page) => {
                expect(shownTab(page)).toEqual(['List'])
                await press(page, '[role="tab"]', 'Settings')
                expect(shownTab(page)).toEqual(['Send me new throwbacks'])
                expect(page.text()).toContain('Open tab: settings')
            },
        'Tick the checkbox, open “List”, and go back. It is still ticked.': async (page) => {
            const checkbox = page.get<HTMLInputElement>('input[type="checkbox"]')
            await press(page, '[role="tab"]', 'Settings')
            await checkbox.setValue(true)
            await press(page, '[role="tab"]', 'List')
            await press(page, '[role="tab"]', 'Settings')
            expect(checkbox.element.isConnected).toBe(true)
            expect(checkbox.element.checked).toBe(true)
        },
        'Press Tab until the open tab has the focus. The right and left arrow keys move to the other tab, and Enter opens it.':
            async (page) => {
                find(page, '[role="tab"]', 'List').element.focus()
                await page.get('.tabs').trigger('keydown', { key: 'ArrowRight' })
                const settings = find(page, '[role="tab"]', 'Settings')
                expect(document.activeElement).toBe(settings.element)
                expect(shownTab(page)).toEqual(['List'])
                await settings.trigger('keydown', { key: 'Enter' })
                await settle()
                expect(shownTab(page)).toEqual(['Send me new throwbacks'])
            },
        "Change ref('list') to ref('settings'). The page now starts with the settings. Then change it back.":
            async (_page, edit) => {
                const page = edit((code) => code.replace("ref('list')", "ref('settings')"))
                await settle()
                expect(shownTab(page)).toEqual(['Send me new throwbacks'])
            },
    },

    '05-fit-a-phone': {
        'The result is wide: “Throwbacks”, “Best rating” and “Oldest” are in a row above the tabs, with 5, 10 and 1987.':
            async (page) => {
                const boxes = page.findAll('.box').map((box) => texts(box, 'p'))
                expect(boxes).toEqual(facts)
                const [box, tabs] = page.findAll('.box, .b-tabs').slice(2)
                expect(box.classes()).toContain('box')
                expect(tabs.classes()).toContain('b-tabs')
            },
        'Make the result narrow: zoom in with Ctrl and +, or make the window smaller. The boxes are one below the other.':
            async (page) => {
                // Columns stack by themselves, unless they are also `is-mobile`
                const row = page.get('.columns:has(> .column > .box)')
                expect(row.classes()).toEqual(['columns'])
                expect(row.findAll('.column > .box')).toHaveLength(3)
            },
        'The result is still narrow: each row of the table is a card now, and none has a maintainer.':
            async (page) => {
                expect(page.get('.b-table .table-wrapper').classes()).toContain('has-mobile-cards')
                const maintainers = [
                    find(page, 'th', 'Maintainer'),
                    ...page.findAll('td[data-label="Maintainer"]'),
                ]
                expect(maintainers).toHaveLength(6)
                for (const cell of maintainers) {
                    expect(cell.classes()).toContain('is-hidden-mobile')
                }
            },
    },
})
