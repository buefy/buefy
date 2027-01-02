// @vitest-environment node
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'
import { compile } from 'sass'
import { describe, expect, it } from 'vitest'

import { mergeLightColors } from '../../build/merge-light-colors.mjs'

const merge = (css: string) =>
    mergeLightColors(postcss.parse(css)).toString().replace(/\s+/g, ' ').trim()

const sheet = (root: string, system: string, dark: string, light: string) =>
    `:root { ${root} } @media (prefers-color-scheme: light) { :root { ${system} } } ` +
    `@media (prefers-color-scheme: dark) { :root { ${dark} } } ` +
    `[data-theme=light], .theme-light { ${light} }`

describe('mergeLightColors', () => {
    // `} ` in front of a selector: the first list ends with the same selectors after the merge

    it('removes what both copies repeat', () => {
        expect(merge(sheet('--a: 1; --b: 2', '--a: 1; --b: 2', '--c: 3', '--a: 1; --b: 2'))).toBe(
            ':root, [data-theme=light], .theme-light { --a: 1; --b: 2 } ' +
                '@media (prefers-color-scheme: dark) { :root { --c: 3 } }',
        )
    })

    it('leaves a color of the light theme that the dark system changes', () => {
        expect(merge(sheet('--a: 1; --b: 2', '--a: 1', '--a: 9', '--a: 1; --b: 2'))).toContain(
            '} [data-theme=light], .theme-light { --a: 1',
        )
    })

    it('leaves a color with another value', () => {
        const css = merge(sheet('--a: 1', '--a: 2', '--b: 3', '--a: 1'))
        expect(css).toContain('(prefers-color-scheme: light) { :root { --a: 2')
        expect(css).toContain('} [data-theme=light], .theme-light { --a: 1')
    })

    it('leaves a color that a rule for the root and something else changes', () => {
        const css = sheet('--a: 1; --b: 2', '--b: 2', '--c: 3', '--a: 1; --b: 2')
        const between = ':root, .other { --a: 9 } [data-theme=light]'
        expect(merge(css.replace('[data-theme=light]', between))).toContain(
            '} [data-theme=light], .theme-light { --a: 1',
        )
    })

    it('goes by the last value of a color that is there twice', () => {
        const css = merge(sheet('--a: 1; --a: 2', '--a: 1; --a: 2', '--b: 3', '--a: 2; --a: 1'))
        expect(css).not.toContain('(prefers-color-scheme: light)')
        expect(css).toContain('} [data-theme=light], .theme-light { --a: 2; --a: 1')
    })

    it('fails if Bulma does not have the three lists', () => {
        expect(() => merge(':root { --a: 1 }')).toThrow('has no rule for')
    })

    it('fails if the light theme would get something that it does not set', () => {
        expect(() =>
            merge(sheet('--a: 1; color-scheme: light', '--a: 1', '--a: 2', '--a: 1')),
        ).toThrow('does not set color-scheme')
    })

    it('leaves a color that is important in one of the lists', () => {
        const css = merge(sheet('--a: 1', '--a: 1 !important', '--b: 2', '--a: 1'))
        expect(css).toContain('(prefers-color-scheme: light) { :root { --a: 1 !important')
    })

    it('leaves one list in the stylesheet of Buefy, and every element gets the same', () => {
        const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))
        const { css } = compile(path('./versions/buefy-bulma-bundle.scss'), {
            loadPaths: [path('../../../../node_modules'), path('../../node_modules')],
            quietDeps: true,
            logger: { warn: () => {} },
        })
        const before = postcss.parse(css)
        const after = mergeLightColors(postcss.parse(css))
        const copies = (root: postcss.Root) =>
            root.toString().match(/--bulma-primary-invert-l:/g)?.length ?? 0
        expect(copies(after)).toBe(copies(before) - 2)

        // All that the root, or a part with a theme, gets with each system and theme
        const colorsOf = (root: postcss.Root, system: string, on: string[]) => {
            const colors: Record<string, string> = {}
            root.walkDecls(/^--/, (decl) => {
                const rule = decl.parent as postcss.Rule
                const params = (rule.parent as postcss.AtRule).params as string | undefined
                if (params && params !== `(prefers-color-scheme: ${system})`) return
                if (rule.selectors?.some((selector) => on.includes(selector.replace(/"/g, '')))) {
                    colors[decl.prop] = decl.value
                }
            })
            return colors
        }
        for (const system of ['light', 'dark', 'none']) {
            for (const theme of [
                [],
                ['[data-theme=light]'],
                ['.theme-light'],
                ['[data-theme=dark]'],
                ['.theme-dark'],
            ]) {
                for (const on of [[':root', ...theme], theme]) {
                    expect(colorsOf(after, system, on)).toEqual(colorsOf(before, system, on))
                }
            }
        }
    })
})
