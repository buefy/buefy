// @vitest-environment node

import { describe, expect, it } from 'vitest'

import {
    charactersOf,
    iconsIn,
    keepIcons,
    otherIcons,
    readFontAwesome,
    readMdi,
    readSources,
    subset,
    useFonts,
    wordsIn,
} from './siteIcons'

const modules = '../../node_modules'
const mdi = readMdi(modules)
const fa = readFontAwesome(modules)

describe('icons of the site', () => {
    it('reads the character of every icon', () => {
        expect(charactersOf(mdi.pack).get('check')).toBe('\u{F012C}')
        const characters = charactersOf(fa.pack)
        expect(characters.get('user')).toBe('\uf007')
        // Two names of one icon
        expect(characters.get('sync-alt')).toBe(characters.get('rotate'))
        expect(characters.get('0')).toBe('0')
        expect(characters.get('x-twitter')).toBe('\ue61b')
    })

    it('fails when a stylesheet has another form', () => {
        expect(() => charactersOf({ ...mdi.pack, css: '.mdi{}' })).toThrow('has changed')
        expect(() => useFonts('.mdi{}', ['a.woff2'])).toThrow('Expected 1 fonts')
    })

    it('finds a name wherever it is', () => {
        const source = `<b-icon :icon="isOpen ? 'menu-up' : 'menu-down'" /> mdi-check, fa-2x`
        const words = wordsIn(source, 'mdi-')
        for (const name of ['menu-up', 'menu-down', 'check']) expect(words).toContain(name)
        expect(words).not.toContain('menu')
    })

    it('leaves out other icons, and nothing else', () => {
        const css = keepIcons(mdi.pack, new Set(['check']))
        expect(css).toContain('.mdi-check::before')
        expect(css).not.toContain('.mdi-check-all')
        for (const name of ['.mdi-24px', '.mdi-spin', '.mdi-rotate-45', '.mdi-blank']) {
            expect(css).toContain(name)
        }
        const other = keepIcons(fa.pack, new Set(['sync-alt']))
        expect(other).toMatch(/\.fa-sync-alt\s*{\s*--fa: "\\f2f1"/)
        expect(other).not.toContain('.fa-rotate {')
        expect(other).toContain('.fa-spin')
    })

    it('points to the files of the fonts', () => {
        expect(useFonts(mdi.pack.css, ['/a.woff2']).match(/url\([^)]*\)/g)).toEqual([
            'url("/a.woff2")',
        ])
        const css = useFonts(fa.pack.css, ['/regular.woff2', '/solid.woff2', '/brands.woff2'])
        expect(css).toMatch(/font-weight: 900;[^}]*solid\.woff2/)
        expect(css.match(/url\([^)]*\)/g)).toHaveLength(3)
    })

    it('uses forward slashes on Windows', () => {
        expect(useFonts(mdi.pack.css, ['C:\\docs\\a.woff2'])).toContain('url("C:/docs/a.woff2")')
    })

    it('has the icons that are left out in the other stylesheet', () => {
        const css = otherIcons(fa.pack, new Set(['sync-alt', 'user']), ['/r', '/s', '/b'])
        expect(css.match(/@font-face/g)).toHaveLength(3)
        expect(css).toContain('.fa-bicycle')
        expect(css).not.toMatch(/\.fa-(user|sync-alt)[\s,{]/)
        // Another name of a character that the small font has
        expect(css).toMatch(/\.fa-rotate\s*{/)
        const ranges = css.match(/unicode-range:[^}]*/g)!
        expect(ranges).toHaveLength(3)
        expect(ranges[0]).toContain('U+f206')
        expect(ranges[0]).not.toMatch(/U\+f2f1|U\+f007/)
        // Nothing but icons
        expect(css).not.toMatch(/\.fa-spin\s*{/)
    })

    it('makes a font with the icons', async () => {
        const font = await subset(mdi.fonts[0], '\u{F012C}\u{F0004}')
        expect(Buffer.from(font).subarray(0, 4).toString()).toBe('wOF2')
        expect(font.length).toBeLessThan(2000)
    })

    it('finds the uses in a finished script', () => {
        const code =
            'a({icon:"check","icon-left":"close",iconRight:`menu-up`}),b("mdi mdi-magnify"),"icon=\\"star\\""'
        expect([...iconsIn(code)].sort()).toEqual(['check', 'close', 'magnify', 'menu-up', 'star'])
    })

    it('knows the icons of the library', () => {
        const words = wordsIn(readSources('..'), 'mdi-')
        for (const name of ['chevron-right', 'close-circle', 'eye-off', 'alert-circle']) {
            expect(words).toContain(name)
        }
    })
})
