import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount, RouterLinkStub } from '@vue/test-utils'

import type { Announcement } from '@/data/announcement'

const KEY = 'buefy:announcement:developer-survey-2027:dismissed'
const DURING = '2027-01-10T12:00:00Z'

// Not every supported Node version gives jsdom a working `localStorage`
const stored = new Map<string, string>()
const storage = {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
}

/** Loads the site afresh, like opening a page: only what is stored carries over. */
async function openSite(changes: Partial<Announcement> = {}) {
    vi.resetModules()
    vi.doUnmock('@/data/announcement')
    const { default: original } = await import('@/data/announcement')
    vi.doMock('@/data/announcement', () => ({ default: { ...original, ...changes } }))
    const { default: SiteAnnouncement } = await import('./SiteAnnouncement.vue')
    const { default: TheFooter } = await import('./TheFooter.vue')

    const options = { attachTo: document.body, global: { stubs: { RouterLink: RouterLinkStub } } }
    const openBar = () => mount(SiteAnnouncement, options)
    const bar = openBar()
    const footer = mount(TheFooter, options)
    return {
        bar,
        openBar,
        isBarShown: () => bar.find('section').exists(),
        isFooterLinkShown: () => footer.text().includes('2027 Developer Survey'),
        community: footer.get('nav[aria-label="Community navigation"]'),
    }
}

enableAutoUnmount(afterEach)

// The first import compiles the whole library, which can take longer than a test may on a
// busy machine
beforeAll(async () => {
    await import('./TheFooter.vue')
}, 60_000)

beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(DURING)
    stored.clear()
    vi.stubGlobal('localStorage', storage)
})

afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.doUnmock('@/data/announcement')
    document.body.innerHTML = ''
})

describe('Site announcement', () => {
    it('shows the survey to a first-time visitor', async () => {
        const { bar } = await openSite()
        expect(bar.get('section').attributes('aria-label')).toBe('Announcement')
        expect(bar.get('p').text()).toBe(
            'Help shape Buefy in 2027. Take our 5-minute developer survey.',
        )
        const link = bar.get('a')
        expect(link.text()).toMatch(/^Take the survey\s+\(opens in a new tab\)$/)
        expect(link.attributes()).toMatchObject({
            href: 'https://forms.cloud.microsoft/r/39Rr3JSnse',
            target: '_blank',
            rel: 'noopener noreferrer',
        })
        expect(bar.get('button').attributes()).toMatchObject({
            type: 'button',
            'aria-label': 'Dismiss developer survey announcement',
        })
    })

    it('links to the survey directly below GitHub Discussions in the footer', async () => {
        const { community } = await openSite()
        const links = community.findAll('a')
        const index = links.findIndex((link) => link.text() === 'GitHub Discussions')
        expect(links[index + 1].text()).toBe('2027 Developer Survey')
        expect(links[index + 1].attributes()).toMatchObject({
            href: 'https://forms.cloud.microsoft/r/39Rr3JSnse',
            target: '_blank',
            rel: 'noopener noreferrer',
        })
    })

    it.each([
        ['2026-12-23T23:59:59.999Z', false],
        ['2026-12-24T00:00:00.000Z', true],
        ['2027-01-31T23:59:59.999Z', true],
        ['2027-02-01T00:00:00.000Z', false],
    ])('at %s, shown is %s', async (time, shown) => {
        vi.setSystemTime(time)
        const { isBarShown, isFooterLinkShown } = await openSite()
        expect(isBarShown()).toBe(shown)
        expect(isFooterLinkShown()).toBe(shown)
    })

    it('starts and ends on a page that stays open', async () => {
        vi.setSystemTime('2026-12-23T23:59:00Z')
        const { isBarShown, isFooterLinkShown } = await openSite()
        await vi.advanceTimersByTimeAsync(59_999)
        expect(isBarShown()).toBe(false)
        await vi.advanceTimersByTimeAsync(1)
        expect(isBarShown()).toBe(true)

        // 39 days, longer than a single browser timer can wait
        await vi.advanceTimersByTimeAsync(39 * 24 * 60 * 60 * 1000 - 1)
        expect(isBarShown()).toBe(true)
        expect(isFooterLinkShown()).toBe(true)
        await vi.advanceTimersByTimeAsync(1)
        expect(isBarShown()).toBe(false)
        expect(isFooterLinkShown()).toBe(false)
        expect(vi.getTimerCount()).toBe(0)
    })

    it('never sets a timer longer than browsers support', async () => {
        vi.setSystemTime('2026-12-24T00:00:00Z')
        const setTimeout = vi.spyOn(globalThis, 'setTimeout')
        await openSite()
        const waits = setTimeout.mock.calls.map(([, wait]) => wait ?? 0)
        expect(waits.length).toBeGreaterThan(0)
        expect(Math.max(...waits)).toBeLessThan(2 ** 31)
    })

    it('ends when the visitor returns after the computer slept', async () => {
        const { bar, isBarShown, isFooterLinkShown } = await openSite()
        vi.setSystemTime('2027-02-02T00:00:00Z')
        document.dispatchEvent(new Event('visibilitychange'))
        await bar.vm.$nextTick()
        expect(isBarShown()).toBe(false)
        expect(isFooterLinkShown()).toBe(false)
    })

    it('can be turned off', async () => {
        const { isBarShown, isFooterLinkShown } = await openSite({ enabled: false })
        expect(isBarShown()).toBe(false)
        expect(isFooterLinkShown()).toBe(false)
        expect(vi.getTimerCount()).toBe(0)
    })

    it('stays dismissed on other pages and later visits, and keeps the footer link', async () => {
        const site = await openSite()
        await site.bar.get('button').trigger('click')
        expect(site.isBarShown()).toBe(false)
        expect(site.isFooterLinkShown()).toBe(true)
        expect(site.openBar().find('section').exists()).toBe(false)
        expect([...stored]).toEqual([[KEY, 'true']])

        const laterVisit = await openSite()
        expect(laterVisit.isBarShown()).toBe(false)
        expect(laterVisit.isFooterLinkShown()).toBe(true)
    })

    it('shows a new announcement to someone who dismissed an older one', async () => {
        stored.set(KEY, 'true')
        expect((await openSite()).isBarShown()).toBe(false)
        expect((await openSite({ id: 'something-new' })).isBarShown()).toBe(true)
    })

    it('does not count opening the survey as a dismissal', async () => {
        const { bar, isBarShown } = await openSite()
        await bar.get('a').trigger('click')
        expect(isBarShown()).toBe(true)
        expect(stored.size).toBe(0)
    })

    it('stays dismissed until a reload when storage is blocked', async () => {
        const blocked = () => {
            throw new DOMException('blocked', 'SecurityError')
        }
        vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked })
        const { bar, openBar, isBarShown } = await openSite()
        expect(isBarShown()).toBe(true)
        await bar.get('button').trigger('click')
        expect(isBarShown()).toBe(false)
        expect(openBar().find('section').exists()).toBe(false)
    })

    it('moves focus to the navbar only after a dismissal', async () => {
        document.body.innerHTML = '<nav class="docs-navbar"><a href="/">Buefy</a></nav>'
        const { bar } = await openSite()
        expect(document.activeElement).toBe(document.body)
        await bar.get('button').trigger('click')
        expect(document.activeElement?.textContent).toBe('Buefy')
    })

    it('cleans up its timer and listener', async () => {
        const { bar, openBar } = await openSite()
        const timers = vi.getTimerCount()
        const remove = vi.spyOn(document, 'removeEventListener')
        openBar().unmount()
        expect(vi.getTimerCount()).toBe(timers)
        expect(remove).toHaveBeenCalledWith('visibilitychange', expect.any(Function))
        expect(bar.exists()).toBe(true)
    })
})
