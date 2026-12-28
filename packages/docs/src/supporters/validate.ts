import type { Supporter, Supporters } from './types'

// The site is rebuilt about every two weeks, so this survives two failed refreshes.
const MAX_AGE_MS = 50 * 24 * 60 * 60 * 1000

function isSupporter(value: Supporter): boolean {
    return (
        typeof value?.name === 'string' &&
        (value.url === null || /^https:\/\/opencollective\.com\/[^/]+$/.test(value.url)) &&
        (value.image === null || typeof value.image === 'string')
    )
}

/** Checks a copy that a build published. */
export function isUsable(value: Supporters, now = Date.now()): boolean {
    const age = now - Date.parse(value?.fetchedAt)
    return (
        age >= 0 &&
        age <= MAX_AGE_MS &&
        value.minimums?.backer > 0 &&
        value.minimums?.sponsor > 0 &&
        [value.sponsors, value.backers, value.oneTime].every(
            (list) => Array.isArray(list) && list.every(isSupporter),
        )
    )
}
