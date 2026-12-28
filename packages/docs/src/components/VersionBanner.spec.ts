import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const entry = (id: string, path = `/v${id}/`) => ({
    id,
    version: `${id}.1`,
    path,
    tags: [],
    pages: ['/documentation/table'],
})
const manifest = {
    latest: '3.5',
    root: '3.4',
    versions: [entry('next', '/next/'), entry('3.5'), entry('3.4', '/'), entry('3.3')],
    external: [],
}

async function bannerAt(base: string) {
    vi.resetModules()
    vi.stubEnv('BASE_URL', base)
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify(manifest)))
    vi.doMock('vue-router', () => ({
        useRoute: () => ({ path: '/documentation/table', hash: '' }),
    }))
    const { default: VersionBanner } = await import('./VersionBanner.vue')
    const banner = mount(VersionBanner)
    await flushPromises()
    return banner
}

// the first import compiles the whole library, which can take longer than a test may
beforeAll(() => import('./VersionBanner.vue'), 60_000)

afterEach(() => {
    vi.doUnmock('vue-router')
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
})

describe('VersionBanner', () => {
    it('sends readers of docs older than the stable release to the same page there', async () => {
        const banner = await bannerAt('/v3.3/')
        expect(banner.text()).toContain(
            'These are the docs of Buefy 3.3. The stable release is 3.4.',
        )
        expect(banner.get('a').attributes('href')).toBe('/documentation/table')
    })

    it.each(['/', '/v3.5/'])('says nothing at %s, which is stable or newer', async (base) => {
        expect((await bannerAt(base)).find('.version-banner').exists()).toBe(false)
    })

    it('says that the docs of `main` are ahead of the releases', async () => {
        expect((await bannerAt('/next/')).text()).toContain('follow the next release')
    })
})
