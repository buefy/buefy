import { expect, it } from 'vitest'

import { measureBundle } from './measureBundle'

it('says what to do while the library is not built', () => {
    expect(() => measureBundle('/no-such-folder')).toThrow('npm -w buefy run build')
})
