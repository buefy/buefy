// @vitest-environment node
/**
 * Keeps the CSS variables that the docs name, and the values that the theme
 * generator starts from, in step with the stylesheet. A name that nothing
 * defines, or a variable that nothing reads, changes nothing when a user sets it.
 */
import { fileURLToPath } from 'node:url'
import { compile } from 'sass'
import { beforeAll, describe, expect, it } from 'vitest'

import dialogVariables from '../components/dialog/variables/dialog'
import * as cssVariables from './variables/css-variables'
import * as typography from './variables/typography'
import * as cssUsage from './usage/css-variables'
import * as typographyUsage from './usage/typography'
import generator from './examples/ExThemePreview.vue?raw'

const fromHere = (path: string) => fileURLToPath(new URL(path, import.meta.url))

let css = ''

beforeAll(() => {
    // From source, so that the library doesn't have to be built first
    css = compile(fromHere('../../../../buefy/src/scss/versions/buefy-bulma-bundle.scss'), {
        loadPaths: [fromHere('../../../../../node_modules')],
        logger: { warn: () => {} },
    }).css
}, 60_000)

const names = (...sources: unknown[]) => [
    ...new Set(JSON.stringify(sources).match(/--bulma-[a-z0-9-]*[a-z0-9]/g)),
]

/** The value that the light theme on `:root` gives a variable, which comes first. */
const value = (name: string) => css.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1]

describe('CSS variables in the docs', () => {
    it('in the tables are read by the stylesheet', () => {
        const unread = names(cssVariables, typography, dialogVariables).filter(
            (name) => !new RegExp(`var\\(${name}[,)]`).test(css),
        )
        expect(unread).toEqual([])
    })

    it('in the examples exist', () => {
        const missing = names(cssUsage, typographyUsage, generator)
            // `--bulma-{name}-h` and the like in the generator are put together at runtime
            .filter((name) => name !== '--bulma' && !value(name) && !css.includes(`var(${name})`))
        expect(missing).toEqual([])
    })

    it.each(['primary', 'success', 'danger', 'warning'])(
        'starts the theme generator from the %s color of Bulma',
        (name) => {
            const hex = generator.match(new RegExp(`${name}Hex: '#([0-9a-f]{6})'`))![1]
            const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
            const max = Math.max(r, g, b)
            const min = Math.min(r, g, b)
            const d = max - min
            const l = (max + min) / 2
            const h =
                max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
            expect({
                h: `${Math.round(h * 60)}deg`,
                s: `${Math.round((d / (1 - Math.abs(2 * l - 1))) * 100)}%`,
                l: `${Math.round(l * 100)}%`,
            }).toEqual({
                h: value(`--bulma-${name}-h`),
                s: value(`--bulma-${name}-s`),
                l: value(`--bulma-${name}-l`),
            })
        },
    )

    it('starts the theme generator from the radius of Bulma', () => {
        const radius = Number(generator.match(/radius: (\d+),/)![1])
        expect(`${radius / 16}rem`).toBe(value('--bulma-radius'))
    })
})
