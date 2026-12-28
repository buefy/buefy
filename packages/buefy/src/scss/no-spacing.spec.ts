// @vitest-environment node
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'
import { compileString } from 'sass'
import { describe, expect, it } from 'vitest'

const compile = (source: string) =>
    compileString(source, {
        loadPaths: ['.', '../../../../node_modules'].map((path) =>
            fileURLToPath(new URL(path, import.meta.url)),
        ),
        quietDeps: true,
        logger: { warn: () => {} },
    }).css

/** The rules in the order of the stylesheet, each with what is around it. */
const rulesOf = (css: string) => {
    const root = postcss.parse(css)
    root.walkComments((comment) => {
        comment.remove()
    })
    return root.nodes.map((node) => node.toString().replace(/\s+/g, ' '))
}

const classesOf = (css: string) => {
    const names = new Set<string>()
    postcss.parse(css).walkRules((rule) => {
        for (const [, name] of rule.selector.matchAll(/\.((?:\\.|[\w-])+)/g)) names.add(name)
    })
    return names
}

// out here, because these take longer than a test may
const noReset = compile('@use "versions/buefy-no-reset";')
const noSpacing = compile('@use "versions/buefy-no-reset-no-spacing";')
const spacing = compile('@use "bulma/sass/helpers/spacing";')

describe('buefy-no-reset-no-spacing.css', () => {
    // Fails too if Bulma gets another file of helpers. Add that one to the stylesheet.
    it('has the rules of buefy-no-reset.css but the spacing helpers, and three of its own', () => {
        const all = rulesOf(noReset)
        const helpers = rulesOf(spacing)
        const start = all.indexOf(helpers[0])
        expect(all.splice(start, helpers.length)).toEqual(helpers)
        expect(rulesOf(noSpacing)).toEqual([
            ...all,
            ':where(.b-table .table) { border-spacing: 0; }',
            ':where(.input, .textarea, .select select) { font-weight: normal; }',
            '.collapse:has(> .collapse-trigger):not([class*=invisible]) { visibility: inherit !important; }',
        ])
    })

    it('compiles with the prefix and the colors that an app sets', () => {
        const css = compile(
            '@use "versions/buefy-no-reset-no-spacing" with ($class-prefix: "x-", $primary: #123456);',
        )
        expect(css.includes(':where(.x-b-table .x-table)')).toBe(true)
        expect(css.includes('--bulma-primary-h: 210deg')).toBe(true)
        expect(/^\.button\b/m.test(css)).toBe(false)
    })
})

describe('names that Tailwind has too', () => {
    // The CSS that Tailwind makes for them. `input.css` next to it tells how to make it again.
    const tailwind = classesOf(
        readFileSync(new URL('../../test-browser/tailwind/output.css', import.meta.url), 'utf-8'),
    )
    const shared = (css: string) => [...classesOf(css)].filter((name) => tailwind.has(name))

    // the page about Tailwind in the docs lists these
    it('are five without the spacing helpers', () => {
        expect(shared(noSpacing).sort()).toEqual([
            'block',
            'collapse',
            'container',
            'grid',
            'table',
        ])
    })

    it('are 105 more with them', () => {
        const sizes = ['0', '1', '2', '3', '4', '5', '6']
        const sides = ['', 't', 'r', 'b', 'l', 'x', 'y']
        const helpers = sides.flatMap((side) => [
            ...sizes.flatMap((size) => [`m${side}-${size}`, `p${side}-${size}`]),
            `m${side}-auto`,
        ])
        expect(helpers).toHaveLength(105)
        expect(shared(noReset).sort()).toEqual(
            [...helpers, 'block', 'collapse', 'container', 'grid', 'table'].sort(),
        )
    })
})
