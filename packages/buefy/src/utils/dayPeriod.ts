import { dateTimeFormat } from './intl'

export type DayPeriod = 'AM' | 'PM'

// ignores the case, dots and spaces, e.g. "p. m." and "PM" are the same as "pm"
const simplify = (text: string) => text.toLowerCase().replace(/[\s.]/g, '')

/*
 * Looks for AM or PM anywhere in a text, because some languages write it before the time.
 * `amString` and `pmString` are their names in the language of the user; the English ones
 * always work.
 *
 * @internal
 */
export function findDayPeriod(text: string, amString: string, pmString: string): DayPeriod | null {
    const simplified = simplify(text)
    const includes = (name: string) => simplified.includes(simplify(name))
    if (includes(pmString)) return 'PM'
    if (includes(amString)) return 'AM'
    if (includes('PM')) return 'PM'
    if (includes('AM')) return 'AM'
    return null
}

/*
 * Takes AM or PM out of a text in a format without them. Unlike in `findDayPeriod`, they
 * have to be all of the text before, between or after the numbers, because they can also be
 * a part of another word. AM before the time only counts in languages that write it there,
 * because "am" is a word in some others, such as German.
 *
 * @internal
 */
export function takeDayPeriod(
    text: string,
    locale: string | string[] | undefined,
): { dayPeriod: DayPeriod | null; rest: string } {
    const format = dateTimeFormat(locale, { hour: 'numeric', hour12: true })
    const getParts = (hour: number) => format.formatToParts(new Date(2020, 0, 1, hour))
    const getName = (hour: number, name: DayPeriod) =>
        getParts(hour).find(({ type }) => type === 'dayPeriod')?.value ?? name
    const types = getParts(10).map(({ type }) => type)
    const isFirst = types.indexOf('dayPeriod') < types.indexOf('hour')
    const am = ['AM', getName(10, 'AM')].map(simplify)
    const pm = ['PM', getName(20, 'PM')].map(simplify)
    // the numbers are included, at the odd indexes
    const words = text.split(/(\p{Nd}+)/u)
    for (let i = 0; i < words.length; i += 2) {
        const word = simplify(words[i]).replace(/,/g, '')
        const isAm = am.includes(word) && (i > 0 || isFirst)
        const dayPeriod = pm.includes(word) ? 'PM' : isAm ? 'AM' : null
        if (dayPeriod) {
            words[i] = ' '
            return { dayPeriod, rest: words.join('') }
        }
    }
    return { dayPeriod: null, rest: text }
}

/*
 * Converts an hour to the 24 hour clock. An hour without AM or PM stays as it is.
 *
 * @internal
 */
export function toHour24(hour: number, dayPeriod: DayPeriod | null): number {
    if (dayPeriod === 'PM' && hour < 12) return hour + 12
    if (dayPeriod === 'AM' && hour === 12) return 0
    return hour
}

/*
 * Turns the text between two parts of a formatted date or time into a pattern. Spaces and
 * brackets are optional, and a dot stands for any separator, but not for a digit.
 *
 * @internal
 */
export function literalToPattern(literal: string): string {
    return (
        literal
            .replace(/[\\^$|?*+()[\]{}]/g, '\\$&?')
            .replace(/\./g, '\\D')
            // some engines write a narrow no-break space before AM or PM
            .replace(/\s/g, '\\s?')
    )
}
