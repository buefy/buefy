// @vitest-environment node

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { useIconsFont } from './runtimePlugin'

describe('useIconsFont', () => {
    it('loads one font, next to the stylesheet', () => {
        const css = useIconsFont(
            readFileSync('../../node_modules/@mdi/font/css/materialdesignicons.min.css', 'utf8'),
        )
        expect(css.match(/url\([^)]*\)/g)).toEqual(['url("icons.woff2")'])
        expect(css).toContain('.mdi-account')
        expect(css).not.toContain('sourceMappingURL')
    })

    it('fails when the stylesheet has another form', () => {
        expect(() => useIconsFont('.mdi{}')).toThrow('has changed')
    })
})
