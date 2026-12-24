import { fetchSupporters } from './openCollective'
import type { Supporter, Supporters } from './types'

export const PUBLISHED_FILE = 'supporters.json'

const PUBLISHED_URL = `https://buefy.org/${PUBLISHED_FILE}`
// The site is rebuilt about every two weeks, so this survives two failed refreshes.
const MAX_AGE_MS = 50 * 24 * 60 * 60 * 1000

function isSupporter(value: Supporter): boolean {
    return (
        typeof value?.name === 'string' &&
        (value.url === null || /^https:\/\/opencollective\.com\/[^/]+$/.test(value.url)) &&
        (value.image === null || typeof value.image === 'string')
    )
}

/** Checks a copy that an earlier build published. */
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

async function fetchPublished(): Promise<Supporters> {
    const response = await fetch(PUBLISHED_URL, { signal: AbortSignal.timeout(10_000) })
    // The site answers unknown paths with its HTML page, which fails to parse here.
    const data = (await response.json()) as Supporters
    if (!response.ok || !isUsable(data)) throw new Error('No usable published copy')
    return data
}

/**
 * Current supporters, or the last published copy when Open Collective fails.
 * `null` means unknown, never "no supporters".
 */
export async function loadSupporters(warn: (message: string) => void): Promise<Supporters | null> {
    try {
        return await fetchSupporters()
    } catch (error) {
        warn(`Could not read supporters from Open Collective: ${error}`)
    }
    try {
        const data = await fetchPublished()
        warn(`Using the supporters published on ${data.fetchedAt}`)
        return data
    } catch (error) {
        warn(`Could not read the published supporters: ${error}`)
        return null
    }
}

const IMAGE_TYPES: Record<string, string> = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/webp': 'webp',
}
const MAX_IMAGE_BYTES = 200_000

async function downloadImage(url: string) {
    const response = await fetch(url, { signal: AbortSignal.timeout(10_000) })
    if (!response.ok) throw new Error(`the image server answered ${response.status}`)
    const type = response.headers.get('content-type')?.split(';')[0] ?? ''
    const extension = IMAGE_TYPES[type]
    if (!extension) throw new Error(`unsupported type "${type}"`)
    const source = new Uint8Array(await response.arrayBuffer())
    if (source.length > MAX_IMAGE_BYTES) throw new Error(`too large, ${source.length} bytes`)
    return { extension, source }
}

/** Downloads a profile image, or returns `null` so that the page shows initials. */
export async function fetchImage(url: string | null, warn: (message: string) => void) {
    if (!url?.startsWith('https://images.opencollective.com/')) return null
    try {
        return await downloadImage(url).catch(() => downloadImage(url))
    } catch (error) {
        warn(`Could not use the image ${url}: ${error}`)
        return null
    }
}
