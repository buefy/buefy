import { dateTimeFormat } from './intl'

type Groups = Record<string, string | null>

/**
 * Writes digits of all scripts as 0 to 9, and leaves out the invisible marks for the direction of
 * a text. Patterns and `parseInt()` only know those digits.
 *
 * @internal
 */
export const toPlainText = (text: string) =>
    text
        .replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
        .replace(/\p{Nd}/gu, (digit) => {
            // Unicode has the digits of each script in a row, from 0 to 9
            let code = digit.codePointAt(0)!
            let value = 0
            while (/\p{Nd}/u.test(String.fromCodePoint(--code))) value++
            return String(value % 10)
        })

/** Like `format.formatToParts()`, with the values as {@link toPlainText} writes them. */
export const getPlainParts = (format: Intl.DateTimeFormat, date: Date) =>
    format.formatToParts(date).map((part) => ({ ...part, value: toPlainText(part.value) }))

const hasOtherCalendar = (format: Intl.DateTimeFormat) =>
    !/^(gregory|iso8601)$/.test(format.resolvedOptions().calendar)

/**
 * Whether a language writes dates with other digits, with invisible marks or with other years. Ask
 * this before accepting more texts, so that all other languages read the same ones as ever.
 *
 * @internal
 */
export function hasOtherText(format: Intl.DateTimeFormat): boolean {
    // the time alone has no marks in Arabic, but people also copy them with it
    const shown = dateTimeFormat(format.resolvedOptions().locale).format(new Date())
    return hasOtherCalendar(format) || toPlainText(shown) !== shown
}

/**
 * Prepares a typed text for a pattern that was made with {@link getPlainParts}.
 *
 * @internal
 */
export const readableText = (format: Intl.DateTimeFormat, text: string) =>
    hasOtherText(format) ? toPlainText(text) : text

const getNumber = (parts: Intl.DateTimeFormatPart[], type: string) =>
    Number(parts.find((part) => part.type === type)?.value)

/**
 * Whether a typed year counts from another start, such as 2569 in Thailand. People there also type
 * 2026, which the calendar shows, so the reading that is closer to today wins. Ethiopian and Indian
 * years are too close to the usual ones for that, so they always count as shown.
 */
const isOtherYear = (format: Intl.DateTimeFormat, year: number) => {
    const today = new Date()
    const shownYear = getNumber(getPlainParts(format, today), 'year')
    if (Math.abs(shownYear - today.getFullYear()) < 100) return true
    return Math.abs(year - shownYear) < Math.abs(year - today.getFullYear())
}

const toLetters = (text?: string | null) => (text ?? '').replace(/\P{L}/gu, '').toLowerCase()

/**
 * Converts what a pattern found from the calendar of the format to the usual one.
 *
 * @remarks
 * `Intl` only converts in the other direction. So this looks for the day that the format shows
 * with these numbers, which also finds out that a day doesn't exist.
 *
 * @param current - the selected date. A month of another calendar is in two of the usual ones, so
 * without a day, this one is kept if it fits.
 * @returns `null` if there is no such day, and nothing in the groups if the text can have another
 * format, such as the one of an own formatter
 *
 * @internal
 */
export function toUsualDate(
    format: Intl.DateTimeFormat,
    groups: Groups,
    current?: Date | null,
): Groups | null {
    const { year, month, day } = groups
    // Chinese years have the usual numbers, but other months
    if (groups.relatedYear) return null
    if (!year || !hasOtherCalendar(format) || !isOtherYear(format, +year)) return groups
    const { calendar } = format.resolvedOptions()
    // only these two count from a time that is not long ago, so 14 is an unfinished 1404
    if (!/^(japanese|roc)$/.test(calendar) && year.length !== 4) return {}

    const era = toLetters(groups.era)
    /** How far away the numbers are, or `null` if the format shows them for this date. */
    const getDistance = (date: Date) => {
        const parts = getPlainParts(format, date)
        const years = +year - getNumber(parts, 'year')
        const months = +month! - getNumber(parts, 'month')
        const days = day ? +day - getNumber(parts, 'day') : 0
        const shownEra = toLetters(parts.find(({ type }) => type === 'era')?.value)
        // not `!months`, because a month that has a name is NaN
        if (years === 0 && months === 0 && days === 0 && (!era || era === shownEra)) return null
        return day ? years * 365.25 + months * 30.4 + days : years * 12 + months
    }
    const toGroups = (date: Date): Groups => ({
        ...groups,
        year: String(date.getFullYear()).padStart(4, '0'),
        month: String(date.getMonth() + 1),
        day: day && String(date.getDate()),
    })

    if (!day && current && !isNaN(+current) && getDistance(current) === null)
        return toGroups(current)
    const date = new Date()
    if (calendar === 'japanese') {
        // the years start again with each era, so 8 alone could be many years
        if (!era) return {}
        for (let usual = date.getFullYear() + 200; usual >= 1868; usual--) {
            const date = new Date(usual, +month! - 1, +(day ?? 1), 12)
            if (getDistance(date) === null) return toGroups(date)
        }
        return {}
    }
    date.setHours(12, 0, 0, 0)
    if (!day) date.setDate(1)
    // each step gets closer, because the lengths of years and months are only about right
    for (let step = 0; step < 20 && !isNaN(+date); step++) {
        const distance = getDistance(date)
        if (distance === null) return toGroups(date)
        const move = Math.round(distance) || Math.sign(distance) || 1
        if (day) date.setDate(date.getDate() + move)
        else date.setMonth(date.getMonth() + move)
    }
    return year.length === 4 ? null : {}
}

/**
 * Checks what `Date.parse()` made of a text. It takes 1404 for a usual year, and guesses one for
 * "R8/2/3".
 *
 * @returns `null` if the format has another calendar, and the text has no usual year
 *
 * @internal
 */
export function withUsualYear(
    format: Intl.DateTimeFormat,
    text: string,
    date: Date | null,
): Date | null {
    if (!date || !hasOtherCalendar(format)) return date
    const year = Number(toPlainText(text).match(/\d{4}/)?.[0] ?? NaN)
    // the time zone can move the date into the next year
    const isYear = Math.abs(date.getFullYear() - year) <= 1
    return isYear && !isOtherYear(format, year) ? date : null
}
