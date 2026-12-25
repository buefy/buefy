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
