import { ref } from 'vue'
import type { Ref } from 'vue'

import builtIn from '@/data/supporters'
import { isUsable } from '@/supporters/validate'
import type { Supporters } from '@/supporters/types'

// Starts with the list this build was made with, so nothing moves when the newer one is
// the same. Docs of a release are built once, and would show that day's supporters forever.
const supporters = ref<Supporters | null>(builtIn)
let request: Promise<void> | undefined

/** Whether `value` is a list from this site that is at least as new as the built-in one. */
export function isNewer(value: Supporters, now = Date.now()): boolean {
    return (
        isUsable(value, now) &&
        (!builtIn || Date.parse(value.fetchedAt) >= Date.parse(builtIn.fetchedAt)) &&
        [...value.sponsors, ...value.backers, ...value.oneTime].every(
            // only pictures that this site serves
            ({ image }) => image === null || /^\/[^/]/.test(image),
        )
    )
}

function load(): Promise<void> {
    // the root of the site, wherever these docs are served from
    request ??= fetch('/supporters.live.json')
        .then((response) => (response.ok ? response.json() : null))
        .then((data: Supporters | null) => {
            if (data && isNewer(data)) supporters.value = data
        })
        // A preview of a pull request answers with a page. The built-in list stays.
        .catch(() => {})
    return request
}

/** Current supporters, or `null` when no reliable list is available. */
export function useSupporters(): Ref<Supporters | null> {
    if (typeof fetch === 'function') load()
    return supporters
}
