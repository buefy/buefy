import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'

import type { Supporters } from '@/supporters/types'

const NOW = Date.parse('2027-01-20T00:00:00Z')
const list = (fetchedAt: string, image: string | null = null): Supporters => ({
    fetchedAt,
    minimums: { backer: 5, sponsor: 100 },
    sponsors: [{ name: 'Acme', url: 'https://opencollective.com/acme', image }],
    backers: [],
    oneTime: [],
})
const builtIn = list('2027-01-08T00:00:00Z', '/assets/supporter-old.png')

async function load(published: unknown) {
    vi.resetModules()
    vi.useFakeTimers({ now: NOW, toFake: ['Date'] })
    vi.doMock('@/data/supporters', () => ({ default: builtIn }))
    const fetch = vi.fn(async () => new Response(JSON.stringify(published)))
    vi.stubGlobal('fetch', fetch)
    const { useSupporters } = await import('./useSupporters')
    const supporters = useSupporters()
    const first = supporters.value
    await flushPromises()
    return { supporters, first, fetch }
}

afterEach(() => {
    vi.doUnmock('@/data/supporters')
    vi.unstubAllGlobals()
    vi.useRealTimers()
})

describe('useSupporters', () => {
    it('shows the built-in list at once, then the newer one from the root of the site', async () => {
        const newer = list('2027-01-15T00:00:00Z', '/next/assets/supporter-new.png')
        const { supporters, first, fetch } = await load(newer)
        expect(first).toEqual(builtIn)
        expect(fetch).toHaveBeenCalledWith('/supporters.live.json')
        expect(supporters.value).toEqual(newer)
    })

    it.each([
        ['is older than the built-in one', list('2027-01-01T00:00:00Z')],
        ['is too old to trust', list('2026-10-01T00:00:00Z')],
        ['has a picture from another site', list('2027-01-15T00:00:00Z', 'https://x.test/a.png')],
        ['has a picture from another site', list('2027-01-15T00:00:00Z', '//x.test/a.png')],
        ['is not a list', { fetchedAt: '2027-01-15T00:00:00Z' }],
    ])('keeps the built-in list when the other one %s', async (_, published) => {
        const { supporters } = await load(published)
        expect(supporters.value).toEqual(builtIn)
    })

    it('keeps the built-in list when the file is missing', async () => {
        vi.resetModules()
        vi.doMock('@/data/supporters', () => ({ default: builtIn }))
        vi.stubGlobal('fetch', async () => new Response('<!doctype html>', { status: 404 }))
        const { useSupporters } = await import('./useSupporters')
        const supporters = useSupporters()
        await flushPromises()
        expect(supporters.value).toEqual(builtIn)
    })
})
