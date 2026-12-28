import { expect, it } from 'vitest'

import { nextVersion } from './nextVersion'

it('names `main` after the next minor, or after its release candidate', () => {
    expect(nextVersion('3.4.0')).toBe('3.5.0-dev')
    expect(nextVersion('3.9.2')).toBe('3.10.0-dev')
    expect(nextVersion('3.5.0-rc.0')).toBe('3.5.0-rc.0')
})
