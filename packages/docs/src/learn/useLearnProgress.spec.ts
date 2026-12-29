import { beforeEach, describe, expect, it, vi } from 'vitest'

import { exportProgress, importProgress, useLearnProgress } from './useLearnProgress'
import { toBase64Url } from './base64Url'
import { lessons, lessonsOf, tracks } from '@/data/learn'

const KEY = 'buefy-learn'

// The one of jsdom gives way to the one of Node, which is off
const stored = new Map<string, string>()
const localStorage = {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
    removeItem: (key: string) => void stored.delete(key),
}
vi.stubGlobal('localStorage', localStorage)

describe('useLearnProgress', () => {
    beforeEach(() => stored.clear())

    it('stores a lesson once', () => {
        const { finish, isDone } = useLearnProgress()
        finish('a/one')
        finish('a/one')
        expect(isDone('a/one')).toBe(true)
        expect(JSON.parse(localStorage.getItem(KEY)!)).toMatchObject({ v: 1, done: ['a/one'] })
    })

    it('keeps what another tab has stored since', () => {
        const { finish } = useLearnProgress()
        localStorage.setItem(KEY, '{"v":1,"done":["a/two"],"explorer":true}')
        finish('a/one')
        expect(JSON.parse(localStorage.getItem(KEY)!)).toMatchObject({
            done: ['a/two', 'a/one'],
            explorer: true,
        })
    })

    it.each(['', 'x', 'null', '[]', '{"v":2,"done":["a"]}', '{"v":1,"done":"a"}'])(
        'takes %j as nothing stored',
        (text) => {
            localStorage.setItem(KEY, text)
            expect(useLearnProgress().progress.value.done).toEqual([])
        },
    )

    it('forgets, and brings back', () => {
        const { finish, forget, progress } = useLearnProgress()
        finish('a/one')
        const undo = forget()
        expect(localStorage.getItem(KEY)).toBeNull()
        expect(progress.value.done).toEqual([])
        undo()
        expect(progress.value.done).toEqual(['a/one'])
    })

    it('stores the day on which a lesson was done first', () => {
        vi.useFakeTimers({ toFake: ['Date'] })
        const { finish, forget, progress } = useLearnProgress()
        // As the reader's clock says it, also when it is another day in London
        vi.setSystemTime(new Date(2026, 11, 27, 0, 30))
        finish('a/one')
        vi.setSystemTime(new Date(2026, 11, 28, 23, 30))
        finish('a/one')
        finish('a/two')
        vi.useRealTimers()
        const at = { 'a/one': '2026-12-27', 'a/two': '2026-12-28' }
        expect(JSON.parse(localStorage.getItem(KEY)!)).toMatchObject({ at })
        const undo = forget()
        expect(progress.value.at).toEqual({})
        undo()
        expect(progress.value.at).toEqual(at)
    })

    it.each([undefined, null, 3, [], { a: '2026-02-30', b: '2026-13-01', c: 'x', d: 1 }])(
        'reads a lesson as done with %j for its day',
        (at) => {
            const done = ['a', 'b', 'c', 'd']
            localStorage.setItem(KEY, JSON.stringify({ v: 1, done, at }))
            const { value } = useLearnProgress().progress
            expect(value).toMatchObject({ done, at: {} })
            expect(value.at).toEqual({})
        },
    )

    it('stores a name, and forgets it with the rest', () => {
        const { finish, setName, forget, progress } = useLearnProgress()
        finish('a/one')
        setName('Ada')
        expect(JSON.parse(localStorage.getItem(KEY)!)).toMatchObject({
            done: ['a/one'],
            name: 'Ada',
        })
        const undo = forget()
        expect(progress.value.name).toBeUndefined()
        expect(localStorage.getItem(KEY)).toBeNull()
        undo()
        expect(progress.value.name).toBe('Ada')
        setName(undefined)
        expect(localStorage.getItem(KEY)).not.toContain('name')
    })

    it('knows when a track is done', () => {
        const [track] = tracks
        const [last, ...others] = lessonsOf(track)
            .map(({ id }) => id)
            .reverse()
        const { finish, isTrackDone } = useLearnProgress()
        expect(isTrackDone(track)).toBe(false)
        others.forEach(finish)
        expect(isTrackDone(track)).toBe(false)
        finish(last)
        expect(isTrackDone(track)).toBe(true)
        expect(isTrackDone(tracks[1])).toBe(false)
    })

    it('works while the storage is blocked', () => {
        const spy = vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
            throw new Error('blocked')
        })
        const { finish, isDone, isStored } = useLearnProgress()
        finish('a/one')
        expect(isStored).toBe(false)
        expect(isDone('a/one')).toBe(true)
        spy.mockRestore()
    })
})

describe('importProgress', () => {
    const [one, two, three] = lessons.map(({ id }) => id)
    const store = (progress: object) =>
        localStorage.setItem(KEY, JSON.stringify({ v: 1, ...progress }))
    const read = () => JSON.parse(localStorage.getItem(KEY)!)
    const hashOf = (content: unknown) =>
        '#progress=1.' + toBase64Url(new TextEncoder().encode(JSON.stringify(content)))

    beforeEach(() => stored.clear())

    it('brings what was exported to an empty browser', () => {
        store({ done: [one, two], at: { [one]: '2026-12-01' } })
        const hash = exportProgress()
        expect(hash).toMatch(/^#progress=1\.[\w-]+$/)
        stored.clear()
        expect(importProgress(hash)).toBe(true)
        expect(read()).toMatchObject({ done: [one, two], at: { [one]: '2026-12-01' } })
    })

    it('leaves the name in this browser', () => {
        store({ done: [one], name: 'Ada' })
        const text = Buffer.from(exportProgress().split('.')[1], 'base64url').toString()
        expect(text).toContain(one)
        expect(text).not.toMatch(/name|Ada/)
        importProgress(hashOf({ done: [two], name: 'Eve' }))
        expect(read()).toMatchObject({ done: [one, two], name: 'Ada' })
    })

    it('keeps everything that is here', () => {
        store({ done: ['old/one', one], at: { [one]: '2026-12-05' }, explorer: true })
        importProgress(
            hashOf({ done: [one, two], at: { [one]: '2026-12-01', [two]: '2026-12-02' } }),
        )
        expect(read()).toMatchObject({
            done: ['old/one', one, two],
            at: { [one]: '2026-12-05', [two]: '2026-12-02' },
            explorer: true,
        })
    })

    it('takes only lessons that exist, and days that have been', () => {
        const at = { [one]: '9999-01-01', [two]: '<b>', [three]: '2026-12-01', x: '2026-12-01' }
        const done = [one, one, two, 'x', '__proto__', 'constructor', 7, null, { id: three }]
        importProgress(hashOf({ done, at, explorer: true, __proto__: null }))
        expect(read()).toEqual({ v: 1, done: [one, two], at: {} })
    })

    it.each([
        '',
        '#progress=',
        '#progress=1.',
        '#progress=1.%%',
        '#progress=1.e30x',
        '#progress=2.' + hashOf({ done: [one] }).slice(12),
        '#code=1.' + hashOf({ done: [one] }).slice(12),
        hashOf(null),
        hashOf([]),
        hashOf({ done: one }),
        hashOf({ done: [one], more: 'x'.repeat(64 * 1024) }),
    ])('changes nothing for %.30s', (hash) => {
        store({ done: [two] })
        expect(importProgress(hash)).toBe(false)
        expect(read()).toEqual({ v: 1, done: [two] })
    })
})
