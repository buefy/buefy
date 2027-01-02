import type { CssAdapterFunction } from '../src'

/**
 * Adds the name and the state of each part to what an adapter answers, as classes such as
 * `part:button`, `is:loading` and `size:small`.
 *
 * @remarks
 * `part()` finds elements by them. Looking for the classes of an adapter wouldn't work: they only
 * say how something looks, and two parts can have the same ones.
 */
export const markParts =
    (adapter: CssAdapterFunction): CssAdapterFunction =>
    (request) => {
        const { name, state, classes } = request
        const states = Object.entries(state).map(([key, value]) =>
            typeof value === 'boolean' ? value && `is:${key}` : value && `${key}:${value}`,
        )
        const answer = adapter(request) ?? classes
        return [`part:${name}`, ...states, ...[answer].flat()]
    }
