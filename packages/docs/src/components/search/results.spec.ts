import { describe, expect, it } from 'vitest'

import index from '@/search/buildIndex'
import { markMatches } from './results'
import { createSearch } from './searchPages'

const searchPages = createSearch(index)

const ascii = Array.from({ length: 95 }, (_, index) => String.fromCharCode(32 + index))
const textOf = (term: string) =>
    markMatches('Date (and time)', term)
        .map(({ text, isMatch }) => (isMatch ? `[${text}]` : text))
        .join('')
const titlesOf = (term: string) => searchPages(term).map(({ title }) => title)

describe('any text as a term', () => {
    it.each([...ascii, 'c++', '(', '[', '\\', '.*', 'a|', '(?<', '[z-a]', 'x{2,1}', 'table '])(
        'takes %j as plain text',
        (term) => {
            for (const { title } of searchPages(term)) {
                const parts = markMatches(title, term)
                expect(parts.map(({ text }) => text).join('')).toBe(title)
            }
        },
    )

    it('finds nothing for signs that no page has', () => {
        expect(searchPages('c++')).toEqual([])
        expect(searchPages('.*')).toEqual([])
        expect(searchPages('  ')).toEqual([])
    })
})

describe('markMatches', () => {
    it.each([
        ['', 'Date (and time)'],
        ['da', '[Da]te (and time)'],
        ['TIME date', '[Date] (and [time])'],
        ['(', 'Date [(]and time)'],
        ['at ate', 'D[ate] (and time)'],
        ['te', 'Da[te] (and time)'],
        ['e)', 'Date (and tim[e)]'],
    ])('marks %j', (term, expected) => {
        expect(textOf(term)).toBe(expected)
    })

    it('leaves a text alone whose lower case is longer', () => {
        expect(markMatches('İstanbul', 'ist')).toEqual([{ text: 'İstanbul', isMatch: false }])
    })
})

describe('searchPages', () => {
    it('puts the best title first', () => {
        expect(titlesOf('table')[0]).toBe('Table')
        expect(titlesOf('tab')[0]).toBe('Tabs')
    })

    it('ignores spaces around the words and finds the words in any order', () => {
        expect(titlesOf(' table ')).toEqual(titlesOf('table'))
        expect(titlesOf('date picker')).toContain('Datepicker')
        expect(titlesOf('picker date')).toContain('Datepicker')
    })

    it.each([
        ['playground', 'Page: Write Vue components'],
        ['your first component', 'Lesson: '],
        ['sortablejs', 'Extension: '],
        ['theme switching', 'Guide: '],
        ['table', 'Component: '],
        ['select a range of dates', 'Section of Datepicker'],
        ['per-page', 'Prop of Table'],
        ['page-change', 'Event of Table'],
        ['toggleDetails', 'Method of Table'],
        ['burger', 'Slot of Navbar'],
        ['custom-sort', 'Prop of Table Column'],
        ['defaultIconPack', 'Option of Constructor options'],
        ['$datepicker-radius', 'Variable of Datepicker'],
    ])('says what %s is', (term, text) => {
        expect(searchPages(term)[0].subtitle).toMatch(new RegExp(`^${text}`))
    })

    it('lists each place once, and not too many', () => {
        for (const term of ['table', 'update:modelValue', 'date', 'type']) {
            const places = searchPages(term).map(({ path, title }) => `${path} ${title}`)
            expect(new Set(places).size).toBe(places.length)
            expect(places.length).toBeLessThanOrEqual(30)
        }
    })

    it('finds titles without an index', () => {
        const search = createSearch()
        expect(search('table')[0]).toMatchObject({ title: 'Table', path: '/documentation/table' })
        expect(search('drawer')[0].title).toBe('Sidebar')
        expect(
            search('sticky-header')
                .map(({ path }) => path)
                .join(),
        ).not.toContain('#')
    })

    it('leaves out what is no page to look for', () => {
        const paths = ['certificate of completion', 'page not found', 'expo']
            .flatMap(searchPages)
            .map(({ path }) => path)
        expect(paths).not.toContain('/learn/certificate')
        expect(paths).not.toContain('/notfound')
        expect(paths).not.toContain('/expo')
    })
})
