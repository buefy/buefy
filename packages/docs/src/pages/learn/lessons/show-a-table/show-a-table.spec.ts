import { readFileSync } from 'node:fs'
import { beforeEach, expect, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import type { DOMWrapper, VueWrapper } from '@vue/test-utils'
import { BTable } from 'buefy'

import { control, testTrack } from '../testTrack'
import { steps } from './steps'

const API_URL = 'https://buefy.org/api/v1/throwbacks.json'
const api = readFileSync('public/api/v1/throwbacks.json', 'utf-8')

/** How long the server takes, so that a test can look at the table before the answer. */
const DELAY = 300

beforeEach(() => {
    vi.stubGlobal('fetch', async (url: string) => {
        await new Promise((resolve) => setTimeout(resolve, DELAY))
        return url === API_URL ? new Response(api) : new Response('{}', { status: 404 })
    })
    return () => {
        vi.unstubAllGlobals()
        vi.unstubAllEnvs()
    }
})

async function answer() {
    await vi.advanceTimersByTimeAsync(DELAY)
    await flushPromises()
}

const rows = (page: VueWrapper) => page.findAll('tbody > tr:not(.detail, .is-empty)')
const cells = (row: DOMWrapper<Element>) => row.findAll('td').map((cell) => cell.text())
const firstRow = (page: VueWrapper) => cells(rows(page)[0])

function byText(page: VueWrapper, selector: string, text: string) {
    const found = page.findAll(selector).find((element) => element.text() === text)
    if (!found) throw new Error(`No ${selector} has the text "${text}"`)
    return found
}

const header = (page: VueWrapper, label: string) => byText(page, 'th', label)

/** The button of a page, found by the name that a screen reader says. */
const pageButton = (page: VueWrapper, number: number) =>
    page.get<HTMLElement>(`.pagination-list [aria-label="Page ${number}."]`)

const lastPageButton = (page: VueWrapper) => page.findAll('.pagination-link').at(-1)!.text()

const error = (page: VueWrapper) => page.find('.notification.is-danger [role="alert"]')

const tryAgain = (page: VueWrapper) =>
    byText(page, 'button', 'Try again') as DOMWrapper<HTMLButtonElement>

const breakAddress = (code: string) => code.replace('throwbacks.json', 'wrong.json')

testTrack('show-a-table', steps, {
    '01-columns': {
        'The table has three headers and five rows.': async (page) => {
            expect(page.findAll('.b-table th').map((th) => th.text())).toEqual([
                'Title',
                'Year',
                'Rating',
            ])
            expect(rows(page)).toHaveLength(5)
            expect(firstRow(page)).toEqual(['The First Web Page Tour', '1991', '9.6'])
            // On a phone, cards would replace the headers
            expect(page.find('.has-mobile-cards').exists()).toBe(false)
        },
        'The years and the ratings stand at the right of their columns.': async (page) => {
            for (const row of rows(page)) {
                const [title, year, rating] = row.findAll('td').map((cell) => cell.classes())
                expect(title).not.toContain('has-text-right')
                expect(year).toContain('has-text-right')
                expect(rating).toContain('has-text-right')
            }
        },
    },

    '02-load-data': {
        'For a moment you see a spinner, then the table has 60 rows.': async (page) => {
            await flushPromises()
            expect(page.find('.loading-overlay').exists()).toBe(true)
            expect(page.get('.is-empty').text()).toBe('Loading…')

            await answer()
            expect(page.find('.loading-overlay').exists()).toBe(false)
            expect(rows(page)).toHaveLength(60)
        },
        'In the code, change throwbacks.json to wrong.json. The error appears in place of the table.':
            async (_page, edit) => {
                const page = edit(breakAddress)
                expect(error(page).exists()).toBe(false)
                await answer()
                expect(error(page).text()).toBe('The throwbacks could not be loaded.')
                expect(page.find('table').exists()).toBe(false)
            },
        'Press Tab until “Try again” has the focus, then Enter. You see “Trying again…”, then the error returns.':
            async (_page, edit) => {
                const page = edit(breakAddress)
                await answer()
                const button = tryAgain(page)
                button.element.focus()
                await button.trigger('click')
                expect(button.classes()).toContain('is-loading')
                // A screen reader says the second failure only if the text was another one before
                expect(error(page).text()).toBe('Trying again…')
                await answer()
                expect(button.classes()).not.toContain('is-loading')
                expect(document.activeElement).toBe(button.element)
                expect(error(page).text()).toBe('The throwbacks could not be loaded.')
            },
        'Change wrong.json back. The 60 rows return.': async (page) => {
            await answer()
            expect(rows(page)).toHaveLength(60)
            expect(error(page).exists()).toBe(false)
            // Only a retry moves the focus. A page that just opened must not
            expect(document.activeElement).toBe(document.body)
        },
        'Change body.results to []. The table says “There are no throwbacks.” Then change it back.':
            async (_page, edit) => {
                const page = edit((code) => code.replace('body.results', '[]'))
                await answer()
                expect(rows(page)).toHaveLength(0)
                expect(page.get('.is-empty').text()).toBe('There are no throwbacks.')
                expect(error(page).exists()).toBe(false)
            },
        'Change !response.ok to !hasFailed.value, so that only the first try fails. Press Enter on “Try again”. The rows appear, and a line around the title shows the focus. Then change the code back.':
            async (_page, edit) => {
                const page = edit((code) => code.replace('!response.ok', '!hasFailed.value'))
                await answer()
                tryAgain(page).element.focus()
                await tryAgain(page).trigger('click')
                await vi.advanceTimersByTimeAsync(DELAY / 2)
                // Enter works on a loading button. A second request would fail and hide the rows
                await tryAgain(page).trigger('click')
                await answer()
                await answer()
                expect(rows(page)).toHaveLength(60)
                expect(document.activeElement).toBe(page.get('h1').element)
            },
    },

    '03-sort': {
        'The first row is “The Web Browser Wars Recap”, with a rating of 10.': async (page) => {
            await answer()
            expect(firstRow(page)).toEqual(['The Web Browser Wars Recap', '1997', '10'])
            expect(header(page, 'Rating').attributes('aria-sort')).toBe('descending')
        },
        'Click “Year”. The oldest record, from 1987, comes first.': async (page) => {
            await answer()
            await header(page, 'Year').trigger('click')
            expect(firstRow(page)[1]).toBe('1987')
            expect(header(page, 'Year').attributes('aria-sort')).toBe('ascending')
        },
        'Click “Year” again. The newest record, from 2024, comes first.': async (page) => {
            await answer()
            await header(page, 'Year').trigger('click')
            await header(page, 'Year').trigger('click')
            expect(firstRow(page)[1]).toBe('2024')
        },
        'Press Tab until “Rating” has the focus, then Enter. The table sorts by rating, with the lowest first. Press Enter again for the highest.':
            async (page) => {
                await answer()
                await header(page, 'Year').trigger('click')
                expect(header(page, 'Rating').attributes('tabindex')).toBe('0')
                await header(page, 'Rating').trigger('keydown', { key: 'Enter' })

                const ratings = rows(page).map((row) => Number(cells(row)[2]))
                expect(ratings).toEqual([...ratings].sort((a, b) => a - b))
                expect(header(page, 'Rating').attributes('aria-sort')).toBe('ascending')

                await header(page, 'Rating').trigger('keydown', { key: 'Enter' })
                expect(firstRow(page)[2]).toBe('10')
                expect(header(page, 'Rating').attributes('aria-sort')).toBe('descending')
            },
    },

    '04-pages': {
        'The table has ten rows, and the last page button is 6.': async (page) => {
            await answer()
            expect(rows(page)).toHaveLength(10)
            expect(lastPageButton(page)).toBe('6')
        },
        'Press Tab until the button 2 has the focus, then Enter. The first row now has a rating of 9.':
            async (page) => {
                await answer()
                expect(page.get('nav').attributes('aria-label')).toBe('Pages of the table')
                expect(page.get('.pagination-next').attributes('aria-label')).toBe('Next page')
                // A link with an address, which Tab reaches and Enter clicks
                expect(pageButton(page, 2).attributes('href')).toBe('#')
                await pageButton(page, 2).trigger('click')
                expect(firstRow(page)[2]).toBe('9')
                expect(pageButton(page, 2).attributes('aria-current')).toBe('true')
            },
        'Choose 20 rows on a page. The last page button is 3.': async (page) => {
            await answer()
            const select = control(page, 'Rows on a page')
            expect(select.findAll('option').map((option) => option.text())).toEqual([
                '10',
                '20',
                '50',
            ])
            await byText(page, 'option', '20').setValue()
            expect(rows(page)).toHaveLength(20)
            expect(lastPageButton(page)).toBe('3')
        },
    },

    '05-cells': {
        'On the first page, ratings of 9 and more are green.': async (page) => {
            await answer()
            const tags = page.findAll('td .tag')
            expect(tags).toHaveLength(10)
            for (const tag of tags) {
                expect(tag.classes('is-success')).toBe(Number(tag.text()) >= 9)
            }
            expect(tags[0].classes()).toContain('is-success')
        },
        'Go to the last page. The ratings there are yellow.': async (page) => {
            await answer()
            await pageButton(page, 6).trigger('click')
            const tags = page.findAll('td .tag')
            expect(tags).toHaveLength(10)
            expect(tags.every((tag) => tag.classes('is-warning'))).toBe(true)
        },
        "The dates name the month, such as “1 October 1997”, in your browser's language.": async (
            _page,
            edit,
        ) => {
            // Midnight in UTC is still the day before in America
            vi.stubEnv('TZ', 'America/New_York')
            expect(new Date('1997-10-01').getDate()).toBe(30)

            // The languages stand for the one of the browser, which `undefined` asks for
            const dates = { 'en-GB': '1 October 1997', de: '1. Oktober 1997' }
            for (const [language, date] of Object.entries(dates)) {
                const page = edit((code) =>
                    code.replace('DateTimeFormat(undefined', `DateTimeFormat('${language}'`),
                )
                await answer()
                expect(firstRow(page)[1]).toBe(date)
            }
        },
        'Click “Released”. The oldest date comes first.': async (page) => {
            await answer()
            await header(page, 'Released').trigger('click')
            expect(firstRow(page)[0]).toBe('Floppy Disk Retrospective')
        },
    },

    '06-row-details': {
        'Click the plus in the first row. The summary and the maintainer appear below it, and the plus turns into a minus.':
            async (page) => {
                await answer()
                expect(page.find('.detail').exists()).toBe(false)
                expect(page.getComponent(BTable).props('detailKey')).toBe('id')
                const button = page.get('tbody button')
                expect(button.find('.mdi-plus').exists()).toBe(true)
                expect(button.attributes('aria-expanded')).toBe('false')

                await button.trigger('click')
                expect(rows(page)[0].element.nextElementSibling).toBe(page.get('.detail').element)
                expect(page.get('.detail').text()).toContain('Tabs did not exist yet')
                expect(page.get('.detail').text()).toContain('Maintained by @modem.mo')
                expect(button.find('.mdi-minus').exists()).toBe(true)
                expect(button.attributes('aria-expanded')).toBe('true')
            },
        'Click the minus. The row closes.': async (page) => {
            await answer()
            const button = page.get('tbody button')
            await button.trigger('click')
            await button.trigger('click')
            await vi.advanceTimersByTimeAsync(100) // the row leaves with a transition
            expect(page.find('.detail').exists()).toBe(false)
        },
        'Press Tab until a plus has the focus, then Enter. That row opens.': async (page) => {
            await answer()
            // A native button, which Enter clicks. Its name says which row it opens.
            const button = page.get('button[aria-label="More about The Spacer GIF Farewell"]')
            await button.trigger('click')
            expect(page.findAll('.detail')).toHaveLength(1)
            expect(rows(page)[2].element.nextElementSibling!.className).toContain('detail')
        },
    },
})
