// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { fetchImage, isUsable, loadSupporters } from './load'
import { classify, fetchSupporters } from './openCollective'
import type { Supporters } from './types'

const SPONSOR = 91634
const BACKER = 91633

function order(slug: string, overrides: Record<string, unknown> = {}, account = {}) {
    return {
        status: 'ACTIVE',
        frequency: 'MONTHLY',
        tier: { legacyId: BACKER } as { legacyId: number } | null,
        fromAccount: {
            slug,
            name: `Name of ${slug}`,
            isIncognito: false,
            imageUrl: null,
            ...account,
        },
        ...overrides,
    }
}
const sponsor = (slug: string, overrides = {}) =>
    order(slug, { tier: { legacyId: SPONSOR }, ...overrides })
const donation = (slug: string, account = {}) =>
    order(slug, { status: 'PAID', frequency: 'ONETIME', tier: null }, account)

const tiers = [
    { legacyId: BACKER, minimumAmount: { valueInCents: 500, currency: 'USD' } },
    { legacyId: SPONSOR, minimumAmount: { valueInCents: 10000, currency: 'USD' } },
]
const answer = (nodes: unknown[], totalCount = nodes.length) => ({
    data: { collective: { tiers: { nodes: tiers } }, orders: { totalCount, nodes } },
})
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

const published = (daysAgo = 1): Supporters => ({
    fetchedAt: new Date(Date.now() - daysAgo * 86_400_000).toISOString(),
    minimums: { backer: 5, sponsor: 100 },
    sponsors: [{ name: 'Acme', url: 'https://opencollective.com/acme', image: null }],
    backers: [],
    oneTime: [],
})

const fetchMock = vi.fn<typeof fetch>()
const warn = vi.fn()

/** Answers API and buefy.org requests separately. */
function respond(api: () => Response, site: () => Response = () => new Response('<html>')) {
    fetchMock.mockImplementation(async (url) =>
        String(url).startsWith('https://buefy.org/') ? site() : api(),
    )
}

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
    vi.unstubAllGlobals()
    fetchMock.mockReset()
    warn.mockReset()
})

const names = (list: { name: string }[]) => list.map(({ name }) => name.replace('Name of ', ''))

describe('classify', () => {
    it('groups by tier, status and frequency', () => {
        const groups = classify([sponsor('acme'), order('ana'), donation('bo')])
        expect(names(groups.sponsors)).toEqual(['acme'])
        expect(names(groups.backers)).toEqual(['ana'])
        expect(names(groups.oneTime)).toEqual(['bo'])
    })

    it('does not make a one-time donor a sponsor, even in the sponsor tier', () => {
        const groups = classify([sponsor('acme', { status: 'PAID', frequency: 'ONETIME' })])
        expect(groups.sponsors).toEqual([])
        expect(names(groups.oneTime)).toEqual(['acme'])
    })

    it.each(['CANCELLED', 'EXPIRED', 'PAUSED', 'ERROR'])('leaves out %s sponsorships', (status) => {
        expect(classify([sponsor('acme', { status })])).toEqual({
            sponsors: [],
            backers: [],
            oneTime: [],
        })
    })

    it('lists each account once, in its highest group', () => {
        const groups = classify([donation('acme'), order('acme'), sponsor('acme'), sponsor('acme')])
        expect(names(groups.sponsors)).toEqual(['acme'])
        expect(groups.backers).toEqual([])
        expect(groups.oneTime).toEqual([])
    })

    it('leaves out anonymous contributions', () => {
        const groups = classify([
            donation('incognito-1', { isIncognito: true }),
            donation('guest-1', { name: 'Guest' }),
            donation('guest-2', { name: null }),
            { ...donation('x'), fromAccount: null },
        ])
        expect(groups.oneTime).toEqual([])
    })

    it('does not link guests, who have no real profile', () => {
        const { oneTime } = classify([donation('guest-1', { name: 'Ana' }), donation('bo')])
        expect(oneTime.map(({ url }) => url)).toEqual([null, 'https://opencollective.com/bo'])
    })
})

describe('fetchSupporters', () => {
    it('reads the tier minimums', async () => {
        respond(() => json(answer([])))
        expect((await fetchSupporters()).minimums).toEqual({ backer: 5, sponsor: 100 })
    })

    it('reads every page', async () => {
        const first = Array.from({ length: 100 }, (_, i) => order(`a${i}`))
        const pages = [answer(first, 101), answer([order('last')], 101)]
        respond(() => json(pages.shift()))
        expect((await fetchSupporters()).backers).toHaveLength(101)
        const offsets = fetchMock.mock.calls.map(
            ([, init]) => JSON.parse(init!.body as string).variables.offset,
        )
        expect(offsets).toEqual([0, 100])
    })

    it('retries once', async () => {
        const answers = [json({}, 502), json(answer([order('ana')]))]
        respond(() => answers.shift()!)
        expect((await fetchSupporters()).backers).toHaveLength(1)
    })

    it.each([
        ['errors next to data', { ...answer([]), errors: [{ message: 'x' }] }],
        ['no data', { data: null }],
        ['missing orders', answer([order('ana')], 2)],
        ['an order without a status', answer([order('ana', { status: undefined })])],
        ['an account without isIncognito', answer([order('a', {}, { isIncognito: undefined })])],
        ['a missing tier', { data: { ...answer([]).data, collective: { tiers: { nodes: [] } } } }],
    ])('rejects an answer with %s', async (_, body) => {
        const pages = [body, answer([], 2)]
        respond(() => json(pages.shift() ?? answer([], 2)))
        await expect(fetchSupporters()).rejects.toThrow('Unexpected Open Collective data')
    })
})

describe('loadSupporters', () => {
    it('returns empty lists when the API confirms there is nobody', async () => {
        respond(() => json(answer([])))
        expect(await loadSupporters(warn)).toMatchObject({ sponsors: [], backers: [], oneTime: [] })
        expect(warn).not.toHaveBeenCalled()
    })

    it.each([
        ['fails', () => json({}, 500)],
        ['is rate limited', () => json({}, 429)],
        ['sends something else', () => new Response('<html>')],
        [
            'times out',
            () => {
                throw new DOMException('timeout', 'TimeoutError')
            },
        ],
    ])('uses the published copy when the API %s', async (_, api) => {
        const copy = published()
        respond(api, () => json(copy))
        expect(await loadSupporters(warn)).toEqual(copy)
        expect(warn).toHaveBeenCalled()
    })

    it.each([
        ['is missing', () => new Response('<html>')],
        ['is too old', () => json(published(51))],
        ['is incomplete', () => json({ ...published(), backers: undefined })],
    ])('returns null, not empty lists, when the copy %s', async (_, site) => {
        respond(() => json({}, 500), site)
        expect(await loadSupporters(warn)).toBeNull()
    })
})

describe('isUsable', () => {
    it('accepts a copy from before two missed refreshes', () => {
        expect(isUsable(published(48))).toBe(true)
    })

    it('rejects links that leave Open Collective', () => {
        const data = published()
        data.sponsors[0].url = 'javascript:alert(1)'
        expect(isUsable(data)).toBe(false)
    })
})

describe('fetchImage', () => {
    const url = 'https://images.opencollective.com/acme/logo/160.png'
    const image = (type: string, size = 10) =>
        new Response(new Uint8Array(size), { headers: { 'content-type': type } })

    it('downloads an image', async () => {
        fetchMock.mockResolvedValue(image('image/png'))
        expect(await fetchImage(url, warn)).toMatchObject({ extension: 'png' })
    })

    it.each([
        ['SVG files', () => image('image/svg+xml')],
        ['large files', () => image('image/png', 200_001)],
        ['missing files', () => new Response('Not found', { status: 404 })],
    ])('skips %s', async (_, response) => {
        fetchMock.mockImplementation(async () => response())
        expect(await fetchImage(url, warn)).toBeNull()
        expect(warn).toHaveBeenCalledOnce()
    })

    it('retries once', async () => {
        fetchMock.mockRejectedValueOnce(new Error('reset')).mockResolvedValue(image('image/png'))
        expect(await fetchImage(url, warn)).not.toBeNull()
        expect(warn).not.toHaveBeenCalled()
    })

    it('only contacts the Open Collective image server', async () => {
        expect(await fetchImage('https://example.com/a.png', warn)).toBeNull()
        expect(await fetchImage(null, warn)).toBeNull()
        expect(fetchMock).not.toHaveBeenCalled()
    })
})
