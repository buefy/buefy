import { describe, expect, it } from 'vitest'

import routes, { labelOf } from './routes'

describe('labels of pages in the menu', () => {
    it.each([
        [{ newIn: '3.5' }, '3.5.0-rc.0', 'new'],
        [{ newIn: '3.5' }, '3.7.2', 'new'],
        [{ newIn: '3.5' }, '3.8.0', undefined],
        [{ newIn: '3.9' }, '3.10.0', 'new'],
        [{ newIn: '3.5' }, '4.0.0', undefined],
        [{ updatedIn: '3.5' }, '3.5.1', 'updated'],
        [{ updatedIn: '3.5' }, '3.6.0', undefined],
        [{ newIn: '3.5', updatedIn: '3.6' }, '3.6.0', 'new'],
        [{}, '3.5.0', undefined],
    ])('%o in the docs of %s', (route, version, label) => {
        expect(labelOf(route, version)).toBe(label)
    })

    it('name a minor release', () => {
        const releases = Object.values(routes).flatMap(({ newIn, updatedIn }) => [newIn, updatedIn])
        expect(releases.filter((release) => release && !/^\d+\.\d+$/.test(release))).toEqual([])
    })
})
