// @vitest-environment node
import { fileURLToPath } from 'node:url'
import postcss, { type Rule } from 'postcss'
import { compileString } from 'sass'
import { describe, expect, it } from 'vitest'

import { compileBulmaParts, stripBulma } from '../../build/strip-bulma.mjs'

const plain = (css: string) => css.replace(/\s+/g, ' ').trim()

describe('stripBulma', () => {
    const strip = (css: string, bulma: string) => plain(stripBulma(css, bulma))

    it('removes a rule of Bulma', () => {
        expect(strip('.a { top: 0 } .b { top: 0 }', '.a {\n  top: 0\n}')).toBe('.b { top: 0 }')
    })

    it('leaves the selectors of Buefy in a rule that it extends', () => {
        expect(strip('.a, .b .c:not(.a, .d), .a:hover { top: 0 }', '.a, .a:hover { top: 0 }')).toBe(
            '.b .c:not(.a, .d) { top: 0 }',
        )
    })

    it('tells rules in different media queries apart', () => {
        const css = '.a { top: 0 } @media print { .a { top: 0 } } @media screen { .a { top: 0 } }'
        expect(strip(css, '@media print { .a { top: 0 } }')).toBe(
            '.a { top: 0 } @media screen { .a { top: 0 } }',
        )
    })

    it('leaves other declarations for the same element', () => {
        expect(strip('.a { top: 0 } .a { top: 1px }', '.a { top: 0 }')).toBe('.a { top: 1px }')
    })

    // it can be there to win over a rule in between
    it('leaves a rule of Buefy that repeats one of Bulma', () => {
        expect(strip('.a { top: 0 } .b { top: 1px } .a { top: 0 }', '.a { top: 0 }')).toBe(
            '.b { top: 1px } .a { top: 0 }',
        )
    })

    it('removes only the keyframes of Bulma', () => {
        const [bulma, buefy] = ['a', 'b'].map((name) => `@keyframes ${name} { from { top: 0 } }`)
        expect(strip(`${bulma} ${buefy}`, bulma)).toBe(buefy)
        const changed = '@keyframes a { from { top: 1px } }'
        expect(strip(`${bulma} ${changed}`, bulma)).toBe(changed)
    })

    it('keeps the banner, but not the link to the source map', () => {
        const css = '/*! Buefy */\n.a { top: 0 }\n/*# sourceMappingURL=a.css.map */'
        expect(strip(css, '')).toBe('/*! Buefy */ .a { top: 0 }')
    })

    it.each(['.c { top: 0 }', '.a { top: 1px }', '@media print { .a { top: 0 } }'])(
        'fails if the stylesheet does not have the rule %s',
        (bulma) => {
            expect(() => stripBulma('.a { top: 0 }', bulma)).toThrow('is not in the stylesheet')
        },
    )
})

const compile = (source: string) =>
    compileString(source, {
        loadPaths: ['.', '../../../../node_modules'].map((path) =>
            fileURLToPath(new URL(path, import.meta.url)),
        ),
        quietDeps: true,
        logger: { warn: () => {} },
    }).css

/** Each declaration with its selector and what is around it, in the order of the stylesheet. */
const declarations = (css: string) => {
    const found: string[] = []
    postcss.parse(css).walkDecls((declaration) => {
        const around: string[] = []
        let { parent } = declaration.parent as Rule
        while (parent && parent.type === 'atrule') {
            around.unshift(`@${parent.name} ${parent.params}`)
            parent = parent.parent as typeof parent
        }
        for (const selector of (declaration.parent as Rule).selectors) {
            found.push(plain([...around, selector, declaration].join(' | ')))
        }
    })
    return found
}

// out here, because these take longer than a test may
const standalone = compile('@use "buefy";')
const only = stripBulma(standalone, compileBulmaParts())
const bulma = compile('@use "bulma/bulma";')
const complete = compile('@use "bulma/bulma"; @use "buefy";')

describe('buefy-only.css', () => {
    // Fails too if a Sass file of Buefy loads another file of Bulma that has rules. Add that one
    // to `bulmaParts`.
    it('has with Bulma exactly the rules of the complete stylesheet', () => {
        expect([...declarations(bulma), ...declarations(only)].sort()).toEqual(
            declarations(complete).sort(),
        )
    })

    it('has its rules in the order of the standalone stylesheet', () => {
        const all = declarations(standalone)
        let position = -1
        const misplaced = declarations(only).filter((declaration) => {
            const next = all.indexOf(declaration, position + 1)
            if (next < 0) return true
            position = next
            return false
        })
        expect(misplaced).toEqual([])
    })

    it('does not set the variables of Bulma that an app may have changed', () => {
        for (const name of [
            'navbar-height',
            'modal-z',
            'dropdown-menu-min-width',
            'skeleton-radius',
        ]) {
            expect(standalone).toContain(`--bulma-${name}:`)
            expect(only).not.toContain(`--bulma-${name}:`)
        }
    })

    it.each([
        '.dropdown .dropdown-menu .has-link a',
        '.progress-wrapper.is-not-native',
        '.taginput .taginput-container',
        '.b-sidebar .sidebar-background',
    ])('has what %s takes over from Bulma', (selector) => {
        const own = (css: string) => {
            const isOwn = (one: string) => one.startsWith(`${selector} |`)
            return declarations(css).filter(isOwn)
        }
        expect(own(only).length).toBeGreaterThan(4)
        expect(own(only)).toEqual(own(standalone))
    })
})
