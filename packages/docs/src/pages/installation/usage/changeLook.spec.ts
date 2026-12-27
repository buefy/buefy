// @vitest-environment node
import { fileURLToPath } from 'node:url'
import { compile } from 'sass'
import { expect, it } from 'vitest'

import { keepMotion } from './changeLook'

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))

// Without one of the selectors, a part of the page would stay without motion
it('gives the motion back wherever Buefy takes it away', () => {
    const { css } = compile(path('../../../../../buefy/src/scss/utils/_reduced-motion.scss'), {
        loadPaths: [path('../../../../../../node_modules')],
        quietDeps: true,
    })
    const [taken, given] = [css, keepMotion].map((text) => {
        const [, selectors, body] = /reduce\) \{([^{]+)\{([^}]+)\}/.exec(text)!
        return {
            selectors: selectors.replace(/["\s]/g, '').split(','),
            variables: body.match(/--[\w-]+/g),
        }
    })
    expect(given).toEqual(taken)
})
