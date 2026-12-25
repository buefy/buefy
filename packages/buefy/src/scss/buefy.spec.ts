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

    // Regression for #4275: Bulma gives control icons `z-index: 4`, so icons in a
    // table showed through its sticky header and columns
    it('stacks sticky table cells above form controls', () => {
        const zIndex = (selector: string) => {
            const start = css.indexOf(`\n${selector} {`)
            expect(start).toBeGreaterThan(-1)
            const rule = css.slice(start, css.indexOf('}', start))
            return Number(/z-index: (\d+);/.exec(rule)?.[1])
        }
        const header = '.b-table .table-wrapper.has-sticky-header tr:first-child th'
        const column = zIndex('.b-table .table td.is-sticky')

        expect(column).toBeGreaterThan(5)
        expect(zIndex('.b-table .table th.is-sticky')).toBe(column)
        expect(zIndex(header)).toBeGreaterThan(column)
        expect(zIndex(`${header}.is-sticky`)).toBeGreaterThan(zIndex(header))
    })

    it('fades a color variable', () => {
        expect(css).toContain(
            '0 0 0 0.125em color-mix(in srgb, var(--bulma-link) 25%, transparent)',
        )
    })

    // Regression for #4041: a dropdown's position also moved the menus of
    // dropdowns nested inside it, such as a datepicker's
    it('does not position nested dropdown menus', () => {
        expect(css).toMatch(/\.dropdown\.is-bottom-left > \.dropdown-menu\b/)
        expect(css).not.toMatch(/\.dropdown\.is-(top|bottom)-(left|right) \.dropdown-menu\b/)
    })

    // #4690: both variables existed, but nothing read them
    it('uses the height of icons and the ratio of slider ticks', () => {
        expect(css).toMatch(/^\s*height: var\(--bulma-icon-svg-height\);/m)
        expect(css).toMatch(
            /--bulma-tick-height: calc\(\s*var\(--bulma-track-height\) \* var\(--bulma-slider-tick-to-track-ratio\)\s*\)/,
        )
    })

    it('follows the icon width and the thumb ratio unless an app sets these variables', () => {
        expect(css).toContain('--bulma-icon-svg-height: var(--bulma-icon-svg-width);')
        expect(css).toContain(
            '--bulma-slider-tick-to-track-ratio: var(--bulma-slider-thumb-to-track-ratio);',
        )
    })

    it('leaves sideways touch drags to a draggable carousel list', () => {
        expect(css).toMatch(/\.carousel-list\.has-drag \{\s*touch-action: pan-y pinch-zoom;/)
    })
})
