import { afterEach, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const entry = (id: string, version: string, path: string, tags: string[] = []) => ({
    id,
    version,
    path,
    tags,
    pages: ['/', '/documentation/start'],
})
const site = (next = '3.5.0-dev') => [
    entry('next', next, '/next/'),
    entry('3.4', '3.4.0', '/v3.4/', ['latest']),
    entry('3.3', '3.3.3', '/', ['stable']),
    entry('3.2', '3.2.0', '/v3.2/'),
]

/** The note in the docs that are served from `base`. */
async function noteAt(base: string, versions: ReturnType<typeof site> | null = site()) {
    vi.resetModules()
    vi.stubEnv('BASE_URL', base)
    vi.stubGlobal('fetch', async () =>
        versions
            ? new Response(JSON.stringify({ latest: '3.4', root: '3.3', versions, external: [] }))
            : new Response('', { status: 404 }),
    )
    vi.doMock('vue-router', () => ({
        useRoute: () => ({ path: '/documentation/start', hash: '' }),
    }))
    const { default: InstalledVersion } = await import('./InstalledVersion.vue')
    const wrapper = mount(InstalledVersion)
    await flushPromises()
    if (!wrapper.find('p').exists()) return null
    return [wrapper.get('p').text(), wrapper.get('a').attributes('href')]
}

afterEach(() => {
    vi.doUnmock('vue-router')
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
})

const link = '/v3.4/documentation/start'

it.each([
    ['the root', '/', '3.3.3'],
    ['an archive', '/v3.2/', '3.2.0'],
    ['the docs of `main`', '/next/', 'the next release, 3.5.0'],
])('says what the command installs in %s', async (_, base, described) => {
    expect(await noteAt(base)).toEqual([
        `Installs 3.4.0. These docs describe ${described}. Docs of 3.4.0`,
        link,
    ])
})

it('names a release candidate, which the command does not install', async () => {
    expect(await noteAt('/next/', site('3.5.0-rc.1'))).toEqual([
        'Installs 3.4.0. These docs describe 3.5.0-rc.1. Docs of 3.4.0',
        link,
    ])
})

it('says nothing in the docs of the latest release', async () => {
    expect(await noteAt('/v3.4/')).toBeNull()
    const both = [entry('3.4', '3.4.0', '/', ['latest', 'stable'])]
    expect(await noteAt('/', both)).toBeNull()
})

it('says nothing when it can not know', async () => {
    expect(await noteAt('/', null)).toBeNull()
    expect(await noteAt('/', [entry('3.3', '3.3.3', '/')])).toBeNull()
})
