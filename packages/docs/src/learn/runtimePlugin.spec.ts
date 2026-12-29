// @vitest-environment node

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { useIconsFont } from './runtimePlugin'

describe('useIconsFont', () => {
    it('loads two fonts, next to the stylesheet', () => {
        const css = useIconsFont(
            readFileSync('../../node_modules/@mdi/font/css/materialdesignicons.min.css', 'utf8'),
            ['\u{F0004}', '\u{F012C}'],
        )
        expect(css.match(/url\([^)]*\)/g)).toEqual([
            'url("icons.woff2")',
            'url("icons-common.woff2")',
        ])
        // The browser takes the last one that has the character, so the small one comes last
        expect(css).toMatch(/icons-common\.woff2"[^}]*unicode-range:U\+f0004,U\+f012c}/)
        expect(css).toContain('.mdi-account')
        expect(css).not.toContain('sourceMappingURL')
    })

    it('fails when the stylesheet has another form', () => {
        expect(() => useIconsFont('.mdi{}', [])).toThrow('has changed')
    })
})
