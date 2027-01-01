import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import {
    addLearnLink,
    buildManifest,
    collectVersions,
    headerRules,
    learnFolder,
    learnRedirects,
    minorFile,
    parsePageRedirects,
    redirectRules,
    releasesByMinor,
    ROOT_FILE,
} from './assemble'
import type { ArchiveInfo, ArchiveSource, PackedVersion } from './assemble'
import learnLink from './learnLink.js?raw'
import netlifyToml from '../../netlify.toml?raw'

const FIRST: [number, number] = [3, 1]

/** Releases as `{ '3.3.3': { 'docs-root.tar.gz': '3.3.3', ... } }`: file to the version in it. */
function fakeSource(tags: string[], releases: Record<string, Record<string, string>>) {
    const unpacked: string[] = []
    const logs: string[] = []
    const source: ArchiveSource = {
        listTags: async () => tags,
        has: async (version, file) => file in (releases[version] ?? {}),
        async unpack(version, file, folder): Promise<ArchiveInfo> {
            unpacked.push(`${version} ${file} -> /${folder}`)
            return { version: releases[version][file], pages: ['/'], hasPageFiles: true }
        },
        log: (message) => logs.push(message),
    }
    return { source, unpacked, logs }
}
const packed = (version: string) => {
    const minor = version.split('.').slice(0, 2).join('.')
    return { [version]: { [ROOT_FILE]: version, [minorFile(minor)]: version } }
}

describe('releasesByMinor', () => {
    it('sorts by number, and leaves out prereleases and what came before the first minor', () => {
        const tags = ['v3.9.0', 'v3.10.0', 'v3.10.1', 'v3.11.0-rc.0', 'v3.0.11', 'v0.9.29', 'x']
        expect(releasesByMinor(tags, FIRST)).toEqual([
            ['3.10', ['3.10.1', '3.10.0']],
            ['3.9', ['3.9.0']],
        ])
    })
})

describe('collectVersions', () => {
    it('puts the stable release at the root and every minor in its folder', async () => {
        const { source, unpacked } = fakeSource(['v3.9.0', 'v3.10.0', 'v3.9.1'], {
            ...packed('3.9.0'),
            ...packed('3.9.1'),
            ...packed('3.10.0'),
        })
        const versions = await collectVersions(source, FIRST, '3.9.0')
        expect(versions.map(({ id, version }) => `${id}=${version}`)).toEqual([
            '3.10=3.10.0',
            '3.9=3.9.1',
        ])
        expect(unpacked).toEqual([
            '3.10.0 docs-v3.10.tar.gz -> /v3.10',
            '3.9.1 docs-v3.9.tar.gz -> /v3.9',
            // its newest patch, also when the npm tag is behind
            '3.9.1 docs-root.tar.gz -> /',
        ])
    })

    it('says which releases it skipped', async () => {
        const { source, logs } = fakeSource(['v3.4.0', 'v3.3.3', 'v3.3.2'], packed('3.3.2'))
        const versions = await collectVersions(source, FIRST, '3.3.2')
        expect(versions.map(({ version }) => version)).toEqual(['3.3.2'])
        expect(logs).toEqual([
            'Skipped 3.4.0: the release has no packed docs',
            'Skipped 3.3.3: the release has no packed docs',
        ])
    })

    it.each([
        ['the root file', { [minorFile('3.4')]: '3.4.0' }],
        ['the file of the minor', { [ROOT_FILE]: '3.4.0' }],
    ])('fails when the newest release lacks %s', async (_, files) => {
        const { source, unpacked } = fakeSource(['v3.4.0', 'v3.3.3'], {
            '3.4.0': files,
            ...packed('3.3.3'),
        })
        await expect(collectVersions(source, FIRST, '3.4.0')).rejects.toThrow(/Release 3\.4\.0 has/)
        expect(unpacked).toEqual([])
    })

    it('fails when an older minor is half uploaded', async () => {
        const { source } = fakeSource(['v3.4.0', 'v3.3.3', 'v3.3.2'], {
            ...packed('3.4.0'),
            '3.3.3': { [ROOT_FILE]: '3.3.3' },
            ...packed('3.3.2'),
        })
        await expect(collectVersions(source, FIRST, '3.4.0')).rejects.toThrow(/Release 3\.3\.3 has/)
    })

    it.each([ROOT_FILE, minorFile('3.4')])(
        'fails when %s holds the docs of another version',
        async (file) => {
            const { source } = fakeSource(['v3.4.0'], {
                '3.4.0': { ...packed('3.4.0')['3.4.0'], [file]: '3.4.0-rc.2' },
            })
            await expect(collectVersions(source, FIRST, '3.4.0')).rejects.toThrow(
                `${file} of release 3.4.0 holds the docs of 3.4.0-rc.2`,
            )
        },
    )

    it('fails when the stable release has no file per page', async () => {
        const { source } = fakeSource(['v3.4.0', 'v3.2.0'], {
            ...packed('3.4.0'),
            ...packed('3.2.0'),
        })
        const { unpack } = source
        source.unpack = async (version, ...rest) => ({
            ...(await unpack(version, ...rest)),
            hasPageFiles: version !== '3.2.0',
        })
        await expect(collectVersions(source, FIRST, '3.2.0')).rejects.toThrow(
            "The docs of 3.2 can't be at the root",
        )
        await expect(collectVersions(source, FIRST, '3.4.0')).resolves.toHaveLength(2)
    })

    it('fails when the stable release is not packed', async () => {
        const { source } = fakeSource(['v3.4.0', 'v3.3.3'], packed('3.3.3'))
        await expect(collectVersions(source, FIRST, '3.4.0')).rejects.toThrow(
            'Found no packed docs of 3.4',
        )
    })
})

describe('buildManifest', () => {
    const version = (id: string, patch: string): PackedVersion => ({
        id,
        version: patch,
        pages: ['/'],
        hasPageFiles: true,
    })
    const next = { version: '3.5.0-rc.0', pages: ['/', '/new'] }
    const manifest = (distTags: Record<string, string>) =>
        buildManifest(
            [version('3.4', '3.4.1'), version('3.3', '3.3.3'), version('3.1', '3.1.2')],
            next,
            { stable: '3.3.3', ...distTags },
            [],
        )
    const tags = (distTags: Record<string, string>) =>
        Object.fromEntries(manifest(distTags).versions.map(({ id, tags }) => [id, tags]))

    it('serves the stable release at the root, the others in folders and main under /next/', () => {
        const { latest, root, versions } = manifest({})
        expect({ latest, root }).toEqual({ latest: '3.4', root: '3.3' })
        expect(versions.map(({ id, path }) => `${id} ${path}`)).toEqual([
            'next /next/',
            '3.4 /v3.4/',
            '3.3 /',
            '3.1 /v3.1/',
        ])
        expect(versions[0]).toEqual({ id: 'next', path: '/next/', tags: [], ...next })
    })

    it('labels a minor with the npm tags that point at any of its patches', () => {
        expect(
            tags({ latest: '3.4.0', stable: '3.1.1', rc: '3.5.0-rc.0', vue2: '0.9.37' }),
        ).toEqual({ next: [], '3.4': ['latest'], '3.3': [], '3.1': ['stable'] })
    })

    it('never labels a minor other than the newest as latest', () => {
        // npm is ahead of the packed docs, or a patch of an older minor took the tag
        expect(tags({ latest: '3.5.0' })['3.4']).toEqual([])
        expect(tags({ latest: '3.3.4', stable: '3.4.1' })).toMatchObject({
            '3.4': ['stable'],
            '3.3': [],
        })
    })
})

describe('parsePageRedirects', () => {
    it('reads the renamed pages of the real netlify.toml, and nothing about /api', () => {
        const redirects = parsePageRedirects(netlifyToml)
        expect(redirects).toContainEqual(['/documentation/customization', '/documentation/sass'])
        expect(redirects.length).toBeGreaterThanOrEqual(3)
        expect(
            redirects.flat().filter((path) => !/^\/(documentation|extensions)\//.test(path)),
        ).toEqual([])
    })
})

describe('redirectRules and headerRules', () => {
    const folders = [
        { folder: 'next', hasPageFiles: true, redirects: [['/a', '/b']] as [string, string][] },
        { folder: 'v3.1', hasPageFiles: false, redirects: [] },
    ]

    it('puts the renamed pages of a folder before its catch-all', () => {
        expect(redirectRules(folders)).toEqual([
            '/next/a  /next/b  301',
            '/next/*  /next/404.html  404',
            '/v3.1/*  /v3.1/index.html  200',
        ])
    })

    it('keeps search engines out of every folder, and lets the preview load its files', () => {
        expect(headerRules(folders)).toEqual([
            '/next/*',
            '  X-Robots-Tag: noindex',
            '/next/learn-runtime/*',
            '  Access-Control-Allow-Origin: *',
            '/v3.1/*',
            '  X-Robots-Tag: noindex',
            '/v3.1/learn-runtime/*',
            '  Access-Control-Allow-Origin: *',
        ])
    })
})

describe('Learn from docs that are older than it', () => {
    const menu =
        '<nav class="docs-navbar"><div class="navbar-end"><a href="/">Home</a>' +
        '<a href="/documentation">Documentation</a><a href="/expo">Expo</a></div></nav>'
    const labels = () => [...document.querySelectorAll('.navbar-end a')].map((a) => a.textContent)
    const drawMenu = () => (document.body.innerHTML = menu)

    // The script never stops watching, so one run serves all tests
    beforeAll(() => {
        const script = document.createElement('script')
        script.dataset.learn = '/v3.5/learn'
        const current = vi.spyOn(document, 'currentScript', 'get').mockReturnValue(script)
        new Function(learnLink)()
        current.mockRestore()
    })
    afterEach(() => {
        document.body.innerHTML = ''
    })

    it('comes from the newest release that has it, and until then from /next/', () => {
        const release = (id: string, pages: string[]) => ({
            id,
            version: `${id}.0`,
            pages,
            hasPageFiles: true,
        })
        const older = release('3.4', ['/'])
        const first = release('3.5', ['/', '/learn'])
        expect(learnFolder([older], '/learn')).toBe('next')
        expect(learnFolder([first, older], '/learn')).toBe('v3.5')
        expect(learnFolder([release('3.6', ['/', '/learn']), first, older], '/learn')).toBe('v3.6')
    })

    it('sends the address and those of the lessons to that folder, not for good', () => {
        expect(learnRedirects('/learn', 'v3.5')).toEqual([
            '/learn  /v3.5/learn  302',
            '/learn/*  /v3.5/learn/:splat  302',
        ])
    })

    it('puts the script on a page', () => {
        const page = '<html><head><title>x</title></head><body></body></html>'
        expect(addLearnLink(page, '/learn', 'v3.5')).toBe(
            '<html><head><title>x</title>' +
                '<script defer src="/js/learn-link.js" data-learn="/v3.5/learn"></script></head>' +
                '<body></body></html>',
        )
    })

    it('adds the link after Documentation, once', async () => {
        drawMenu()
        await vi.waitFor(() => expect(labels()).toContain('Learn'))
        document.body.append(document.createElement('p'))
        await new Promise((resolve) => setTimeout(resolve))
        expect(labels()).toEqual(['Home', 'Documentation', 'Learn', 'Expo'])
        expect(document.querySelector('.navbar-end a:nth-child(3)')?.getAttribute('href')).toBe(
            '/v3.5/learn',
        )
    })

    it('adds it again when the app draws the menu anew', async () => {
        drawMenu()
        await vi.waitFor(() => expect(labels()).toContain('Learn'))
        drawMenu()
        expect(labels()).not.toContain('Learn')
        await vi.waitFor(() => expect(labels()).toContain('Learn'))
    })
})
