import { createApp, h, type Component } from 'vue'
import { afterEach, describe, expect, it, onTestFinished } from 'vitest'

import Buefy, { type BuefyConfigOptions } from '../src'
import '../src/scss/versions/buefy-bulma-bundle.scss'
// the font that the docs use, to compare an adapter with what apps have today
import '@mdi/font/css/materialdesignicons.css'
// what Font Awesome's component for Vue adds to a page
import '@fortawesome/fontawesome-free/css/svg-with-js.css'
import './no-animations.css'
import { testIcons } from './app'
import { templateData, templates } from './templates'

const show = (
    template: string,
    options?: BuefyConfigOptions,
    components: Record<string, Component> = {},
) => {
    const host = document.createElement('div')
    document.body.append(host)
    const app = createApp({ data: templateData, template })
    Object.entries(components).forEach(([name, component]) => app.component(name, component))
    app.use(Buefy, options)
    app.mount(host)
    onTestFinished(() => {
        app.unmount()
        host.remove()
    })
    return host
}

/** Left, top, width and height of the component and of each icon box in it. */
const boxes = (host: Element) => {
    const { top, left } = host.getBoundingClientRect()
    return [host, ...host.querySelectorAll('.icon')].map((element) => {
        const box = element.getBoundingClientRect()
        // a hidden icon has no place
        if (!box.width && !box.height) return [0, 0, 0, 0]
        return [box.left - left, box.top - top, box.width, box.height]
    })
}

const sizes = ['is-small', '', 'is-medium', 'is-large']
const inSizes = (template: (size: string) => string) => sizes.map(template).join('')

const more: Record<string, string> = {
    'a table with details and sorting': `<b-table :data="rows" detailed default-sort="name"><b-table-column field="name" label="Name" sortable v-slot="{ row }">{{ row.name }}</b-table-column><b-table-column field="id" label="ID" sortable numeric v-slot="{ row }">{{ row.id }}</b-table-column></b-table>`,
    'icons in a text': `<p>Text ${inSizes((size) => `<b-icon icon="home" size="${size}" /> and `)}</p>`,
    buttons: inSizes(
        (size) =>
            `<b-button size="${size}" icon-left="home" icon-right="check">Home</b-button><b-button size="${size}" icon-left="home" />`,
    ),
    inputs: inSizes(
        (size) =>
            `<b-field label="Name" type="is-success"><b-input size="${size}" icon="home" /></b-field><b-input size="${size}" type="password" password-reveal icon-right="home" /><b-numberinput size="${size}" /><b-select size="${size}" icon="home"><option>One</option></b-select>`,
    ),
    'pickers and lists': inSizes(
        (size) =>
            `<b-datepicker size="${size}" icon="home" inline /><b-autocomplete size="${size}" :data="[]" icon="home" clearable model-value="a" /><b-taginput size="${size}" icon="home" :model-value="['a']" />`,
    ),
    tags: inSizes(
        (size) =>
            `<b-tag size="${size}" icon="home" closable close-icon="close">Tag</b-tag><b-tag size="${size}" closable>Tag</b-tag>`,
    ),
    'messages and notifications': inSizes(
        (size) =>
            `<b-message type="is-success" has-icon icon-size="${size}">Text</b-message><b-notification type="is-danger" has-icon icon-size="${size}" :closable="false">Text</b-notification>`,
    ),
    'pagination, steps and tabs': inSizes(
        (size) =>
            `<b-pagination size="${size}" :total="50" :model-value="2" /><b-steps size="${size}"><b-step-item label="One" icon="home" /><b-step-item label="Two" icon="check" /></b-steps><b-tabs size="${size}"><b-tab-item label="One" icon="home" /></b-tabs>`,
    ),
    rate: inSizes((size) => `<b-rate size="${size}" :model-value="2.5" />`),
    'tree and theme switcher': `<b-tree :data="[{ id: 1, label: 'A', children: [{ id: 2, label: 'B' }] }]" default-expand-all /><b-theme-switcher variant="dropdown" />`,
}
/**
 * Where an SVG may sit differently than the letter of the font, in pixels, and why. Everywhere
 * else, half a pixel of rounding is all.
 */
const known: Record<string, [tolerance: number, reason: string]> = {
    // Firefox places the letter half a pixel lower than Chrome, and a whole one in a message
    'icons in a text': [1.5, 'the baseline of the font depends on the size'],
    tags: [1.5, 'the baseline of the font depends on the size'],
    'messages and notifications': [3, 'the baseline of the font depends on the size'],
    rate: [16, 'a medium star is 2rem wide, and the font makes it 2.25rem'],
    'a menu with default icons': [2, 'a link of a menu has its own line height'],
    'a menu with is-medium icons': [3, 'a link of a menu has its own line height'],
    'a menu with is-large icons': [5, 'a link of a menu has its own line height'],
}

describe('an adapter in place of the icon font', () => {
    const all = { ...templates, ...more }
    for (const size of sizes) {
        all[`a menu with ${size || 'default'} icons`] =
            `<b-menu><b-menu-list label="Menu" icon="home"><b-menu-item label="Item" icon="home" size="${size}" /></b-menu-list></b-menu>`
    }

    it.each(Object.keys(all))('keeps the layout of %s', async (name) => {
        await document.fonts.load('24px "Material Design Icons"')
        const template = `<div style="width: 800px">${all[name]}</div>`
        const font = show(template)
        const adapter = show(template, { icons: testIcons })
        // all of them come from an adapter, or the test compares the font with itself
        expect(font.querySelectorAll('.has-adapter-icon')).toHaveLength(0)
        expect(adapter.querySelectorAll('.icon:not(.has-adapter-icon) > i')).toHaveLength(0)

        const before = boxes(font.firstElementChild!)
        const after = boxes(adapter.firstElementChild!)
        expect(after).toHaveLength(before.length)
        const difference = Math.max(
            ...after.flatMap((box, i) => box.map((edge, j) => Math.abs(edge - before[i][j]))),
        )
        expect(difference).toBeLessThanOrEqual(known[name]?.[0] ?? 0.5)
    })

    it('makes a table row with a detail arrow as high as the font does', async () => {
        await document.fonts.load('24px "Material Design Icons"')
        const row = (host: Element) => host.querySelector('tbody tr')!.getBoundingClientRect()
        const font = show(more['a table with details and sorting'])
        const adapter = show(more['a table with details and sorting'], { icons: testIcons })
        expect(row(adapter).height).toBe(row(font).height)
    })
})

describe('the size of an icon of an adapter', () => {
    const svgSizes = (host: Element) =>
        Array.from(host.querySelectorAll('.icon > svg'), (svg) => {
            const { width, height } = svg.getBoundingClientRect()
            return [width, height]
        })

    it('is the text size if small, and 24, 32 and 48 pixels otherwise', () => {
        const host = show(
            `<p style="font-size: 20px">${inSizes((size) => `<b-icon icon="home" size="${size}" />`)}</p>`,
            { icons: testIcons },
        )
        expect(svgSizes(host)).toEqual([
            [20, 20],
            [24, 24],
            [32, 32],
            [48, 48],
        ])
    })

    it('follows the CSS variables', () => {
        const host = show(
            `<p style="--bulma-icon-adapter-size: 20px; --bulma-icon-adapter-size-medium: 36px">
                <b-icon icon="home" /><b-icon icon="home" size="is-medium" />
            </p>`,
            { icons: testIcons },
        )
        expect(svgSizes(host)).toEqual([
            [20, 20],
            [36, 36],
        ])
    })

    // Bulma makes the box of the icon as high as the input, and an SVG fills its box otherwise
    it.each(sizes)('stays below the height of an input that is %s', (size) => {
        const host = show(
            `<b-input size="${size}" icon="home" type="password" password-reveal />`,
            { icons: testIcons },
        )
        const input = host.querySelector('input')!.getBoundingClientRect()
        const [left, right] = svgSizes(host)
        expect(left[1]).toBeLessThan(input.height * 0.75)
        expect(right).toEqual(left)
        for (const svg of host.querySelectorAll('svg')) {
            const box = svg.getBoundingClientRect()
            expect(box.top).toBeGreaterThan(input.top)
            expect(box.bottom).toBeLessThan(input.bottom)
        }
    })
})

describe('the forms that an adapter can answer with', () => {
    const painted = (svg: SVGGraphicsElement) => {
        const { width, height } = svg.getBBox()
        return width > 0 && height > 0
    }

    it('draws a path in the color of the text', () => {
        const host = show(`<b-icon icon="check" both type="is-danger" />`, { icons: testIcons })
        const path = host.querySelector('path')!
        expect(painted(path)).toBe(true)
        expect(getComputedStyle(path).fill).toBe(
            getComputedStyle(host.querySelector('.icon')!).color,
        )
    })

    it('draws a symbol of a sprite in the page', () => {
        const sprite = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
        sprite.innerHTML = `<symbol id="sprite-home" viewBox="0 0 24 24"><path d="M3,12L12,3L21,12V21H3Z" /></symbol>`
        sprite.style.display = 'none'
        document.body.append(sprite)
        onTestFinished(() => sprite.remove())
        const host = show(`<b-icon icon="home" size="is-large" />`, {
            icons: ({ name }) => ({ use: `#sprite-${name}` }),
        })
        const svg = host.querySelector<SVGSVGElement>('.icon > svg')!
        expect(painted(svg)).toBe(true)
        expect(svg.getBoundingClientRect().width).toBe(48)
    })

    it('draws a symbol of a sprite file', async () => {
        const host = show(`<b-icon icon="home" />`, {
            icons: ({ name }) => ({ use: `/test-browser/icons.svg#${name}`, stroke: true }),
        })
        const svg = host.querySelector<SVGSVGElement>('.icon > svg')!
        // the file loads after the page, and slowly when the whole suite runs
        await expect.poll(() => painted(svg), { timeout: 10_000 }).toBe(true)
        expect(getComputedStyle(svg).fill).toBe('none')
        expect(getComputedStyle(svg).strokeWidth).toBe('2px')
    })

    it('shows the text of a font that draws words as icons', () => {
        const host = show(`<b-icon icon="home" />`, {
            icons: ({ name }) => ({ class: 'some-font', text: name }),
        })
        const icon = host.querySelector('.icon > i')!
        expect(icon.textContent).toBe('home')
        expect(icon.getBoundingClientRect().width).toBeGreaterThan(0)
        expect(icon.getAttribute('aria-hidden')).toBe('true')
    })

    it('leaves the lines of a component to it, if the adapter says so', () => {
        const Lines = {
            render: () =>
                h(
                    'svg',
                    { viewBox: '0 0 24 24', fill: 'none', stroke: 'red', 'stroke-width': 1.5 },
                    [h('path', { d: 'M3,12H21' })],
                ),
        }
        const filled = show(`<b-icon icon="line" />`, { icons: () => ({ component: Lines }) })
        expect(getComputedStyle(filled.querySelector('svg')!).strokeWidth).toBe('0px')
        const drawn = show(`<b-icon icon="line" />`, {
            icons: () => ({ component: Lines, stroke: true }),
        })
        // what the library set, and not a width of Buefy
        expect(getComputedStyle(drawn.querySelector('svg')!).strokeWidth).toBe('1.5px')
        expect(getComputedStyle(drawn.querySelector('svg')!).fill).toBe('none')
        expect(getComputedStyle(drawn.querySelector('svg')!).stroke).toBe('rgb(255, 0, 0)')
    })
})

describe('the styles of components that expect the letter of a font', () => {
    describe.each(['ltr', 'rtl'])('show a part of a star of Rate in %s', (dir) => {
        const Star = {
            template: `<svg class="svg-inline--fa" viewBox="0 0 576 512"><path d="M288 0L576 512H0z" /></svg>`,
        }
        it.each<[string, BuefyConfigOptions]>([
            ['the icon font', {}],
            ['an adapter', { icons: testIcons }],
            ['an adapter with a component', { icons: () => ({ component: Star }) }],
            ['a component of the app', { defaultIconComponent: 'app-star' }],
        ])('as large as the whole one, with %s', async (_, options) => {
            await document.fonts.load('24px "Material Design Icons"')
            // only a Rate that is disabled shows a part
            const host = show(
                `<div dir="${dir}">${inSizes((size) => `<b-rate :model-value="2.4" disabled size="${size}" />`)}</div>`,
                options,
                { 'app-star': Star },
            )
            const parts = Array.from(host.querySelectorAll('.is-half'))
            expect(parts).toHaveLength(sizes.length)
            parts.forEach((part) => {
                const whole = part.previousElementSibling!.firstElementChild!
                const icon = part.querySelector('.icon')!.firstElementChild!
                const [a, b] = [whole, icon].map((element) => element.getBoundingClientRect())
                const { left, top, width, height } = a
                const shift = [b.left - left, b.top - top, b.width - width, b.height - height]
                expect(Math.max(...shift.map(Math.abs))).toBeLessThan(0.5)
                expect(a.width).toBeGreaterThan(10)

                const box = part.getBoundingClientRect()
                const star = part.parentElement!.getBoundingClientRect()
                expect(box.width).toBeCloseTo(star.width * 0.4, 0)
                const side = dir === 'rtl' ? 'right' : 'left'
                expect(box[side]).toBeCloseTo(star[side], 0)
                expect(getComputedStyle(part).overflow).toBe('hidden')
                expect(getComputedStyle(icon).color).not.toBe(getComputedStyle(whole).color)
            })
        })
    })

    it('keep the color of a part of a star of Rate, if an app colors all its icons', () => {
        const host = show(
            `<component is="style">.rate .rate-item .icon { color: rgb(0, 0, 255) }</component>
            <b-rate :model-value="2.4" disabled />`,
        )
        const part = host.querySelector('.is-half')!
        expect(getComputedStyle(part).color).not.toBe('rgb(0, 0, 255)')
        expect(getComputedStyle(part.querySelector('i')!).color).toBe(getComputedStyle(part).color)
    })

    it('take the part of a star of Rate out of the flow in every state', () => {
        const host = show(`<b-rate :model-value="2.4" disabled />`)
        const part = host.querySelector('.is-half')!
        // such as in the moment when a Rate is disabled under the pointer
        part.parentElement!.className = 'rate-item set-on'
        expect(getComputedStyle(part).position).toBe('absolute')
        expect(getComputedStyle(part).overflow).toBe('hidden')
    })

    it.each(['is-small', 'is-medium', 'is-large'])(
        'size the icons of a Tree that %s',
        async (size) => {
            await document.fonts.load('24px "Material Design Icons"')
            const template = `<div style="width: 800px"><b-tree size="${size}" :data="[{ id: 1, label: 'A', children: [{ id: 2, label: 'B' }] }]" default-expand-all /></div>`
            const font = boxes(show(template).firstElementChild!)
            const host = show(template, { icons: testIcons })
            expect(host.querySelectorAll('.has-adapter-icon').length).toBeGreaterThan(1)
            const adapter = boxes(host.firstElementChild!)
            expect(adapter).toHaveLength(font.length)
            adapter.forEach((box, i) =>
                box.forEach((edge, j) => expect(Math.abs(edge - font[i][j])).toBeLessThan(1)),
            )
            // the icon itself follows the text size of the tree too
            const svg = host.querySelector('.has-adapter-icon > svg')!
            const fontSize = parseFloat(getComputedStyle(host.querySelector('.b-tree')!).fontSize)
            expect(svg.getBoundingClientRect().width).toBeCloseTo(fontSize * 1.5, 1)
        },
    )
})

describe('what BIcon does for an icon of an adapter', () => {
    afterEach(() => {
        document.documentElement.removeAttribute('dir')
    })

    const flipped = (element: Element) =>
        getComputedStyle(element).transform.startsWith('matrix(-1')

    it.each([
        ['Pagination', `<b-pagination :total="50" :model-value="2" />`, 2],
        ['Steps', `<b-steps><b-step-item label="One" /><b-step-item label="Two" /></b-steps>`, 2],
        [
            'Carousel',
            `<b-carousel aria-previous-label="Previous" aria-next-label="Next" :arrow-hover="false"><b-carousel-item>One</b-carousel-item><b-carousel-item>Two</b-carousel-item></b-carousel>`,
            2,
        ],
        ['Table', more['a table with details and sorting'], 2],
        [
            'Tree',
            `<b-tree :data="[{ id: 1, label: 'A', children: [{ id: 2, label: 'B' }] }]" />`,
            1,
        ],
    ])('turns the arrows of %s around in a right-to-left page', (_name, template, count) => {
        const arrows = (host: Element) =>
            Array.from(host.querySelectorAll('[class*="b-icon-points-"]'))
        const ltr = arrows(show(template, { icons: testIcons }))
        expect(ltr).toHaveLength(count)
        expect(ltr.map(flipped)).not.toContain(true)

        document.documentElement.dir = 'rtl'
        const rtl = arrows(show(template, { icons: testIcons }))
        expect(rtl).toHaveLength(count)
        expect(rtl.map(flipped)).not.toContain(false)
    })

    it('does not turn an icon without a side', () => {
        document.documentElement.dir = 'rtl'
        const host = show(more['a table with details and sorting'], { icons: testIcons })
        expect(flipped(host.querySelector('.sort-icon > svg')!)).toBe(false)
    })
})
