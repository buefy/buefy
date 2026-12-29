import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { commands, page } from 'vitest/browser'

import './no-animations.css'
import { load, show } from './looks'
// the CSS of an app with Tailwind, see `input.css` next to it
import tailwind from './tailwind/output.css?raw'
import { templates } from './templates'

// The setup is the one of the page about Tailwind in the docs. The order of the tests' stylesheets
// is the one that a bundler makes of the `@import`s there.
const layers = '@layer theme, base, buefy, components, utilities;'

let complete: string
let noReset: string
let buefy: string

beforeAll(async () => {
    const inLayer = (css: string) => `@layer buefy {${css.replace(/@charset [^;]*;/, '')}}`
    complete = await commands.compileVersion('buefy-bulma-bundle')
    noReset = inLayer(await commands.compileVersion('buefy-no-reset'))
    buefy = inLayer(await commands.compileVersion('buefy-no-reset-no-spacing'))
}, 120_000)

const find = (selector: string) => document.querySelector(selector)!
const style = (selector: string) => getComputedStyle(find(selector))

describe('Buefy next to Tailwind', () => {
    const root = document.documentElement

    afterEach(async () => {
        root.removeAttribute('data-theme')
        document.body.style.minHeight = ''
        await page.viewport(1200, 800)
    })

    /** Pictures of the page on a computer, on a phone, and in dark mode. */
    const takePictures = async () => {
        const pictures: string[] = []
        for (const [width, theme] of [
            [1200, 'light'],
            [400, 'light'],
            [1200, 'dark'],
        ] as const) {
            root.dataset.theme = theme
            await page.viewport(width, 800)
            pictures.push(await page.screenshot({ save: false }))
        }
        return pictures
    }

    const cases: Record<string, string> = {
        ...templates,
        // these would close or move while the pictures are taken
        BToast: `<b-toast message="Saved" indefinite />`,
        BSnackbar: `<b-snackbar message="Saved" indefinite />`,
        BCarousel: templates.BCarousel.replace('<b-carousel ', '<b-carousel :autoplay="false" '),
        BCarouselItem: templates.BCarouselItem.replace(
            '<b-carousel ',
            '<b-carousel :autoplay="false" ',
        ),
        'buttons of all kinds': `<b-button v-for="type in ['', 'is-primary', 'is-link is-light', 'is-danger']" :type="type">A</b-button>
            <b-button v-for="size in ['is-small', 'is-medium', 'is-large']" :size="size" outlined type="is-info">A</b-button>
            <b-button rounded inverted type="is-success">A</b-button><b-button loading>A</b-button><b-button disabled>A</b-button>`,
        'fields in a form': `<b-field label="Name" horizontal message="Text"><b-input icon="check" /></b-field>
            <b-field grouped><b-input type="textarea" /><b-button>A</b-button></b-field>
            <b-field label="City" label-position="on-border"><b-input password-reveal type="password" model-value="a" /></b-field>
            <b-field><b-select placeholder="Pick" icon="check" /><b-numberinput controls-position="compact" /></b-field>`,
        'an open menu': `<b-dropdown inline><b-dropdown-item paddingless>A</b-dropdown-item>
            <b-dropdown-item separator /><b-dropdown-item custom>B</b-dropdown-item>
            <b-dropdown-item has-link><a href="/">C</a></b-dropdown-item></b-dropdown>`,
        'a table with borders': `<b-table :data="rows" bordered striped narrowed :selected="rows[0]" sticky-header>
            <b-table-column field="name" label="Name" sticky v-slot="{ row }">{{ row.name }}</b-table-column></b-table>`,
        'a table with a search in it': `<b-table :data="rows">
            <b-table-column field="name" label="Name" searchable>
                <template #searchable><b-input model-value="A" /><b-select model-value="a"><option value="a">A</option></b-select></template>
                <template #default="{ row }">{{ row.name }}</template>
            </b-table-column></b-table>`,
        'tabs of all kinds': `<b-tabs v-for="type in ['is-boxed', 'is-toggle', 'is-toggle-rounded']" :type="type">
            <b-tab-item label="A" icon="check">A</b-tab-item><b-tab-item label="B">B</b-tab-item></b-tabs>`,
        'a modal with a card': `<b-modal model-value has-modal-card><div class="modal-card">
            <header class="modal-card-head"><p class="modal-card-title">A</p></header>
            <section class="modal-card-body">B</section></div></b-modal>`,
        'content of Bulma': `<div class="content"><h1>A</h1><p>B <code>C</code> <a href="/">D</a></p><ul><li>E</li></ul>
            <table><tr><th>F</th><td>G</td></tr></table><hr><blockquote>H</blockquote></div>`,
    }

    // Tailwind's reset removes the space for descenders below the triangle, which makes it 6px lower
    const same = Object.keys(cases).filter((name) => name !== 'BColorpicker')

    // A busy computer can take a picture before all is painted. A real difference is there each time.
    it.each(same)('keeps the look of %s', { retry: 2 }, async (name) => {
        show(cases[name])
        // else the picture ends with the content, and most overlays are outside of it
        document.body.style.minHeight = '100vh'

        const unload = load(complete)
        const expected = await takePictures()
        unload()
        load(layers, tailwind, buefy)
        const pictures = await takePictures()
        // not the pictures themselves, because those are long texts
        expect(pictures.map((picture, index) => picture === expected[index])).toEqual([
            true,
            true,
            true,
        ])
    })

    it('makes nothing in a colorpicker bigger or smaller, only the space below the triangle', () => {
        show(templates.BColorpicker)
        const heights = () =>
            [
                '.colorpicker .dropdown-content',
                '.b-colorpicker-triangle',
                '.colorpicker-footer',
            ].map((selector) => find(selector).getBoundingClientRect().height)
        const unload = load(complete)
        const [menu, ...parts] = heights()
        unload()
        load(layers, tailwind, buefy)
        const [menuNow, ...partsNow] = heights()
        expect(partsNow).toEqual(parts)
        expect(Math.abs(menu - menuNow)).toBeLessThan(10)
    })
})

describe('utilities of Tailwind', () => {
    const spacing = [...tailwind.matchAll(/^ {4}\.([mp][trblxy]?-(?:\d|auto)) \{/gm)].map(
        ([, name]) => name,
    )
    const spaces = () =>
        Array.from(document.querySelectorAll('.parent > div'), (element) => {
            const { margin, padding } = getComputedStyle(element)
            return `${element.className} ${margin} ${padding}`
        })

    it('set the spacing that they set without Buefy', () => {
        show(
            `<div class="parent">${spacing.map((name) => `<div class="${name}"></div>`).join('')}</div>`,
        )
        const unload = load(layers, tailwind)
        const expected = spaces()
        // each with 0 to 6, and auto for margins
        expect(expected).toHaveLength(105)
        expect(expected).toContain('p-6 0px 24px')
        unload()

        const unloadBoth = load(layers, tailwind, buefy)
        expect(spaces()).toEqual(expected)
        unloadBoth()
        // why there is a stylesheet without them
        load(layers, tailwind, noReset)
        expect(spaces()).toContain('p-6 0px 48px')
    })

    it('change components of Buefy', async () => {
        show(`<b-button type="is-primary" class="rounded-full bg-rose-600 hover:bg-rose-700 text-white p-6">A</b-button>
            <b-field><b-input class="w-64" /></b-field><b-notification class="m-6">B</b-notification>
            <p class="title text-3xl">C</p>`)
        const unload = load(layers, tailwind, buefy)
        const { backgroundColor } = style('.button')
        expect(style('.button').padding).toBe('24px')
        expect(style('.button').color).toBe('rgb(255, 255, 255)')
        expect(parseFloat(style('.button').borderTopLeftRadius)).toBeGreaterThan(1000)
        expect(style('.control').width).toBe('256px')
        expect(style('.notification').margin).toBe('24px')
        expect(style('.title').fontSize).toBe('30px')
        await page.getByRole('button', { name: 'A' }).hover()
        expect(style('.button').backgroundColor).not.toBe(backgroundColor)
        unload()

        // without a layer, Buefy wins
        load(layers, tailwind, complete)
        expect(style('.button').padding).not.toBe('24px')
        expect(style('.title').fontSize).toBe('32px')
    })

    it('lose to the helpers of Bulma, even with an exclamation mark', () => {
        show(`<p id="a" class="has-text-danger text-white">A</p><p id="b" class="has-text-danger text-white!">B</p>
            <p id="c" class="has-text-danger">C</p><p id="d" class="is-hidden flex">D</p>`)
        load(layers, tailwind, buefy)
        expect(style('#c').color).not.toBe('rgb(255, 255, 255)')
        expect(style('#a').color).toBe(style('#c').color)
        expect(style('#b').color).toBe(style('#c').color)
        expect(style('#d').display).toBe('none')
    })

    it('follow the theme of Buefy with the variant of the docs', async () => {
        show('<div class="dark:bg-black"></div>')
        load(layers, tailwind, buefy)
        const isDark = () => [
            style('.dark\\:bg-black').backgroundColor === 'rgb(0, 0, 0)',
            // Buefy
            style('html').colorScheme === 'dark' ||
                parseFloat(style('html').getPropertyValue('--bulma-scheme-main-l')) < 50,
        ]
        const root = document.documentElement
        try {
            for (const system of ['light', 'dark'] as const) {
                await commands.emulateColorScheme(system)
                const isSystemDark = system === 'dark'
                expect(isDark()).toEqual([isSystemDark, isSystemDark])
                root.dataset.theme = 'dark'
                expect(isDark()).toEqual([true, true])
                root.dataset.theme = 'light'
                expect(isDark()).toEqual([false, false])
                root.removeAttribute('data-theme')
            }
        } finally {
            root.removeAttribute('data-theme')
            await commands.emulateColorScheme(null)
        }
    })
})

// What the docs say about the five names that are left
describe('names that both have', () => {
    describe('collapse', () => {
        const visibility = (selector = '.collapse') => style(selector).visibility

        it('hides the one of Buefy with the stylesheet that has no rule for it', () => {
            show(templates.BCollapse)
            load(layers, tailwind, noReset)
            expect(visibility()).toBe('collapse')
        })

        it.each([
            ['', true],
            [':model-value="false"', false],
            ['position="is-bottom"', true],
            ['class="is-visible-row"', true],
        ])('leaves a b-collapse %s visible', (attributes, isOpen) => {
            show(`<b-collapse ${attributes}><template #trigger>Open</template>Content</b-collapse>`)
            load(layers, tailwind, buefy)
            expect(visibility()).toBe('visible')
            expect(visibility('.collapse-trigger')).toBe('visible')
            expect(style('.collapse-content').display === 'none').toBe(!isOpen)
        })

        it('leaves one without a trigger visible', () => {
            show('<b-collapse>Content</b-collapse>')
            load(layers, tailwind, buefy)
            expect(visibility('.collapse-content')).toBe('visible')
        })

        it('lets an app hide it with a class, `v-show`, a parent or an important style', async () => {
            show(`<b-collapse class="invisible">A</b-collapse><b-collapse class="md:invisible">B</b-collapse>
                <div class="invisible"><b-collapse id="inside">C</b-collapse></div>
                <b-collapse class="hidden" /><b-collapse id="show" v-show="false" />
                <b-collapse id="plain" style="visibility: hidden">D</b-collapse>
                <b-collapse id="important" style="visibility: hidden !important">E</b-collapse>
                <b-collapse class="own">F</b-collapse><b-collapse class="own-important">G</b-collapse>`)
            load(
                layers,
                tailwind,
                buefy,
                '.own { visibility: hidden } .own-important { visibility: hidden !important }',
            )
            expect(visibility('.collapse.invisible')).toBe('hidden')
            expect(visibility('.md\\:invisible')).toBe('hidden')
            expect(visibility('#inside')).toBe('hidden')
            expect(style('.collapse.hidden').display).toBe('none')
            expect(style('#show').display).toBe('none')
            expect(visibility('#important')).toBe('hidden')
            // what the docs warn about: a style that is important in a layer wins over these
            expect(visibility('#plain')).toBe('visible')
            expect(visibility('.own')).toBe('visible')
            expect(visibility('.own-important')).toBe('visible')
        })

        it('still works on a row of an app', () => {
            show('<table><tbody><tr class="collapse"><td>A</td></tr></tbody></table>')
            load(layers, tailwind, buefy)
            expect(visibility('tr')).toBe('collapse')
        })
    })

    it('lets an app set the space between the cells of a table', () => {
        show(templates.BTable)
        load(`table { border-spacing: 3px }`, buefy.replace('@layer buefy {', '').slice(0, -1))
        expect(style('.b-table .table').borderSpacing).toBe('3px')
    })

    it('adds what only Bulma sets to the other four', () => {
        show(`<div><div class="block" id="block">A</div><div class="grid" id="grid">B</div>
            <div class="grid grid-cols-3 gap-8" id="columns">C</div>
            <div class="container" id="container">D</div>
            <div class="table" id="table">E</div></div>`)
        const unload = load(layers, tailwind)
        expect(style('#block').marginBottom).toBe('0px')
        expect(style('#grid').columnGap).toBe('normal')
        expect(style('#container').maxWidth).toBe('1024px')
        expect(style('#container').marginLeft).toBe('0px')
        expect(style('#table').backgroundColor).toBe('rgba(0, 0, 0, 0)')
        unload()

        load(layers, tailwind, buefy)
        expect(style('#block').marginBottom).toBe('24px')
        expect(style('#grid').columnGap).toBe('12px')
        expect(style('#grid').gridTemplateColumns.split(' ').length).toBeGreaterThan(1)
        // a utility for the same thing wins
        expect(style('#columns').columnGap).toBe('32px')
        expect(style('#columns').gridTemplateColumns.split(' ')).toHaveLength(3)
        expect(style('#container').maxWidth).toBe('1024px')
        expect(parseFloat(style('#container').marginLeft)).toBeGreaterThan(0)
        expect(style('#table').display).toBe('table')
        expect(style('#table').backgroundColor).not.toBe('rgba(0, 0, 0, 0)')
    })
})
