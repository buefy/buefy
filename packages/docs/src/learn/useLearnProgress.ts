import { readonly, ref } from 'vue'

import { fromBase64Url, toBase64Url } from './base64Url'
import { PROGRESS_HASH } from './codeHash'
import { longStorage } from './storage'
import { hasAllOfLearn, lessons, lessonsOf, mainTracks } from '@/data/learn'
import type { LearnTrack } from '@/data/learn'

const KEY = 'buefy-learn'
const TEST_KEY = 'buefy-learn-test'
const VERSION = 1
/** Of the format in an address, and the most that is read of one. */
const HASH_START = `${PROGRESS_HASH}1.`
const MAX_HASH_LENGTH = 64 * 1024

interface Progress {
    /** Ids of lessons, also of those that no longer exist. */
    done: string[]
    /** The day on which a lesson was done, as `2026-12-27`. Not known for all of them. */
    at: Record<string, string>
    /** Whether the reader has closed the message that explains the page. */
    knowsPage?: boolean
    /** Whether the list of files is open. Only there once the reader has opened or closed it. */
    explorer?: boolean
    /** What the reader has said about where they start from, as an id of the landing page. */
    who?: string
    /**
     * For the certificate. Only there while the reader wants it to be remembered, and it never
     * leaves this browser.
     */
    name?: string
}

const readFlag = (value: unknown) => (typeof value === 'boolean' ? value : undefined)

/** Today where the reader is, as `2026-12-27`. */
export function today() {
    const now = new Date()
    return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

function isDay(value: unknown): value is string {
    if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value)) return false
    // The 30th of February becomes the 2nd of March, or no date
    const date = new Date(value)
    return !isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

/** Takes only what is valid. A lesson without a day is still done. */
function readDone(done: unknown[], at: unknown): Pick<Progress, 'done' | 'at'> {
    const ids = done.filter((id) => typeof id === 'string')
    const days = Object.entries(at ?? {}).filter(([id, day]) => ids.includes(id) && isDay(day))
    return { done: ids, at: Object.fromEntries(days) }
}

function read(): Progress {
    try {
        const { v, done, at, knowsPage, explorer, who, name } = JSON.parse(
            longStorage.get(KEY) ?? '',
        )
        if (v === VERSION && Array.isArray(done)) {
            return {
                ...readDone(done, at),
                knowsPage: readFlag(knowsPage),
                explorer: readFlag(explorer),
                who: typeof who === 'string' ? who : undefined,
                name: typeof name === 'string' ? name : undefined,
            }
        }
    } catch {
        // Nothing stored, or not by this version
    }
    return { done: [], at: {} }
}

const progress = ref<Progress>(read())

function change(changes: Partial<Progress>) {
    // Another tab may have stored more since
    progress.value = { ...read(), ...changes }
    longStorage.set(KEY, JSON.stringify({ v: VERSION, ...progress.value }))
}

/** Which lessons the reader has done and how they like the page, in this browser only. */
export function useLearnProgress() {
    const isTrackDone = (track: LearnTrack) =>
        lessonsOf(track).every(({ id }) => progress.value.done.includes(id))
    progress.value = read()
    return {
        progress: readonly(progress),
        /** Whether the browser lets the site store anything. */
        isStored: longStorage.set(TEST_KEY, '') && longStorage.set(TEST_KEY, null),
        isDone: (lesson: string) => progress.value.done.includes(lesson),
        /** Whether all lessons are done that the track has now. */
        isTrackDone,
        /** Whether the reader gets the certificate for all of Learn. */
        isAllDone: () => hasAllOfLearn && mainTracks.every(isTrackDone),
        finish(lesson: string) {
            const { done, at } = read()
            change({
                done: [...new Set([...done, lesson])],
                // The first day stays when the lesson is done again
                at: { [lesson]: today(), ...at },
                knowsPage: true,
            })
        },
        dismissIntro: () => change({ knowsPage: true }),
        setExplorer: (explorer: boolean) => change({ explorer }),
        setWho: (who: string) => change({ who }),
        /** Stores the name for the certificate, or forgets it. */
        setName: (name: string | undefined) => change({ name }),
        /** Returns a function that brings everything back. */
        forget() {
            const before = read()
            progress.value = { done: [], at: {} }
            longStorage.set(KEY, null)
            return () => change(before)
        },
    }
}

/**
 * Returns the hash of an address that takes the lessons that are done to another site, because
 * what a browser stores stays with its site. Nothing uses it before Learn moves.
 */
export function exportProgress(): string {
    const { done, at } = read()
    return HASH_START + toBase64Url(new TextEncoder().encode(JSON.stringify({ done, at })))
}

/**
 * Adds the lessons in the hash of an address to those that are done here.
 *
 * Anybody can write such an address. This takes only lessons that exist and days that have
 * been, and changes nothing that is stored here. But it can mark lessons as done that the reader
 * has not done, so the page that will use this has to ask first.
 *
 * @returns Whether the hash could be read.
 */
export function importProgress(hash: string): boolean {
    if (hash.length > MAX_HASH_LENGTH || !hash.startsWith(HASH_START)) return false
    try {
        const bytes = fromBase64Url(hash.slice(HASH_START.length))
        const content = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
        if (!Array.isArray(content.done)) return false
        const known = lessons.map(({ id }) => id).filter((id) => content.done.includes(id))
        const { done, at } = readDone(known, content.at)
        const days = Object.entries(at).filter(([, day]) => day <= today())
        const here = read()
        change({
            done: [...new Set([...here.done, ...done])],
            at: { ...Object.fromEntries(days), ...here.at },
        })
        return true
    } catch {
        return false
    }
}
