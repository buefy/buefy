// @vitest-environment node
import { fileURLToPath } from 'node:url'
import { compile, compileString } from 'sass'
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

    describe('for users who ask for less motion', () => {
        const blocks = css
            .split('@media (prefers-reduced-motion: reduce) {')
            .slice(1)
            .map((block) => block.slice(0, block.indexOf('\n}')))
            // it stops its transitions itself, and nothing waits for them
            .filter((block) => !block.includes('.b-theme-switcher'))

        it('shortens the durations that most components use', () => {
            expect(blocks[0].replace(/\s+/g, ' ')).toBe(
                ' :root { --bulma-speed-slow: 0.01ms; --bulma-speed-slower: 0.01ms; }',
            )
        })

        // the bar of a progress can't be measured in a browser
        it.each(['.progress::-webkit-progress-value', '.rate-item', '.b-skeleton-item'])(
            'shortens the duration of %s',
            (selector) => {
                const block = blocks.find((each) => each.includes(selector))
                expect(block).toContain('-duration: 0.01ms')
            },
        )

        // without a transition or an animation, no event tells that it ended
        it('does not remove motion, or change what is not of Buefy', () => {
            for (const block of blocks) {
                expect(block).not.toMatch(/none|\b0m?s|\*|--bulma-duration/)
            }
        })
    })

    // The helper `is-sr-only` of Bulma is missing if an app loads only the styles of Table
    it('hides the caption of a table by itself', () => {
        expect(css).toMatch(/\.b-table \.is-caption-hidden \{[^}]*position: absolute !important/)
    })

    it('leaves sideways touch drags to a draggable carousel list', () => {
        expect(css).toMatch(/\.carousel-list\.has-drag \{\s*touch-action: pan-y pinch-zoom;/)
    })
})

// The highlighted item of an autocomplete had no color with another prefix
it('uses the prefix that an app sets for the CSS variables', () => {
    const { css } = compileString(
        `@use "bulma/sass/utilities/initial-variables" with ($cssvars-prefix: "app-");
        @use "buefy";`,
        {
            loadPaths: ['.', '../../../../node_modules'].map((path) =>
                fileURLToPath(new URL(path, import.meta.url)),
            ),
            quietDeps: true,
            logger: { warn: () => {} },
        },
    )
    expect(css).toContain('var(--app-dropdown-item-hover-background-l-delta)')
    expect(css.match(/--bulma-[\w-]+/g)).toBe(null)
})

describe('loading background', () => {
    const compileWith = (settings = '', before = '') =>
        compileString(
            `${before}
            @use "components/loading" as c ${settings && `with (${settings})`};
            .app { color: rgba(c.$loading-background, 1) }`,
            {
                loadPaths: ['.', '../../../../node_modules'].map((path) =>
                    fileURLToPath(new URL(path, import.meta.url)),
                ),
                quietDeps: true,
            },
        ).css
    const background = (css: string) => /--bulma-loading-background: (.+);/.exec(css)?.[1]

    it('follows the theme by default, and stays a color in Sass', () => {
        const css = compileWith()
        expect(background(css)).toBe(
            'hsla(var(--bulma-scheme-h), var(--bulma-scheme-s), var(--bulma-scheme-main-l), 0.5)',
        )
        expect(css).toMatch(/\.app \{\s*color: (white|rgb\(255, 255, 255\)|hsl\(.+100%\));/)
    })

    it('has the color that an app sets in Sass', () => {
        expect(background(compileWith('$loading-background: rgba(1, 2, 3, 0.4)'))).toBe(
            'rgba(1, 2, 3, 0.4)',
        )
        const scheme =
            '@use "bulma/sass/utilities/derived-variables" with ($scheme-main: rgb(1, 2, 3));'
        expect(background(compileWith('', scheme))).toBe('rgba(1, 2, 3, 0.5)')
    })
})

// #4690: nothing read the height of icons and the ratio of slider ticks
describe('icon height and slider tick ratio', () => {
    const compileWith = (component: string, settings = '', rest = '') =>
        compileString(
            `@use "components/${component}" as c ${settings && `with (${settings})`};\n${rest}`,
            {
                loadPaths: ['.', '../../../../node_modules'].map((path) =>
                    fileURLToPath(new URL(path, import.meta.url)),
                ),
                quietDeps: true,
            },
        ).css
    const tickRatio = (css: string) => /--bulma-slider-tick-to-track-ratio: (.+);/.exec(css)?.[1]
    const iconHeight = (css: string) => /--bulma-icon-svg-height: (.+);/.exec(css)?.[1]

    it('are used', () => {
        expect(compileWith('icon')).toContain(
            ' height: var(--bulma-icon-svg-height, var(--bulma-icon-svg-width));',
        )
        expect(compileWith('slider')).toMatch(
            /--bulma-tick-height: calc\(\s*var\(--bulma-track-height\) \* var\(--bulma-slider-tick-to-track-ratio\)\s*\)/,
        )
    })

    it.each(['', '$slider-thumb-to-track-ratio: 3'])(
        'follow the variables of the width and the thumb by default (%s)',
        (settings) => {
            expect(tickRatio(compileWith('slider', settings))).toBe(
                'var(--bulma-slider-thumb-to-track-ratio)',
            )
            expect(iconHeight(compileWith('icon', settings && '$icon-svg-width: 60%'))).toBe(
                undefined,
            )
        },
    )

    it('have the value that an app sets in Sass', () => {
        expect(tickRatio(compileWith('slider', '$slider-tick-to-track-ratio: 0.5'))).toBe('0.5')
        expect(iconHeight(compileWith('icon', '$icon-svg-height: 50%'))).toBe('50%')
    })

    it('stay numbers in Sass, so that apps can calculate with them', () => {
        const ticks = compileWith(
            'slider',
            '',
            '.app { height: c.$slider-tick-to-track-ratio * 8px }',
        )
        const icons = compileWith('icon', '', '.app { height: c.$icon-svg-height * 0.5 }')
        expect(ticks).toMatch(/\.app \{\s*height: 16px;/)
        expect(icons).toMatch(/\.app \{\s*height: 50%;/)
    })
})
