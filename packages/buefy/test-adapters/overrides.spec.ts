import { existsSync } from 'node:fs'
import { matchesGlob } from 'node:path'
import { describe, expect, it } from 'vitest'

import { overrides } from './overrides'
import { filesWithOwnAdapter } from './vitest-options'

const fileOf = (test: string) => test.split(' > ')[0]

describe('overrides', () => {
    it('have a reason, and a file that exists', () => {
        const wrong = overrides.filter(
            ({ tests, reason }) =>
                !reason.trim() || !tests.every((test) => existsSync(fileOf(test))),
        )
        expect(wrong).toEqual([])
    })

    it('are not for a file that never runs with an adapter', () => {
        const unused = overrides
            .flatMap(({ tests }) => tests)
            .filter((test) => filesWithOwnAdapter.some((glob) => matchesGlob(fileOf(test), glob)))
        expect(unused).toEqual([])
    })
})
