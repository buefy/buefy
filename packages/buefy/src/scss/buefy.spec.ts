// @vitest-environment node
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { compile, compileString } from 'sass'
import { describe, expect, it } from 'vitest'

// It has no types
const CleanCSS = createRequire(import.meta.url)('clean-css')

const compileFile = (path: string) =>
    compile(fileURLToPath(new URL(path, import.meta.url)), {
        loadPaths: [fileURLToPath(new URL('../../../../node_modules', import.meta.url))],
        quietDeps: true,
        logger: { warn: () => {} },
    }).css

// out here, because these take longer than a test may
const css = compileFile('./buefy.scss')
const bundle = compileFile('./versions/buefy-bulma-bundle.scss')

describe('buefy.scss', () => {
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

    // With both, Chrome looks at most of a large page again when one row of a table changes
    it('does not use :has() and :nth-child() in one selector', () => {
        const selectors = css.match(/[^{}]+(?={)/g)!
        expect(selectors.length).toBeGreaterThan(1000)
        const slow = selectors.filter((name) => name.includes(':has(') && name.includes(':nth-'))
        expect(slow).toEqual([])
    })

    // Without `cqi`, the browser would ignore the whole padding of the days
    it('uses container units only where the browser has them', () => {
        const minified: string = new CleanCSS({ level: 1 }).minify(css).styles
        for (const styles of [css, minified]) {
            const [before, inside] = styles.split(/@supports ?\(width: ?1cqi\)/)
            expect(before).not.toContain('cqi')
            expect(inside).toContain('100cqi')
        }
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
                ' :root, [data-theme=light], .theme-light { --bulma-duration: 0.01ms;' +
                    ' --bulma-speed: 0.01ms; --bulma-speed-slow: 0.01ms;' +
                    ' --bulma-speed-slower: 0.01ms; }',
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
        it('does not remove motion, or change what is not of Buefy or Bulma', () => {
            for (const block of blocks) {
                expect(block).not.toMatch(/none|\b0m?s|\*/)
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

// Browsers drop a declaration that reads a variable without a value. This hid the outline of a
// focused tree node, for example.
describe('CSS variables', () => {
    const rules = (css: string) =>
        [...css.replace(/\/\*[^]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(
            ([, selector, body]) => ({ selectors: selector.split(/,(?![^(]*\))/), body }),
        )
    const type =
        /\.is-(white|black|light|dark|text|primary|link|info|success|warning|danger)(?![\w-])/

    /** The variables that have a value on every element, or on those of a component. */
    const declared = (css: string) => {
        const names = new Set<string>()
        for (const { selectors, body } of rules(css)) {
            // without a type, the component would have no value
            if (selectors.every((selector) => type.test(selector))) continue
            for (const [, name] of body.matchAll(/(?:^|[;\s])(--[\w-]+)\s*:/g)) names.add(name)
        }
        return names
    }
    /** The variables that are read without a fallback. */
    const read = (css: string) =>
        new Set(
            rules(css).flatMap(({ body }) =>
                [...body.matchAll(/var\((--[\w-]+)\s*\)/g)].map(([, name]) => name),
            ),
        )
    const missing = (css: string, all: string) => {
        const names = declared(all)
        return [...read(css)].filter((name) => !names.has(name))
    }

    const known = [
        // set by the scripts, on the element that reads them
        '--b-carousel-list-shift',
        '--b-slider-start',
        // Bulma reads these two for the border of an item, which has no width
        '--bulma-dropdown-item-active-border-l-delta',
        '--bulma-dropdown-item-hover-border-l-delta',
    ]

    // A value that only another component has, counts here as well
    it('have a value somewhere, or a fallback', () => {
        expect(missing(css, bundle).sort()).toEqual(known)
    })

    // Bulma sets these two on fields and lists only
    it.each(['input-disabled-color', 'input-arrow'])(
        'have a fallback for %s in Switch and Table',
        (name) => {
            const own = rules(css).filter(
                ({ selectors, body }) =>
                    /\.switch|\.b-table/.test(selectors.join()) && body.includes(name),
            )
            expect(own).toHaveLength(1)
            expect(own[0].body).toContain(`var(--bulma-${name}, inherit)`)
        },
    )

    it('are found by this test if nothing sets them, or only a type does', () => {
        const css = `
            .a { --set: 1; color: var(--set); margin: var(--none); padding: var(--other, 0) }
            .a.is-dark { --typed: 1 }
            .b { width: var(--typed) }`
        expect(missing(css, css)).toEqual(['--none', '--typed'])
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

describe('the borders of fields', () => {
    const compileWith = (source: string, silenceDeprecations: 'import'[] = []) =>
        compileString(source, {
            loadPaths: ['.', '../../../../node_modules'].map((path) =>
                fileURLToPath(new URL(path, import.meta.url)),
            ),
            quietDeps: true,
            silenceDeprecations,
            logger: { warn: () => {} },
        }).css
    /** The last value that a rule for an element gives to a variable. */
    const last = (css: string, selector: string, name: string) =>
        [...css.replace(/\/\*[^]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
            .filter(([, selectors]) => selectors.split(',').some((one) => one.trim() === selector))
            .flatMap(([, , body]) => new RegExp(`${name}: ([^;]+);`).exec(body)?.[1] ?? [])
            .at(-1)
    const inputs = ['.control', '.input', '.textarea', '.select']
    const values = (css: string) => [
        ...inputs.map((selector) => last(css, selector, '--bulma-input-border-l')),
        last(css, '.b-radio', '--bulma-radio-border-color'),
    ]

    it('have a strength that apps can set in CSS', () => {
        for (const value of values(bundle)) {
            expect(value).toContain('var(--bulma-input-border-strength, 1)')
        }
        // it would win over the one of an app that is loaded earlier
        expect(bundle).not.toContain('--bulma-input-border-strength:')
    })

    // compiled out here, because this takes longer than a test may
    it.each([
        [
            '@use',
            compileWith(`@use "bulma/sass/form";
                @use "buefy" with ($input-border-strength: 0);`),
        ],
        [
            '@import',
            compileWith(
                `$input-border-strength: 0;
                @import "bulma/sass/form";
                @import "buefy";`,
                ['import'],
            ),
        ],
    ])('have a strength that apps can set in Sass with %s', (_, css) => {
        for (const value of values(css)) {
            expect(value).toContain('var(--bulma-input-border-strength, 0)')
        }
    })

    const ownLightness = compileWith(
        '@use "bulma/sass/form" with ($input-border-l: 70%); @use "buefy";',
    )
    it('keep the lightness that an app sets for them in Bulma', () => {
        const [control, input, textarea, select] = values(ownLightness)
        expect([control, input, textarea]).toEqual(['70%', '70%', '70%'])
        // Bulma doesn't use the variable here
        expect(select).toBe('var(--bulma-border-l)')
    })

    const ownColors = compileWith(
        `@use "bulma/sass/utilities/derived-variables" with ($custom-colors: ("brand": #fd0));
        @use "components/form"; @use "components/select";`,
    )
    it('are easy to see for the types of an app as well', () => {
        const typed =
            /\.(input|textarea|select):where\(([^)]*)\)[^:{]*\{\s*--bulma-input-border-color/g
        const found = [...ownColors.matchAll(typed)].map(([, , names]) => names)
        expect(found).toHaveLength(2)
        for (const names of found) {
            expect(names).toContain('.is-brand')
            expect(names).not.toMatch(/white|black|light|dark/)
        }
    })

    // checked in real browsers: Chrome 119 to 122, Firefox 127 to 140
    it('are left alone by browsers that would calculate a wrong color', () => {
        const guard =
            '(color: oklch(from red l calc(c * min(1, 0.64 / l)) h)) and (color: rgb(0 50% 0))'
        const { styles } = new CleanCSS({ level: 1 }).minify(bundle)
        const plain = (css: string) => css.replace(/\s/g, '')
        for (const css of [bundle, styles]) {
            const guards = [...css.matchAll(/@supports([^{]*oklch[^{]*)\{/g)].map(([, one]) => one)
            expect(guards).toHaveLength(4)
            for (const one of guards) {
                expect(plain(one)).toBe(plain(guard))
                // without these spaces, the condition is wrong
                expect(one).toMatch(/c \* min.* and .*rgb\(0 50% 0\)/)
            }
        }
    })

    const ownColor = compileWith(
        '@use "bulma/sass/form/shared" with ($input-border-color: red); @use "components/form";',
    )
    it('keep the color that an app sets for all of them', () => {
        expect(ownColor).not.toContain('@supports')
        expect(last(ownColor, '.input', '--bulma-input-border-color')).toBe('red')
    })

    it('let an app configure the form of Bulma after the utilities', () => {
        const css = compileWith(
            `@use "utils/all";
            @use "bulma/sass/form/shared" with ($input-border-l: 70%);`,
        )
        expect(last(css, '.input', '--bulma-input-border-l')).toBe('70%')
    })

    const ownRadio = compileWith('@use "components/radio" with ($radio-border-color: red);')
    it('keep the color that an app sets for radios', () => {
        expect(last(ownRadio, '.b-radio', '--bulma-radio-border-color')).toBe('red')
    })
})
