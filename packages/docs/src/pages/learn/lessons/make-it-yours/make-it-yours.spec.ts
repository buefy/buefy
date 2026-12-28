import { expect, vi } from 'vitest'
import type { DOMWrapper, VueWrapper } from '@vue/test-utils'

import { control, testTrack } from '../testTrack'
import type { Check } from '../testTrack'
import { steps } from './steps'

const TITLES = [
    'The First Web Page Tour',
    'Dial-up Handshake Remix',
    'Floppy Disk Retrospective',
    'The Web Browser Wars Recap',
    'Hello, Script World',
]

type Part = VueWrapper | DOMWrapper<Element>

const settle = () => vi.advanceTimersByTimeAsync(500)

/** Returns a file as the reader has it. `edit` stops at a file without a change, and opens nothing. */
function read(edit: Parameters<Check>[1], path: string) {
    let text = ''
    expect(() => edit((code) => (text = code), path)).toThrow()
    return text
}

/** The stylesheet of the reader. jsdom doesn't load it, so it is empty if the app doesn't. */
const readTheme = (edit: Parameters<Check>[1]) =>
    read(edit, 'App.vue').includes("import './theme.css'") ? read(edit, 'theme.css') : ''

/** The values of a block of the stylesheet by the names of the variables, as numbers. */
function variables(css: string, selector: string) {
    const [, block = ''] = css.split(`${selector} {`)
    return Object.fromEntries(
        [...block.split('}')[0].matchAll(/--bulma-([\w-]+): (\d+)/g)].map(([, name, value]) => [
            name,
            +value,
        ]),
    )
}

function luminance(h: number, s: number, l: number) {
    const channel = (n: number) => {
        const k = (n + h / 30) % 12
        const amount = (s / 100) * Math.min(l / 100, 1 - l / 100)
        const value = l / 100 - amount * Math.max(-1, Math.min(k - 3, 9 - k, 1))
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * channel(0) + 0.7152 * channel(8) + 0.0722 * channel(4)
}

/** The contrast of the text on a color. */
function contrast(css: string, selector: string, name: 'primary' | 'link') {
    const values = { ...variables(css, ':root'), ...variables(css, selector) }
    const [h, s] = [values[`${name}-h`], values[`${name}-s`]]
    const [a, b] = [values[`${name}-l`], values[`${name}-invert-l`]]
        .map((l) => luminance(h, s, l))
        .sort((a, b) => b - a)
    return (a + 0.05) / (b + 0.05)
}

function button(page: Part, text: string) {
    const found = page.findAll('button').find((button) => button.text() === text)
    if (!found) throw new Error(`No button has the text "${text}"`)
    return found
}

const titles = (page: Part) => page.findAll('td[data-label="Title"]').map((cell) => cell.text())
const status = (page: Part) => page.get('[role="status"]').text()
/** The hue of the violet that the text shows. */
const VIOLET = 262

const switcher = (page: Part) => page.find('.navbar-end [role="radiogroup"]')

async function choose(page: Part, theme: string) {
    await switcher(page).get(`input[aria-label="${theme}"]`).setValue(true)
    await settle()
}

const bins = (page: Part) => page.findAll('td [aria-label^="Delete "]')
const tooltip = (page: Part) => page.findAll<HTMLElement>('td .tooltip-content')[0]

testTrack('make-it-yours', steps, {
    '01-brand-color': {
        '“Sign in”, “Add” and the open tab “List” are violet. The text on the buttons is white.':
            async (page, edit) => {
                expect(button(page, 'Sign in').classes()).toContain('is-primary')
                expect(button(page, 'Add').classes()).toContain('is-primary')
                expect(page.get('[role="tab"][aria-selected="true"]').text()).toBe('List')
                const css = readTheme(edit)
                expect(variables(css, ':root')).toMatchObject({
                    'primary-h': VIOLET,
                    'link-h': VIOLET,
                })
                expect(contrast(css, ':root', 'primary')).toBeGreaterThan(7)
                expect(contrast(css, ':root', 'link')).toBeGreaterThan(7)
            },
        'Open “Settings”. The tick is on violet too. Press Tab until the checkbox has the focus. Space removes the tick and brings it back.':
            async (page, edit) => {
                await page.findAll('[role="tab"]')[1].trigger('click')
                const news = page.get<HTMLInputElement>('input[type="checkbox"]')
                expect(news.element.checked).toBe(true)
                await news.setValue(false)
                expect(news.element.checked).toBe(false)
                await news.setValue(true)
                expect(news.element.checked).toBe(true)
                expect(variables(readTheme(edit), ':root')['primary-h']).toBe(VIOLET)
            },
        'In theme.css, set --bulma-primary-l to 85%. You can hardly read the buttons now. Then set it back to 50%.':
            async (_page, edit) => {
                const css = readTheme(edit)
                const pale = css.replace('--bulma-primary-l: 50%', '--bulma-primary-l: 85%')
                expect(pale).not.toBe(css)
                expect(contrast(pale, ':root', 'primary')).toBeLessThan(2)
            },
    },

    '02-dark-mode': {
        'Open the navbar if it is folded, and click the moon icon. The result turns dark, and the page around it stays as it is.':
            async (page) => {
                await choose(page, 'Dark theme')
                expect(document.documentElement.dataset.theme).toBe('dark')
                await choose(page, 'Match system theme')
            },
        '“Sign in” is light violet now, with dark text.': async (page, edit) => {
            expect(switcher(page).exists()).toBe(true)
            const css = readTheme(edit)
            const dark = variables(css, "[data-theme='dark']")
            expect(dark['primary-l']).toBeGreaterThan(variables(css, ':root')['primary-l'])
            expect(contrast(css, "[data-theme='dark']", 'primary')).toBeGreaterThan(7)
            expect(contrast(css, "[data-theme='dark']", 'link')).toBeGreaterThan(7)
            expect(variables(css, ":root:not([data-theme='light'])")).toEqual(dark)
        },
        'Press Tab until the switcher has the focus. The arrow keys change the theme.': async (
            page,
        ) => {
            // Radio inputs with one name: the browser moves between them with the arrow keys
            const radios = switcher(page).findAll<HTMLInputElement>('input[type="radio"]')
            expect(radios.map((radio) => radio.attributes('aria-label'))).toEqual([
                'Light theme',
                'Dark theme',
                'Match system theme',
            ])
            expect(new Set(radios.map(({ element }) => element.name)).size).toBe(1)
        },
        'Click the screen icon, “Match system theme”. The result looks like your device: dark if that is dark, light if not.':
            async (page) => {
                await choose(page, 'Light theme')
                expect(document.documentElement.dataset.theme).toBe('light')
                await choose(page, 'Match system theme')
                expect(document.documentElement.dataset.theme).toBeUndefined()
            },
    },

    '03-sizes-and-shapes': {
        'The bar is lower than before, and its four controls have the same height. Only the search has round ends.':
            async (page) => {
                const search = control(page, 'Search')
                const since = page.get('.select')
                for (const part of [search, since, button(page, 'Add'), button(page, 'Clear')]) {
                    expect(part.classes()).toContain('is-small')
                }
                expect(search.classes()).toContain('is-rounded')
            },
        '“Add” is filled and “Clear” has only a line around it. You could tell them apart without any color.':
            async (page) => {
                expect(button(page, 'Add').classes()).not.toContain('is-outlined')
                expect(button(page, 'Clear').classes()).toContain('is-outlined')
            },
        'Type web in the search: two throwbacks are left. Press Tab until “Clear” has the focus, then Enter. All five are back.':
            async (page) => {
                await control(page, 'Search').setValue('web')
                await settle()
                expect(titles(page)).toEqual([TITLES[0], TITLES[3]])
                expect(status(page)).toBe('Throwbacks: 2')
                button(page, 'Clear').element.click()
                await settle()
                expect(titles(page)).toEqual(TITLES)
            },
    },

    '04-icons': {
        'The search shows a magnifier, and “Add” a plus. Each row ends with a bin.': async (
            page,
        ) => {
            expect(page.find('.control .mdi-magnify').exists()).toBe(true)
            expect(button(page, 'Add').find('.mdi-plus').exists()).toBe(true)
            expect(page.findAll('td:last-child .mdi-delete')).toHaveLength(5)
        },
        'Point at a bin. “Delete” and the title of its row appear beside it.': async (page) => {
            expect(tooltip(page).element.style.display).toBe('none')
            await page.get('td .tooltip-trigger').trigger('mouseenter')
            await settle()
            expect(tooltip(page).element.style.display).toBe('')
            expect(tooltip(page).text()).toBe(`Delete ${TITLES[0]}`)
        },
        'Press Tab until a bin has the focus. The same text appears, without the mouse.': async (
            page,
        ) => {
            expect(bins(page).map((bin) => bin.attributes('aria-label'))).toEqual(
                TITLES.map((title) => `Delete ${title}`),
            )
            ;(bins(page)[0].element as HTMLElement).focus()
            await settle()
            expect(tooltip(page).element.style.display).toBe('')
        },
        'Press Enter. The row is gone, and there are only four throwbacks.': async (page) => {
            ;(bins(page)[1].element as HTMLElement).click()
            await settle()
            expect(titles(page)).toEqual(TITLES.filter((_, index) => index !== 1))
            expect(status(page)).toBe('Throwbacks: 4')
        },
    },
})
