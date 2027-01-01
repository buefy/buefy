import { afterEach, beforeEach, expect, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import type { DOMWrapper, VueWrapper } from '@vue/test-utils'

import { control, testTrack } from '../testTrack'
import { steps } from './steps'

// Where a date without a time is still the day before
beforeEach(() => void vi.stubEnv('TZ', 'America/New_York'))
afterEach(() => void vi.unstubAllEnvs())

const rows = (page: VueWrapper) =>
    page
        .findAll('tbody > tr:not(.is-empty)')
        .map((row) => row.findAll('td').map((cell) => cell.text()))

const count = (page: VueWrapper) => page.get('[role="status"]').text()
const all = '60 of 60 throwbacks'

async function type(page: VueWrapper, label: string, text: string) {
    // A field knows its control only after the first update
    await flushPromises()
    const input = control(page, label)
    ;(input.element as HTMLElement).focus()
    await input.setValue(text)
    // As when Tab leaves the field, which is when a typed date is read
    await input.trigger('change')
    await flushPromises()
}

const valueOf = (page: VueWrapper, label: string) => control(page, label).element.value

/** The names in the open list. */
const suggestions = (page: VueWrapper) =>
    page.findAll<HTMLElement>('.autocomplete a.dropdown-item').map((item) => item.text())

const day = (year: number, month: number, date: number) =>
    new Date(year, month - 1, date).toLocaleDateString()

const tags = (page: VueWrapper) => page.findAll('.tags .tag').map((tag) => tag.text())

function cross(page: VueWrapper, filter: string) {
    return page.get<HTMLElement>(`[aria-label="Remove filter: ${filter}"]`)
}

async function press(target: Omit<DOMWrapper<HTMLElement>, 'exists'>, key?: string) {
    target.element.focus()
    await (key ? target.trigger('keydown', { key }) : target.trigger('click'))
    await flushPromises()
}

testTrack('search-and-filter', steps, {
    '01-search-box': {
        'Type “web” in the search box. Only titles with “web” are left, and the line above the table says “13 of 60 throwbacks”.':
            async (page) => {
                expect(count(page)).toBe(all)
                await type(page, 'Title', 'web')
                expect(count(page)).toBe('13 of 60 throwbacks')
                for (const [title] of rows(page)) expect(title).toMatch(/web/i)
            },
        'Type “xyz”. The table says that nothing matches.': async (page) => {
            await type(page, 'Title', 'xyz')
            expect(rows(page)).toHaveLength(0)
            expect(page.get('.is-empty').text()).toBe('No throwback matches your filters.')
            expect(count(page)).toBe('0 of 60 throwbacks')
        },
        'Empty the search box. All 60 are back.': async (page) => {
            await type(page, 'Title', ' WEB ')
            expect(count(page)).toBe('13 of 60 throwbacks')
            await type(page, 'Title', '')
            expect(count(page)).toBe(all)
        },
        'Go to the last page of the table with the keyboard, then search for “web”. The table is back on its first page.':
            async (page) => {
                await press(page.get<HTMLElement>('.pagination-list [aria-label="Page 6."]'))
                await type(page, 'Title', 'web')
                expect(rows(page)).toHaveLength(10)
                expect(page.get('.pagination-link.is-current').text()).toBe('1')
            },
    },

    '02-suggestions': {
        'Click into “Maintainer”. A list of names opens.': async (page) => {
            await flushPromises()
            await control(page, 'Maintainer').trigger('focus')
            expect(page.get('.autocomplete .dropdown-menu').isVisible()).toBe(true)
            expect(suggestions(page)).toHaveLength(15)
            expect(suggestions(page)).toEqual([...suggestions(page)].sort())
        },
        "Type “@re”. The list has only “@retro.ricky”, and the table already shows only that maintainer's four throwbacks.":
            async (page) => {
                await type(page, 'Maintainer', '@re')
                expect(suggestions(page)).toEqual(['@retro.ricky'])
                expect(rows(page).map(([, name]) => name)).toEqual(Array(4).fill('@retro.ricky'))
            },
        'Empty the field and type “@c”. Press ↓ until “@cursor.cal” is marked, then Enter. The name is in the field, and the table has four rows.':
            async (page) => {
                await type(page, 'Maintainer', '@c')
                expect(suggestions(page)).toEqual(['@cache.cy', '@cursor.cal'])
                const input = control(page, 'Maintainer')
                await input.trigger('keydown.down')
                await input.trigger('keydown.down')
                await input.trigger('keydown', { key: 'Enter' })
                await flushPromises()
                expect(valueOf(page, 'Maintainer')).toBe('@cursor.cal')
                expect(count(page)).toBe('4 of 60 throwbacks')
                expect(document.activeElement).toBe(input.element)
            },
        'Press Tab to get to the cross, then Enter. The field is empty and has the focus, and all 60 are back.':
            async (page) => {
                await type(page, 'Maintainer', '@c')
                const cross = page.get<HTMLElement>('.autocomplete .icon.is-right')
                expect(cross.attributes()).toMatchObject({ role: 'button', tabindex: '0' })
                await press(cross, 'Enter')
                await cross.trigger('keyup', { key: 'Enter' })
                await flushPromises()
                expect(valueOf(page, 'Maintainer')).toBe('')
                expect(document.activeElement).toBe(control(page, 'Maintainer').element)
                expect(count(page)).toBe(all)
            },
    },

    '03-date-range': {
        'Click into “From” and choose 1 January 1990. The count says “58 of 60 throwbacks”.':
            async (page) => {
                await flushPromises()
                await control(page, 'From').trigger('click')
                const days = page
                    .findAll('.datepicker')[0]
                    .findAll<HTMLElement>('a.datepicker-cell')
                const first = days.find((cell) => cell.text() === '1')!
                await press(first)
                expect(valueOf(page, 'From')).toBe(day(1990, 1, 1))
                expect(count(page)).toBe('58 of 60 throwbacks')
            },
        'In “Until”, type 31 December 1995 as the example shows, and press Tab. Six throwbacks are left, all from 1990 to 1995.':
            async (page) => {
                await flushPromises()
                expect(control(page, 'Until').attributes('placeholder')).toBe(
                    `Such as ${day(1990, 1, 31)}`,
                )
                await type(page, 'From', day(1990, 1, 1))
                await type(page, 'Until', day(1995, 12, 31))
                expect(count(page)).toBe('6 of 60 throwbacks')
                for (const [, , date] of rows(page)) expect(date).toMatch(/199[0-5]/)

                // Both days belong to the range, wherever the reader lives
                await type(page, 'From', day(1995, 12, 4))
                await type(page, 'Until', day(1995, 12, 4))
                expect(rows(page).map(([title]) => title)).toEqual(['Hello, Script World'])
            },
        'Delete the text of both fields and press Tab. All 60 are back.': async (page) => {
            await type(page, 'From', day(1990, 1, 1))
            await type(page, 'Until', day(1995, 12, 31))
            await type(page, 'From', '')
            await type(page, 'Until', '')
            expect(count(page)).toBe(all)
        },
    },

    '04-chosen-filters': {
        'Search for “web” and for the maintainer “@re”. Two tags appear, “Title: web” and “Maintainer: @re”.':
            async (page) => {
                await type(page, 'Title', '  ')
                expect(page.find('.tags').exists()).toBe(false)
                await type(page, 'Title', 'web')
                await type(page, 'Maintainer', '@re')
                expect(tags(page)).toEqual(['Title: web', 'Maintainer: @re'])
            },
        'Click the cross of “Title: web”. The search box is empty, and the other filter stays.':
            async (page) => {
                await type(page, 'Title', 'web')
                await type(page, 'Maintainer', '@re')
                await press(cross(page, 'Title'))
                expect(valueOf(page, 'Title')).toBe('')
                expect(tags(page)).toEqual(['Maintainer: @re'])
                expect(count(page)).toBe('4 of 60 throwbacks')
            },
        'Search for “web” again. Press Tab until the cross of a tag has the focus, then Enter. The other cross has the focus.':
            async (page) => {
                await type(page, 'Title', 'web')
                await type(page, 'Maintainer', '@re')
                expect(cross(page, 'Title').attributes('tabindex')).toBe('0')
                await press(cross(page, 'Title'), 'Enter')
                expect(document.activeElement).toBe(cross(page, 'Maintainer').element)
                await press(cross(page, 'Maintainer'), 'Enter')
                expect(document.activeElement).toBe(control(page, 'Title').element)
                expect(count(page)).toBe(all)
            },
        'Choose two filters and click “Clear all”. All fields are empty, all 60 throwbacks are back, and the cursor is in the search box.':
            async (page) => {
                await type(page, 'Title', 'web')
                await type(page, 'Maintainer', '@re')
                await press(page.get<HTMLElement>('.tags button'))
                expect(document.activeElement).toBe(control(page, 'Title').element)

                // Without a look at the focus: in jsdom, a day of the closed calendar can take it
                await type(page, 'Title', 'web')
                await type(page, 'From', day(1990, 1, 1))
                await type(page, 'Until', day(1995, 12, 31))
                expect(tags(page).slice(1)).toEqual([
                    `From: ${day(1990, 1, 1)}`,
                    `Until: ${day(1995, 12, 31)}`,
                ])
                await press(page.get<HTMLElement>('.tags button'))
                for (const label of ['Title', 'Maintainer', 'From', 'Until']) {
                    expect(valueOf(page, label)).toBe('')
                }
                expect(page.find('.tags').exists()).toBe(false)
                expect(count(page)).toBe(all)
            },
    },
})
