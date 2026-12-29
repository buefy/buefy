import { describe, expect, it } from 'vitest'

import { markMatches } from './results'
import { searchPages } from './searchPages'

const ascii = Array.from({ length: 95 }, (_, index) => String.fromCharCode(32 + index))
const textOf = (term: string) =>
    markMatches('Date (and time)', term)
        .map(({ text, isMatch }) => (isMatch ? `[${text}]` : text))
        .join('')
const titlesOf = (term: string) =>
    searchPages(term).flatMap(({ results }) => results.map(({ title }) => title))

describe('any text as a term', () => {
    it.each([...ascii, 'c++', '(', '[', '\\', '.*', 'a|', '(?<', '[z-a]', 'x{2,1}', 'table '])(
        'takes %j as plain text',
        (term) => {
            const groups = searchPages(term)
            for (const { title } of groups.flatMap(({ results }) => results)) {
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
        ['playground', 'Learn'],
        ['your first component', 'Learn'],
        ['sortablejs', 'Extensions: Drag & drop'],
        ['theme switching', 'Customization'],
    ])('finds %s below %s', (term, name) => {
        expect(searchPages(term)[0]?.name).toBe(name)
    })

    it('leaves out what is no page to look for', () => {
        expect(titlesOf('certificate of completion')).toEqual([])
        expect(titlesOf('page not found')).toEqual([])
    })
})
