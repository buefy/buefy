import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { overrides } from './overrides'

describe('overrides', () => {
    it('have a reason, and a file that exists', () => {
        const wrong = overrides.filter(
            ({ tests, reason }) =>
                !reason.trim() || !tests.every((test) => existsSync(test.split(' > ')[0])),
        )
        expect(wrong).toEqual([])
    })
})
