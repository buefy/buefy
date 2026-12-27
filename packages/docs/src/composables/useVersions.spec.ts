import { describe, expect, it } from 'vitest'

import { pageIn, readManifest, splitVersions } from './useVersions'
import type { DocsVersion } from './useVersions'

const version = (path: string): DocsVersion => ({
    id: '3.3',
    version: '3.3.3',
    path,
    tags: [],
    pages: ['/', '/documentation/table'],
})

describe('pageIn', () => {
    it('keeps the page and the heading when the other version has the page', () => {
        expect(pageIn(version('/v3.3/'), '/documentation/table', '#api')).toBe(
            '/v3.3/documentation/table#api',
        )
        expect(pageIn(version('/'), '/documentation/table')).toBe('/documentation/table')
    })

    it('goes to the home page of a version that lacks the page', () => {
        expect(pageIn(version('/v3.3/'), '/documentation/typography', '#sizes')).toBe('/v3.3/')
    })
})

describe('readManifest', () => {
    it('drops what the menu cannot show, and keeps fields it does not know', () => {
        const good = { ...version('/v3.3/'), added: 1 }
        const manifest = readManifest({
            latest: '3.3',
            root: '3.3',
            versions: [
                good,
                { id: 'next' } as DocsVersion,
                { ...version('//evil.test/'), id: '3.2' },
                { ...version('/v3.1/'), tags: undefined } as unknown as DocsVersion,
            ],
            external: [
                { label: 'Vue 2', url: 'https://v2.buefy.org' },
                { label: 'Bad', url: 'javascript:alert(1)' },
            ],
        })
        expect(manifest?.versions).toEqual([good, { ...version('/v3.1/'), tags: [] }])
        expect(manifest?.external).toEqual([{ label: 'Vue 2', url: 'https://v2.buefy.org' }])
        expect(readManifest({} as never)).toBeNull()
    })
})

describe('splitVersions', () => {
    const entry = (id: string, patch = `${id}.0`): DocsVersion => ({
        ...version(`/v${id}/`),
        id,
        version: patch,
    })
    const ids = (list: DocsVersion[]) => list.map(({ id }) => id)
    const releases = ['3.10', '3.9', '3.8', '3.7', '3.6'].map((id) => entry(id))
    const manifest = {
        latest: '3.10',
        root: '3.8',
        versions: [entry('next', '3.11.0-rc.0'), ...releases],
        external: [],
    }
    const [candidate, , , stable, seven] = manifest.versions

    it('shows the release candidate, the latest and the stable release, and hides the rest', () => {
        const { main, others } = splitVersions(manifest, stable)
        expect(ids(main)).toEqual(['next', '3.10', '3.8'])
        expect(ids(others)).toEqual(['3.9', '3.7', '3.6'])
    })

    it('always shows the version being read', () => {
        const { main, others } = splitVersions(manifest, seven)
        expect(ids(main)).toEqual(['next', '3.10', '3.8', '3.7'])
        expect(ids(others)).toEqual(['3.9', '3.6'])
    })

    it('leaves `main` out while there is no release candidate, unless it is being read', () => {
        const main = entry('next', '3.10.0')
        const between = { ...manifest, versions: [main, ...releases] }
        expect(ids(splitVersions(between, stable).main)).toEqual(['3.10', '3.8'])
        expect(ids(splitVersions(between, main).main)).toEqual(['next', '3.10', '3.8'])
    })

    it('does not hide a single version', () => {
        const few = { ...manifest, versions: [candidate, ...releases.slice(0, 3)] }
        expect(ids(splitVersions(few, stable).main)).toEqual(['next', '3.10', '3.9', '3.8'])
        expect(splitVersions(null)).toEqual({ main: [], others: [] })
    })
})
