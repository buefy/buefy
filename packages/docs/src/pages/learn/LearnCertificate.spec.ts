import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { lessons, lessonsOf, mainTracks, tracks } from '@/data/learn'
import { buildCertificate } from '@/learn/certificate'
import type { Certificate } from '@/learn/certificate'
import { createCertificatePng } from '@/learn/certificatePng'
import { createMemoryHistory, createRouter } from 'vue-router'
import LearnCertificate from './LearnCertificate.vue'

// The picture needs a layout. A browser test covers it.
vi.mock('@/learn/certificate', async (load) => ({ ...(await load()), buildCertificate: vi.fn() }))
vi.mock('@/learn/certificatePng', () => ({
    createCertificatePng: vi.fn(async () => new Blob(['x'.repeat(2000)])),
    loadFiles: vi.fn(),
}))
enableAutoUnmount(afterEach)

const PAGE = 'learn/certificate'
const KEY = 'buefy-learn'
const stored = new Map<string, string>()
vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
    removeItem: (key: string) => void stored.delete(key),
})

const ids = (items: { id: string }[]) => items.map(({ id }) => id)
const [first, second] = tracks.filter(({ ready }) => ready)

async function mountPage(done: string[], query = '', more = {}) {
    stored.set(KEY, JSON.stringify({ v: 1, done, ...more }))
    const router = createRouter({
        history: createMemoryHistory(),
        routes: ['learn', PAGE].map((name) => ({ name, path: `/${name}`, component: {} })),
    })
    await router.push(`/${PAGE}${query}`)
    const wrapper = mount(LearnCertificate, { global: { plugins: [router] } })
    await flushPromises()
    return wrapper
}
const shown = () => vi.mocked(buildCertificate).mock.lastCall![1] as Certificate
const read = () => JSON.parse(stored.get(KEY)!)

describe('LearnCertificate', () => {
    beforeEach(() => {
        stored.clear()
        vi.mocked(buildCertificate).mockClear()
        vi.mocked(createCertificatePng).mockClear()
    })
    afterEach(() => {
        vi.useRealTimers()
        vi.restoreAllMocks()
        Reflect.deleteProperty(document, 'fonts')
        Reflect.deleteProperty(navigator, 'share')
        Reflect.deleteProperty(navigator, 'canShare')
    })

    it('says that it proves nothing', async () => {
        const wrapper = await mountPage(ids(lessonsOf(first)))
        const note = wrapper.get('.certificate-note').text().replace(/\s+/g, ' ')
        expect(note).toContain('You ticked the checks of each lesson yourself')
        expect(note).toContain('nobody can look one up')
        expect(note).toContain('It is not an exam and not a qualification.')
    })

    it('has nothing to show before a track is done', async () => {
        const wrapper = await mountPage(ids(lessonsOf(first)).slice(1), `?track=${first.id}`)
        const { length } = lessonsOf(first)
        expect(wrapper.text()).toContain('Nothing to show yet')
        expect(wrapper.text()).toContain(`${length - 1} of ${length} lessons`)
        expect(wrapper.find('form').exists()).toBe(false)
        expect(buildCertificate).not.toHaveBeenCalled()
    })

    it('shows the track in the address, if it is done', async () => {
        await mountPage(ids(lessons), `?track=${second.id}`)
        expect(shown().track).toBe(second.title)
        await mountPage(ids(lessonsOf(first)), `?track=${second.id}`)
        expect(shown().track).toBe(first.title)
        await mountPage(ids(lessonsOf(first)), '?track=all')
        expect(shown().track).toBe(first.title)
    })

    it('offers all of Learn once everything is done', async () => {
        const wrapper = await mountPage(ids(lessonsOf(first)))
        expect(wrapper.text()).not.toContain('All of Learn')
        expect(wrapper.text()).toContain(`Not finished yet: ${second.title} (0 of`)
        expect((await mountPage(ids(lessons))).text()).toContain('All of Learn')
        await mountPage(ids(lessons), '?track=all')
        // A side path has a certificate of its own only
        const { length } = mainTracks.flatMap(lessonsOf)
        expect(shown()).toMatchObject({ track: undefined, lessonCount: length })
        const areas = new Set(mainTracks.map(({ area }) => area))
        expect(shown().content).toHaveProperty('areas.length', areas.size)
    })

    it('shows the day of the last lesson', async () => {
        const at = Object.fromEntries(ids(lessonsOf(first)).map((id) => [id, '2026-12-01']))
        at[lessonsOf(first)[1].id] = '2026-12-24'
        await mountPage(ids(lessonsOf(first)), '', { at })
        expect(shown().date).toBe('24 December 2026')
    })

    it('takes a lesson without a day as done today', async () => {
        vi.useFakeTimers({ toFake: ['Date'], now: new Date(2027, 1, 3, 12) })
        const [{ id }, ...others] = lessonsOf(first)
        const at = Object.fromEntries(ids(others).map((id) => [id, '2026-12-01']))
        await mountPage([id, ...ids(others)], '', { at })
        expect(shown().date).toBe('3 February 2027')
    })

    it('stores the name only while the box is ticked', async () => {
        const wrapper = await mountPage(ids(lessonsOf(first)))
        await wrapper.get('#certificate-name').setValue(' Ada ')
        await flushPromises()
        expect(shown().name).toBe(' Ada ')
        expect(stored.get(KEY)).not.toContain('Ada')
        const box = wrapper.get('input[type="checkbox"]')
        await box.setValue(true)
        expect(read().name).toBe('Ada')
        await box.setValue(false)
        expect(read()).not.toHaveProperty('name')
        expect(read().done).toEqual(ids(lessonsOf(first)))
    })

    it('takes the name from the storage, never from the address', async () => {
        await mountPage(ids(lessonsOf(first)), '?name=Eve')
        expect(shown().name).toBe('')
        await mountPage(ids(lessonsOf(first)), '?name=Eve', { name: 'Ada' })
        expect(shown().name).toBe('Ada')
    })

    it.each([5, true, null, ['Eve'], { toString: 'Eve' }])(
        'ignores a stored name that is no text: %j',
        async (name) => {
            const wrapper = await mountPage(ids(lessonsOf(first)), '', { name })
            expect(shown().name).toBe('')
            expect(wrapper.get<HTMLInputElement>('#certificate-name').element.value).toBe('')
        },
    )

    it('takes no file from another site', async () => {
        await mountPage(ids(lessonsOf(first)))
        Object.assign(SVGElement.prototype, { getComputedTextLength: () => 100 })
        const { buildCertificate: build } =
            await vi.importActual<typeof import('@/learn/certificate')>('@/learn/certificate')
        const [, ...args] = vi.mocked(buildCertificate).mock.lastCall!
        const svg = build(document.createElement('div'), ...args)
        const addresses = [...svg.querySelectorAll('*')].flatMap((element) =>
            [...element.attributes]
                .filter(({ localName }) => ['href', 'src'].includes(localName))
                .map(({ value }) => new URL(value, location.href)),
        )
        expect(addresses).toHaveLength(1)
        for (const { protocol, origin } of addresses) {
            expect(protocol === 'data:' || origin === location.origin).toBe(true)
        }
        expect(svg.outerHTML).not.toMatch(/url\(|@import/)
    })

    const click = async (wrapper: Awaited<ReturnType<typeof mountPage>>, label: string) => {
        const button = wrapper.findAll('button').find((button) => button.text() === label)!
        await button.trigger('click')
        await vi.advanceTimersByTimeAsync(0)
    }
    const statusOf = (wrapper: Awaited<ReturnType<typeof mountPage>>) =>
        wrapper.get('form [role="status"]').text()

    it('saves a file, and gives its memory back', async () => {
        const wrapper = await mountPage(ids(lessonsOf(first)))
        vi.useFakeTimers()
        const create = vi.fn(() => 'blob:x')
        const revoke = vi.fn()
        Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke })
        const save = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
        await click(wrapper, 'Download picture')
        expect(save).toHaveBeenCalledOnce()
        expect(save.mock.contexts[0]).toHaveProperty(
            'download',
            `buefy-certificate-${first.id}.png`,
        )
        expect(statusOf(wrapper)).toBe(`Saved buefy-certificate-${first.id}.png (2 kB).`)
        // Safari still needs it
        await vi.advanceTimersByTimeAsync(5000)
        expect(revoke).not.toHaveBeenCalled()
        await vi.advanceTimersByTimeAsync(60_000)
        expect(revoke).toHaveBeenCalledWith('blob:x')
    })

    it.each([
        ['AbortError', 'PNG, 1600 × 900.'],
        ['NotAllowedError', 'Sharing did not work. You can download the picture instead.'],
    ])('says after a share that ends with %s: %s', async (error, message) => {
        const share = vi.fn().mockRejectedValue(new DOMException('', error))
        Object.assign(navigator, { share, canShare: () => true })
        const wrapper = await mountPage(ids(lessonsOf(first)))
        vi.useFakeTimers()
        await click(wrapper, 'Share…')
        expect(share).toHaveBeenCalledOnce()
        expect(statusOf(wrapper)).toBe(message)
    })

    it('does not wait long for a font, and draws again when it is there', async () => {
        vi.useFakeTimers()
        let arrive = () => {}
        const font = new Promise<void>((resolve) => (arrive = resolve))
        Object.assign(document, { fonts: { load: () => font } })
        const stopped = mountPage(ids(lessonsOf(first)))
        await vi.advanceTimersByTimeAsync(1900)
        const wrapper = await stopped
        expect(buildCertificate).not.toHaveBeenCalled()
        await vi.advanceTimersByTimeAsync(200)
        const styleOf = (mock: typeof buildCertificate | typeof createCertificatePng) =>
            vi.mocked<(...args: never[]) => unknown>(mock).mock.lastCall!.at(-1)
        expect(styleOf(buildCertificate)).toMatchObject({ hasSystemFonts: true })
        Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} })
        vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
        await click(wrapper, 'Download picture')
        expect(styleOf(createCertificatePng)).toMatchObject({ hasSystemFonts: true })

        arrive()
        await vi.advanceTimersByTimeAsync(0)
        expect(styleOf(buildCertificate)).toMatchObject({ hasSystemFonts: false })
        await click(wrapper, 'Download picture')
        expect(styleOf(createCertificatePng)).toMatchObject({ hasSystemFonts: false })
    })

    it('saves the name in the form, also right after a key', async () => {
        const wrapper = await mountPage(ids(lessonsOf(first)))
        void wrapper.get('#certificate-name').setValue('Ada')
        Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} })
        vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
        await wrapper.findAll('button')[0].trigger('click')
        await flushPromises()
        expect(vi.mocked(createCertificatePng).mock.lastCall![0].name).toBe('Ada')
    })

    it('prints the light look in place of the dark one', async () => {
        const wrapper = await mountPage(ids(lessonsOf(first)))
        const looks = () => vi.mocked(buildCertificate).mock.calls.map(([, , { look }]) => look)
        for (const [value, expected] of [
            ['light', ['light']],
            ['dark', ['dark', 'light']],
        ] as const) {
            await wrapper.get(`input[value="${value}"]`).setValue()
            await flushPromises()
            vi.mocked(buildCertificate).mockClear()
            await wrapper.get('#certificate-name').setValue(value)
            await flushPromises()
            expect(looks()).toEqual(expected)
            expect(wrapper.find('.certificate-print').exists()).toBe(value === 'dark')
        }
    })
})
