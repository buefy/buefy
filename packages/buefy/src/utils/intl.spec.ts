import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { dateTimeFormat, numberFormat } from './intl'

describe('intl', () => {
    let start = Date.UTC(2030, 0, 1)

    beforeEach(() => {
        // starts each test without the formatters of the one before
        start += 3_600_000
        vi.useFakeTimers({ toFake: ['Date'], now: start })
    })

    afterEach(() => {
        vi.useRealTimers()
        vi.unstubAllEnvs()
        vi.restoreAllMocks()
    })

    it('shares a formatter for the same locale and options', () => {
        const format = dateTimeFormat('de', { month: 'long' })
        expect(dateTimeFormat('de', { month: 'long' })).toBe(format)
        expect(dateTimeFormat('fr', { month: 'long' })).not.toBe(format)
        expect(dateTimeFormat('de', { month: 'short' })).not.toBe(format)
        expect(dateTimeFormat('de')).not.toBe(format)
    })

    it.each([
        [undefined, undefined],
        ['de', { month: 'long', day: undefined } as const],
        [['xx-invalid', 'fr'].slice(1), { weekday: 'narrow' } as const],
        ['ar-EG', { hour: 'numeric', hourCycle: 'h12' } as const],
    ])('formats like a new one: %s, %s', (locale, options) => {
        const date = new Date(2026, 4, 3, 15, 7)
        const expected = new Intl.DateTimeFormat(locale, options)
        for (let i = 0; i < 2; i++) {
            const format = dateTimeFormat(locale, options)
            expect(format.format(date)).toBe(expected.format(date))
            expect(format.resolvedOptions()).toEqual(expected.resolvedOptions())
        }
    })

    it('keeps numbers and dates apart', () => {
        expect(dateTimeFormat('de')).toBeInstanceOf(Intl.DateTimeFormat)
        expect(numberFormat('de').format(1.5)).toBe('1,5')
        expect(numberFormat('de', { style: 'percent' }).format(0.5)).toBe('50\u00a0%')
    })

    it('throws for an invalid locale, each time', () => {
        for (let i = 0; i < 2; i++) expect(() => dateTimeFormat('not a locale')).toThrow(RangeError)
    })

    it('tells a list of locales from a text with a comma', () => {
        dateTimeFormat(['de', 'fr'])
        expect(() => dateTimeFormat('de,fr')).toThrow(RangeError)
        expect(() => dateTimeFormat(['de,fr'])).toThrow(RangeError)
    })

    it('tells locale objects apart', () => {
        const locale = (tag: string) => new Intl.Locale(tag) as unknown as string
        expect(numberFormat(locale('de')).format(1.5)).toBe('1,5')
        expect(numberFormat(locale('en')).format(1.5)).toBe('1.5')
        expect(numberFormat([locale('de')]).format(1.5)).toBe('1,5')
        expect(numberFormat([locale('en')]).format(1.5)).toBe('1.5')
    })

    it('notices that the time zone has changed', () => {
        const date = new Date(Date.UTC(2026, 0, 1, 12))
        vi.stubEnv('TZ', 'America/New_York')
        expect(dateTimeFormat('en', { hour: 'numeric', hourCycle: 'h23' }).format(date)).toBe('07')
        vi.stubEnv('TZ', 'Asia/Tokyo')
        expect(dateTimeFormat('en', { hour: 'numeric', hourCycle: 'h23' }).format(date)).toBe('21')
    })

    it('makes a new one after a minute', () => {
        const format = dateTimeFormat('de')
        vi.setSystemTime(start + 59_000)
        expect(dateTimeFormat('de')).toBe(format)
        vi.setSystemTime(start + 61_000)
        expect(dateTimeFormat('de')).not.toBe(format)
    })

    it('uses the one that an app puts in its place', () => {
        dateTimeFormat('de')
        const fake = { format: () => 'fake' } as unknown as Intl.DateTimeFormat
        vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(function () {
            return fake
        })
        expect(dateTimeFormat('de').format()).toBe('fake')
    })

    it('does not grow without limit', () => {
        const first = numberFormat('en')
        // a server can get any language from its visitors
        for (let i = 0; i < 200; i++) numberFormat(`en-x-a${i}`)
        expect(numberFormat('en')).not.toBe(first)
    })
})
