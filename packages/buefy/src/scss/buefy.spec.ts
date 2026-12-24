// @vitest-environment node
import { fileURLToPath } from 'node:url'
import { compile } from 'sass'
import { describe, expect, it } from 'vitest'

describe('buefy.scss', () => {
    const { css } = compile(fileURLToPath(new URL('./buefy.scss', import.meta.url)), {
        loadPaths: [fileURLToPath(new URL('../../../../node_modules', import.meta.url))],
        quietDeps: true,
        logger: { warn: () => {} },
    })

    // Bulma variables such as `--bulma-link` hold a complete color, so browsers
    // ignore `rgba(var(--bulma-link), 0.25)`. Only the `-rgb` ones hold channels.
    it('does not pass a complete color to rgba()', () => {
        const invalid = css.match(/rgba?\(var\(--bulma-(?![\w-]*-rgb\))[\w-]+\)[^)]*\)/g)
        expect([...new Set(invalid)]).toEqual([])
    })

    it('fades a color variable', () => {
        expect(css).toContain(
            '0 0 0 0.125em color-mix(in srgb, var(--bulma-link) 25%, transparent)',
        )
    })
})
