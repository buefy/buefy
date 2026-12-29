import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'

import {
    buildCertificate,
    cleanName,
    describeCertificate,
    findColumns,
    groupByArea,
} from './certificate'
import type { Certificate } from './certificate'
import { isInRange } from './certificatePng'

const certificate: Certificate = {
    name: 'Ada Lovelace',
    lessonCount: 2,
    track: 'Build a sign-up form',
    content: { builds: 'a form', covers: ['fields and labels', 'toasts'] },
    date: '27 December 2026',
    version: '3.5',
}

describe('cleanName', () => {
    it.each([
        ['  Ada \n\t Lovelace ', 'Ada Lovelace'],
        ['A\u0000d\u200Ba\uFEFF', 'Ada'],
        // Would turn the text around it
        ['\u202EadA\u2066\u200F', 'adA'],
        ['Zoe\u0308', 'Zoë'],
        // Persian writes some words with a character that keeps two letters apart
        ['علی\u200Cرضا', 'علی\u200Cرضا'],
        ['A\uFFFEd\uFFFFa\u0001', 'Ada'],
        ['A\uD83Dd\uDE00a', 'Ada'],
        ['', ''],
    ])('makes %j to %j', (name, expected) => {
        expect(cleanName(name)).toBe(expected)
    })

    it('counts what people see as one character', () => {
        const family = '👨‍👩‍👧'
        expect(cleanName(family.repeat(70))).toBe(family.repeat(60))
        expect(cleanName('x'.repeat(70))).toHaveLength(60)
    })
})

const words = (...lengths: number[]) => lengths.map((length) => 'x'.repeat(length))
const track = (area: string | undefined, short = 'x'.repeat(24)) => ({ area, short })
const TWO = [track('forms', 'a sign-up form'), track('data', 'a table')]
const SIX = [track('foundations'), ...TWO, track('data'), track('data'), track('own')]
/** As full as it gets, and a side path. */
const ALL = [
    ...['foundations', 'forms', 'data', 'layout', 'own'].flatMap((area) => [
        track(area),
        track(area),
    ]),
    track(undefined),
]
const forAll = (tracks: typeof TWO): Partial<Certificate> => ({
    track: undefined,
    content: { areas: groupByArea(tracks) },
})

describe('describeCertificate', () => {
    it('says all that the picture says', () => {
        expect(describeCertificate(certificate)).toBe(
            'Buefy certificate of completion. Ada Lovelace worked through all 2 lessons of the track “Build a sign-up form”. Built: a form. The lessons covered: fields and labels, toasts. 27 December 2026, Buefy 3.5. A keepsake made in the reader’s own browser. Not an exam, not a qualification.',
        )
    })

    it('names each area for all of Learn', () => {
        const text = describeCertificate({ ...certificate, ...forAll(TWO), name: ' ' })
        expect(text).toContain(
            'completion. Worked through all 2 lessons in 2 tracks of Learn Buefy. Forms: a sign-up form. Data: a table. 27',
        )
    })
})

describe('groupByArea', () => {
    it('leaves out empty areas and side paths, and keeps the order', () => {
        expect(groupByArea([...TWO].reverse())).toEqual([
            { name: 'Forms', items: ['a sign-up form'] },
            { name: 'Data', items: ['a table'] },
        ])
        expect(groupByArea(ALL).flatMap(({ items }) => items)).toHaveLength(10)
    })
})

describe('findColumns', () => {
    const countsOf = (tracks: typeof TWO) =>
        findColumns(groupByArea(tracks)).map((column) => column.map(({ items }) => items.length))

    it('uses two columns when one gets too long, and keeps the order', () => {
        expect(countsOf(TWO)).toEqual([[1, 1]])
        expect(countsOf(SIX)).toEqual([
            [1, 1],
            [3, 1],
        ])
        expect(countsOf(ALL).flat()).toEqual([2, 2, 2, 2, 2])
        expect(countsOf(ALL)).toHaveLength(2)
    })
})

describe('isInRange', () => {
    it('finds the file with a character', () => {
        expect(isInRange('U+0-FF, U+131', 'Ada')).toBe(true)
        expect(isInRange('U+100-2BA, U+1E00-1E9F', 'Ada')).toBe(false)
        expect(isInRange('U+100-2BA, U+1E00-1E9F', 'Łukasz')).toBe(true)
        expect(isInRange('', 'Ada')).toBe(true)
    })
})

describe('buildCertificate', () => {
    beforeAll(() => {
        // jsdom has no layout. All characters are 0.5 em wide here.
        Object.assign(SVGElement.prototype, {
            getComputedTextLength(this: SVGElement) {
                return (this.textContent!.length * Number(this.getAttribute('font-size'))) / 2
            },
        })
    })
    const build = (changes: Partial<Certificate> = {}) => {
        const host = document.createElement('div')
        return buildCertificate(
            host,
            { ...certificate, ...changes },
            { look: 'light', logo: 'x.png' },
        )
    }
    const linesOf = (svg: SVGElement) => [...svg.querySelectorAll('.certificate-name')]
    const nameOf = (svg: SVGElement) =>
        linesOf(svg)
            .map((line) => line.textContent)
            .join(' ')

    it('writes markup in a name as text', () => {
        const name = '<img src=x onerror=alert(1)> & "Bob"'
        const svg = build({ name })
        expect(nameOf(svg)).toBe(name)
        expect(svg.querySelector('img')).toBeNull()
        // The name has a second line, and no other element is new
        expect(linesOf(svg)).toHaveLength(2)
        expect(svg.querySelectorAll('*')).toHaveLength(build().querySelectorAll('*').length + 1)
        expect(svg.querySelector('desc')!.textContent).toContain(name)
    })

    it('says on the picture what it is not', () => {
        for (const changes of [{}, { name: '' }, forAll(TWO)]) {
            const texts = [...build(changes).querySelectorAll('text')].map(
                (text) => text.textContent,
            )
            expect(texts).toContain(
                'A keepsake made in the reader’s own browser. Not an exam, not a qualification.',
            )
        }
    })

    it('can always be read as XML', () => {
        const codes = [...Array(0x20).keys(), 0x7f, 0x85, 0xd800, 0xdfff, 0xfdd0, 0xfffe, 0xffff]
        const svg = build({ name: `<&"'>${String.fromCharCode(...codes)}\u{1FFFE}` })
        const text = new XMLSerializer().serializeToString(svg)
        const { documentElement } = new DOMParser().parseFromString(text, 'image/svg+xml')
        expect(documentElement.tagName).toBe('svg')
    })

    it.each([
        ['Ada Lovelace', 96, ['Ada Lovelace']],
        ['x'.repeat(19), 64, ['x'.repeat(19)]],
        // In one line it would be too small
        ['Oluwaseun Adebayo-Okonkwo', 60, ['Oluwaseun', 'Adebayo-Okonkwo']],
        [`${'x'.repeat(30)} ${'y'.repeat(29)}`, 40, ['x'.repeat(30), 'y'.repeat(29)]],
        ['x'.repeat(60), 36, ['x'.repeat(33) + '…']],
    ])('finds the size for %s', (name, size, lines) => {
        const elements = linesOf(build({ name }))
        expect(elements.map((line) => line.textContent)).toEqual(lines)
        for (const element of elements) {
            expect(Number(element.getAttribute('font-size'))).toBe(size)
            expect((element as SVGTextElement).getComputedTextLength()).toBeLessThanOrEqual(624)
        }
        const places = elements.map((line) => Number(line.getAttribute('y')))
        expect(places.at(-1)).toBe(322)
        expect(places).toEqual([...places].sort((a, b) => a - b))
    })

    it('sets a name in one font', () => {
        const fontOf = (name: string) => linesOf(build({ name }))[0].getAttribute('font-family')
        expect(fontOf('Łukasz Żółć')).toContain('DM Sans')
        expect(fontOf('Ada 愛')).not.toContain('DM Sans')
    })

    /** Where the lines with a ticked box start and end. */
    const itemsOf = (svg: SVGElement) =>
        [...svg.querySelectorAll('g')].map((item) => {
            const [x, y, scale] = item
                .getAttribute('transform')!
                .match(/[\d.]+/g)!
                .map(Number)
            const text = item.querySelector('text')!
            const width = Number(text.getAttribute('x')) + text.getComputedTextLength()
            return { left: x, right: x + width * scale, y, size: 30 * scale }
        })

    it.each([
        ['2 tracks', TWO, 2, 30],
        ['6 tracks', SIX, 6, 22],
        ['11 tracks', ALL, 10, 19],
        ['three in each area', [...ALL, ...ALL.filter((_, index) => index % 2)], 15, 15],
    ])('has room for %s', (_, tracks, count, minSize) => {
        const items = itemsOf(build(forAll(tracks)))
        expect(items).toHaveLength(count)
        const starts = [...new Set(items.map(({ left }) => left))]
        expect(starts[0]).toBe(856)
        for (const [index, { left, right, y, size }] of items.entries()) {
            const nextColumn = starts[starts.indexOf(left) + 1]
            expect(right).toBeLessThanOrEqual(nextColumn ? nextColumn - 20 : 1504.01)
            expect(y).toBeLessThan(739)
            expect(size).toBeGreaterThanOrEqual(minSize)
            // Below the one before in the same column
            const before = items
                .slice(0, index)
                .reverse()
                .find((item) => item.left === left)
            expect(y - (before?.y ?? 0)).toBeGreaterThan(size * 1.2)
        }
    })

    it.each([[[28, 28, 28]], [[28, 28, 28, 28]]])(
        'has room for the longest texts, with %j',
        (lengths) => {
            const builds = Array(8).fill('x'.repeat(8)).join(' ')
            const svg = build({ content: { builds, covers: words(...lengths) } })
            const items = itemsOf(svg)
            expect(items).toHaveLength(lengths.length)
            for (const { left, right, y, size } of items) {
                expect(left).toBe(856)
                expect(right).toBeLessThanOrEqual(1504)
                expect(y).toBeLessThan(739)
                expect(size).toBe(30)
            }
            const lines = [...svg.querySelectorAll('text')].filter((text) =>
                text.textContent!.includes('xxxxxxxx '),
            )
            expect(lines.length).toBeGreaterThan(1)
            for (const line of lines) {
                expect(line.getComputedTextLength()).toBeLessThanOrEqual(624)
                expect(Number(line.getAttribute('y'))).toBeLessThan(739)
            }
        },
    )

    it.each(['Ada', 'Oluwaseun Adebayo-Okonkwo', 'مريم', 'أبو الريحان محمد بن أحمد البيروني'])(
        'lets each line of the name %s decide its direction',
        (name) => {
            for (const line of linesOf(build({ name }))) {
                expect(line.getAttribute('style')).toContain('unicode-bidi: plaintext')
            }
        },
    )

    it('makes a long title of a track smaller', () => {
        const titleOf = (track: string) =>
            [...build({ track }).querySelectorAll('text')].find(
                ({ textContent }) => textContent === track,
            )!
        expect(titleOf('Forms').getAttribute('font-size')).toBe('56')
        const long = titleOf('x'.repeat(30))
        expect(Number(long.getAttribute('font-size'))).toBeLessThan(56)
        expect(long.getComputedTextLength()).toBeLessThanOrEqual(624)
    })

    it('sets the letters for the size in the picture, not for the one on the screen', () => {
        const texts = [...build({ name: 'x'.repeat(30) }).querySelectorAll('text')]
        for (const text of texts) {
            const size = Math.min(Number(text.getAttribute('font-size')), 40)
            expect(text.getAttribute('style')).toMatch(new RegExp(`'opsz' ${size}\\b`))
        }
    })

    it('works without a name', () => {
        expect(nameOf(build({ name: ' ' }))).toBe('Done!')
    })

    it.each(['certificate', 'certificatePng'])('reads no text as markup in %s', (file) => {
        expect(readFileSync(`src/learn/${file}.ts`, 'utf-8')).not.toMatch(
            /innerHTML|outerHTML|insertAdjacentHTML|DOMParser/,
        )
    })
})
