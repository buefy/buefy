// @vitest-environment node
import { describe, expect, it } from 'vitest'

import { chooseRange, compareVersions } from './buefyRange'

const npm = (versions: string[], distTags: Record<string, string>) => ({ versions, distTags })

describe('chooseRange', () => {
    it('keeps the docs of a release on their minor, on npm yet or not', () => {
        expect(chooseRange('3.3.3', npm(['3.3.2'], { latest: '3.3.2' }))).toBe('~3.3.3')
        expect(chooseRange('3.10.0', null)).toBe('~3.10.0')
    })

    it('asks for exactly the prerelease that npm has', () => {
        const published = npm(['3.3.3', '3.4.0-rc.2'], { latest: '3.3.3', rc: '3.4.0-rc.2' })
        expect(chooseRange('3.4.0-rc.2', published)).toBe('3.4.0-rc.2')
        expect(chooseRange('3.4.0-rc.2', null)).toBe('3.4.0-rc.2')
    })

    it('falls back to the newest of latest and rc for a prerelease that npm lacks', () => {
        const versions = ['3.3.3', '3.4.0-rc.2', '3.4.0']
        expect(
            chooseRange('3.4.0-rc.3', npm(versions, { latest: '3.3.3', rc: '3.4.0-rc.2' })),
        ).toBe('3.4.0-rc.2')
        expect(
            chooseRange('3.5.0-rc.0', npm(versions, { latest: '3.4.0', rc: '3.4.0-rc.2' })),
        ).toBe('3.4.0')
        expect(chooseRange('3.5.0-rc.0', npm(versions, {}))).toBe('latest')
    })
})

describe('compareVersions', () => {
    it('orders by number, and a prerelease before its release', () => {
        const sorted = ['3.10.0', '3.4.0', '3.4.0-rc.10', '3.9.1', '3.4.0-rc.2'].sort(
            compareVersions,
        )
        expect(sorted).toEqual(['3.4.0-rc.2', '3.4.0-rc.10', '3.4.0', '3.9.1', '3.10.0'])
    })
})
