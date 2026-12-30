import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, h, nextTick, ref } from 'vue'
import type { App, Component } from 'vue'

import { BDatepicker } from '../components/datepicker'
import { BDatetimepicker } from '../components/datetimepicker'
import { BTimepicker } from '../components/timepicker'

// Also runs in browsers, from test-browser/, because each has its own dates of the languages.

let app: App | undefined

/** Shows an editable picker. `type` enters a text like a user, and returns the new value. */
const show = (picker: Component, props: Record<string, unknown>) => {
    app?.unmount()
    const value = ref<unknown>(null)
    const host = document.createElement('div')
    document.body.append(host)
    app = createApp(() =>
        h(picker, {
            editable: true,
            mobileNative: false,
            // the calendar takes most of the time, and is not needed here
            renderOnOpen: true,
            ...props,
            modelValue: value.value,
            'onUpdate:modelValue': (newValue: unknown) => (value.value = newValue),
        }),
    )
    app.mount(host)
    const input = host.querySelector('input')!
    const setValue = async (newValue: unknown) => {
        value.value = newValue
        await nextTick()
        await nextTick()
        return input.value
    }
    const type = async (text: string): Promise<unknown> => {
        input.value = text
        input.dispatchEvent(new Event('input', { bubbles: true }))
        input.dispatchEvent(new Event('change', { bubbles: true }))
        await nextTick()
        return value.value
    }
    return { setValue, type }
}

const toLatin = (text: string) => {
    const zeros = [0x660, 0x6f0, 0x966, 0x9e6, 0xe50, 0xf20, 0x1040, 0x1c50, 0x11136, 0x7c0]
    return text.replace(/\p{Nd}/gu, (digit) => {
        const code = digit.codePointAt(0)!
        const zero = zeros.find((zero) => code >= zero && code < zero + 10)
        return zero ? String(code - zero) : digit
    })
}

/** The ways to type what a picker shows. */
const variants: Record<string, (text: string) => string> = {
    'as shown': (text) => text,
    'with Latin digits': toLatin,
    'without hidden marks': (text) => text.replace(/[\u200e\u200f\u061c]/g, ''),
    'with more hidden marks': (text) => `\u200f${text.replace(/([/:-])/g, '\u061c$1\u200e')}\u200f`,
    'with narrow spaces': (text) => text.replace(/ /g, '\u202f'),
}

const dates = [
    new Date(2026, 1, 3, 16, 5),
    new Date(2026, 0, 1, 0, 0),
    new Date(2025, 11, 31, 23, 59),
    new Date(2024, 1, 29, 12, 0),
    // the last day of a Persian leap year, and the first of the next year
    new Date(2025, 2, 20, 0, 30),
    new Date(2025, 2, 21, 12, 30),
    // two Japanese eras in one year
    new Date(2019, 3, 30, 9, 9),
    new Date(2019, 4, 1, 11, 59),
    new Date(1989, 0, 7, 1, 1),
    new Date(1970, 6, 20, 20, 17),
    new Date(2050, 9, 10, 10, 10),
]

const usual = ['en-US', 'en-GB', 'de-DE', 'fr-FR', 'ja-JP', 'zh-CN', 'ko-KR', 'sv-SE', 'pt-BR']
const other = [
    'ar',
    'ar-EG',
    'ar-SA',
    'ar-SA-u-ca-islamic-umalqura',
    'bn-BD',
    'ckb-IQ',
    'dz-BT',
    'en-US-u-ca-islamic-civil',
    'fa-AF',
    'fa-IR',
    'fa-IR-u-nu-latn',
    'hi-IN-u-nu-deva',
    'ja-JP-u-ca-japanese',
    'mr-IN',
    'my-MM',
    'ne-NP',
    'ps-AF',
    'sat-IN',
    'th-TH',
    'th-TH-u-nu-thai',
    'ur-IN',
    'uz-AF',
    'zh-TW-u-ca-roc',
]

const day = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12).toString()
const minute = (date: Date) => String(date)

const pickers: [string, Component, Record<string, unknown>, (date: Date) => string][] = [
    ['BDatepicker', BDatepicker, {}, day],
    ['BDatetimepicker', BDatetimepicker, {}, minute],
    ['BDatetimepicker, seconds', BDatetimepicker, { timepicker: { enableSeconds: true } }, minute],
    ['BTimepicker', BTimepicker, {}, (date) => date.toTimeString().slice(0, 8)],
    [
        'BTimepicker, 12 hours',
        BTimepicker,
        { hourFormat: '12' },
        (date) => date.toTimeString().slice(0, 8),
    ],
    [
        'BTimepicker, 24 hours',
        BTimepicker,
        { hourFormat: '24' },
        (date) => date.toTimeString().slice(0, 8),
    ],
]

describe('text with other digits or years', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 5, 15, 8) })
    })

    afterEach(() => {
        app?.unmount()
        app = undefined
        document.body.innerHTML = ''
        vi.useRealTimers()
    })

    describe.each(pickers)('%s', (_name, picker, props, describeDate) => {
        it.each([...usual, ...other])('reads what it shows in %s', async (locale) => {
            const { setValue, type } = show(picker, { ...props, locale })
            // Chromium doesn't know some languages, and shows English instead
            const isOther =
                other.includes(locale) && Intl.DateTimeFormat.supportedLocalesOf(locale).length > 0
            const wrong: string[] = []
            for (const date of dates) {
                const text = await setValue(date)
                for (const [name, change] of Object.entries(variants)) {
                    // the usual languages get no new texts, and three dates are enough for these
                    if (name !== 'as shown' && (!isOther || dates.indexOf(date) > 2)) continue
                    await setValue(null)
                    const value = (await type(change(text))) as Date | null
                    const result = value ? describeDate(value) : null
                    if (result !== describeDate(date)) {
                        wrong.push(`${text} ${name} for ${date}: ${value}`)
                    }
                }
            }
            expect(wrong).toEqual([])
        })
    })

    /** What a picker makes of each text, as year, month, day and time. */
    const readAll = async (picker: Component, props: Record<string, unknown>, texts: string[]) => {
        const { setValue, type } = show(picker, props)
        const results: Record<string, string | null> = {}
        for (const text of texts) {
            await setValue(null)
            const value = (await type(text)) as Date | null
            const pad = (number: number) => String(number).padStart(2, '0')
            results[text] = value
                ? `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}` +
                  ` ${pad(value.getHours())}:${pad(value.getMinutes())}`
                : null
        }
        return results
    }

    it('reads the years of the calendar in Thai, and those of the language', async () => {
        expect(
            await readAll(BDatepicker, { locale: 'th-TH' }, [
                '3/2/2569',
                '3/2/2026',
                '๓/๒/๒๐๒๖',
                '2026-02-13',
                // Date.parse would take these for March 2, 1969, and for a day in 2569
                '3/2/69',
                '2-3-2569',
                '30/2/2569',
            ]),
        ).toEqual({
            '3/2/2569': '2026-02-03 12:00',
            '3/2/2026': '2026-02-03 12:00',
            '๓/๒/๒๐๒๖': '2026-02-03 12:00',
            '2026-02-13': expect.stringContaining('2026-02-1'),
            '3/2/69': null,
            '2-3-2569': null,
            '30/2/2569': null,
        })
    })

    it('accepts no Persian date that does not exist', async () => {
        expect(
            await readAll(BDatepicker, { locale: 'fa-IR' }, [
                '1403/12/30',
                '1404/12/30',
                '1404/13/1',
                '1404/7/31',
                '14/11/3',
                '2026/2/3',
            ]),
        ).toEqual({
            '1403/12/30': '2025-03-20 12:00',
            '1404/12/30': null,
            '1404/13/1': null,
            '1404/7/31': null,
            '14/11/3': null,
            '2026/2/3': '2026-02-03 12:00',
        })
    })

    it('needs the era of a Japanese year', async () => {
        const texts = ['R8/2/3', 'r8/2/3', 'H31/4/30', 'H31/5/1', '8/2/3', 'X8/2/3', '2026/2/3']
        const expected = {
            'R8/2/3': '2026-02-03',
            'r8/2/3': '2026-02-03',
            'H31/4/30': '2019-04-30',
            'H31/5/1': null,
            '8/2/3': null,
            'X8/2/3': null,
            '2026/2/3': '2026-02-03',
        }
        const withTime = (time: string) =>
            Object.fromEntries(
                Object.entries(expected).map(([text, day]) => [text, day && `${day} ${time}`]),
            )
        const props = { locale: 'ja-JP-u-ca-japanese' }
        expect(await readAll(BDatepicker, props, texts)).toEqual(withTime('12:00'))
        expect(await readAll(BDatetimepicker, props, texts)).toEqual(withTime('00:00'))
    })

    it.each(['ar-EG', 'bn-BD', 'fa-IR', 'ja-JP-u-ca-japanese', 'th-TH'])(
        'reads months, ranges and lists in %s',
        async (locale) => {
            const month = show(BDatepicker, { locale, type: 'month' })
            for (let index = 0; index < 12; index++) {
                const text = await month.setValue(new Date(2026, index))
                await month.setValue(null)
                expect(await month.type(text)).toEqual(new Date(2026, index))
            }
            // the last days of a month are in another Persian month than the first
            const text = await month.setValue(new Date(2026, 1, 25))
            expect(await month.type(text)).toEqual(new Date(2026, 1))

            const days = [new Date(2026, 1, 3, 12), new Date(2026, 11, 31, 12)]
            for (const props of [{ range: true }, { multiple: true }]) {
                const { setValue, type } = show(BDatepicker, { locale, ...props })
                const text = await setValue(days)
                await setValue([])
                expect(await type(text)).toEqual(days)
            }
        },
    )

    it('gives own parsers the text as it was typed', async () => {
        const text = '\u200f٣/٢/٢٠٢٦ ٤:٠٥'
        const parser = vi.fn(() => new Date(2026, 1, 3))
        await show(BDatepicker, { locale: 'ar-EG', dateParser: parser }).type(text)
        await show(BTimepicker, { locale: 'ar-EG', timeParser: parser }).type(text)
        await show(BDatetimepicker, { locale: 'ar-EG', datetimeParser: parser }).type(text)
        expect(parser.mock.calls.map(([typed]: unknown[]) => typed)).toEqual([text, text, text])
    })

    it('reads no new texts in the usual languages', async () => {
        const texts = ['２０２６/２/３', '٢٠٢٦/٢/٣', '2026\u200f/2/3']
        expect(await readAll(BDatepicker, { locale: 'ja-JP' }, texts)).toEqual(
            Object.fromEntries(texts.map((text) => [text, null])),
        )
    })

    it.each(['fa-IR', 'ja-JP-u-ca-japanese', 'zh-TW-u-ca-roc'])(
        'reads the format of an own formatter in %s',
        async (locale) => {
            const format = new Intl.DateTimeFormat('en-US')
            const dateFormatter = (date: Date) => format.format(date)
            expect(
                await readAll(BDatepicker, { locale, dateFormatter }, ['11/14/2026', '11/5/2026']),
            ).toEqual({ '11/14/2026': '2026-11-14 00:00', '11/5/2026': '2026-11-05 00:00' })

            const datetimeFormatter = (date: Date) => `${format.format(date)} 4:05 PM`
            expect(
                await readAll(BDatetimepicker, { locale, datetimeFormatter }, [
                    '11/14/2026 4:05 PM',
                    '11/14/2026',
                ]),
            ).toEqual({
                '11/14/2026 4:05 PM': '2026-11-14 16:05',
                '11/14/2026': '2026-11-14 00:00',
            })
        },
    )

    it.each(['am-ET-u-ca-ethiopic', 'en-u-ca-indian'])(
        'reads years that are close to the usual ones as shown in %s',
        async (locale) => {
            for (const [picker, hour] of [
                [BDatepicker, 12],
                [BDatetimepicker, 16],
            ] as const) {
                const { setValue, type } = show(picker, { locale })
                for (const year of [1990, 2026, 2030, 2066, 2090]) {
                    const date = new Date(year, 10, 3, hour)
                    const text = await setValue(date)
                    await setValue(null)
                    expect(await type(text)).toEqual(date)
                }
            }
        },
    )

    it('accepts no date that needs the name of a month', async () => {
        const texts = ['21 1 5787', '21/1/5787']
        const expected = { '21 1 5787': null, '21/1/5787': null }
        for (const picker of [BDatepicker, BDatetimepicker]) {
            expect(await readAll(picker, { locale: 'en-u-ca-hebrew' }, texts)).toEqual(expected)
        }
    })

    it('does not take a Chinese month for a usual one', async () => {
        for (const picker of [BDatepicker, BDatetimepicker]) {
            const { setValue, type } = show(picker, { locale: 'en-u-ca-chinese' })
            const text = await setValue(new Date(2026, 1, 3, 12))
            await setValue(null)
            expect(await type(text)).toBeNull()
        }
    })
})
