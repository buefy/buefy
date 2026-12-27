import { describe, expect, it } from 'vitest'

import { pageIn } from './useVersions'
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
