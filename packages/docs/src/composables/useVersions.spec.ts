import { describe, expect, it } from 'vitest'

import { pageIn, readManifest } from './useVersions'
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
