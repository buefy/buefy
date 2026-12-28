/** The files of Bulma whose rules are in `buefy-standalone.css`. */
export const bulmaParts: string[]

/** The CSS of {@link bulmaParts} without Buefy. */
export function compileBulmaParts(): string

/** Returns a stylesheet without the rules of `bulma`, and throws if one of them is not in it. */
export function stripBulma(css: string, bulma: string): string
