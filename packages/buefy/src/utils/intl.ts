type Locale = string | string[] | undefined

/** Enough for the locales of a page, and small enough for a server that gets them from its visitors. */
const MAX_FORMATTERS = 50

const MAX_AGE = 60_000

let formatters = new WeakMap<object, Map<string, unknown>>()
let since = 0

/**
 * Making a formatter takes much longer than using it, and each picker needs several. So all
 * components share one for the same locale and options.
 *
 * @remarks
 * A formatter keeps the time zone and the language that the system had when it was made. Both can
 * change while a page is open, so all are made again after a minute.
 */
function share<Formatter, Options>(
    // a key too, so that an app can replace it in its tests
    Format: new (locale: Locale, options?: Options) => Formatter,
    locale: Locale,
    options?: Options,
): Formatter {
    const now = new Date()
    // a clock can also go back
    if (Math.abs(+now - since) > MAX_AGE) {
        formatters = new WeakMap()
        since = +now
    }
    let known = formatters.get(Format) as Map<string, Formatter> | undefined
    if (!known) formatters.set(Format, (known = new Map()))
    const key = JSON.stringify([
        // as text, because a locale can also be an object of the class Intl.Locale
        Array.isArray(locale) ? locale.map(String) : String(locale),
        now.getTimezoneOffset(),
        options,
    ])
    let formatter = known.get(key)
    if (!formatter) {
        formatter = new Format(locale, options)
        if (known.size >= MAX_FORMATTERS) known.clear()
        known.set(key, formatter)
    }
    return formatter
}

/** Use this instead of `new Intl.DateTimeFormat()`, which is slow. */
export const dateTimeFormat = (locale: Locale, options?: Intl.DateTimeFormatOptions) =>
    share(Intl.DateTimeFormat, locale, options)

/** Use this instead of `new Intl.NumberFormat()`, which is slow. */
export const numberFormat = (locale: Locale, options?: Intl.NumberFormatOptions) =>
    share(Intl.NumberFormat, locale, options)
