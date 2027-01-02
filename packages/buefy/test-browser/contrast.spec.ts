import axe from 'axe-core'
import { beforeEach, describe, expect, it, onTestFinished } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { nextTick } from 'vue'

import { getContrastBehind } from './get-contrast'
import { mount } from './mount'
import './no-animations.css'

const typesWithShades = ['is-dark', 'is-light', 'is-link', 'is-link is-dark', 'is-link is-light']

// The text of `is-dark` and `is-light` took the color of the page (#4716)
it.each(['light', 'dark'])('has readable text in the %s theme', async (theme) => {
    document.documentElement.dataset.theme = theme
    onTestFinished(() => {
        delete document.documentElement.dataset.theme
    })
    mount(
        `<main>
            <template v-for="type in types" :key="type">
                <b-notification :type="type" :closable="false">Text</b-notification>
                <b-tag :type="type">Text</b-tag>
            </template>
        </main>`,
        { types: typesWithShades },
    )
    const { violations, passes } = await axe.run(document.body, { runOnly: ['color-contrast'] })
    const low = violations.flatMap(({ nodes }) => nodes.map(({ html }) => html))
    expect(low).toEqual([])
    expect(passes[0].nodes).toHaveLength(typesWithShades.length * 2)
})

// The text and the border had the color of the page
it.each(['light', 'dark'])('shows an outlined button without a type in the %s theme', (theme) => {
    document.documentElement.dataset.theme = theme
    onTestFinished(() => {
        delete document.documentElement.dataset.theme
    })
    mount(`<main>
        <b-button>Text</b-button>
        <b-button outlined>Text</b-button>
        <b-button type="is-primary" outlined>Text</b-button>
    </main>`)
    const [plain, outlined, primary] = Array.from(
        document.querySelectorAll('main button'),
        (button) => getComputedStyle(button),
    )
    expect(outlined.color).toBe(plain.color)
    expect(outlined.borderColor).toBe(plain.color)
    // a type keeps its own color
    expect(primary.color).toBe('rgb(0, 209, 178)')
})

// The colors for the focus were empty, so the text of `is-toggle` was light on the page
it.each(['', 'is-boxed', 'is-toggle'])('keeps the look of a "%s" tab in focus', async (type) => {
    mount(
        `<b-tabs :type="type">
            <b-tab-item label="One">1</b-tab-item>
            <b-tab-item label="Two">2</b-tab-item>
        </b-tabs>`,
        { type },
    )
    await nextTick()
    const tab = document.querySelector<HTMLElement>('.tabs li.is-active a')!
    const look = () => {
        const { color, backgroundColor, borderColor } = getComputedStyle(tab)
        return { color, backgroundColor, borderColor }
    }
    const before = look()
    tab.focus()
    expect(document.activeElement).toBe(tab)
    expect(look()).toEqual(before)
})

it('outlines a tab that has the focus from the keyboard', async () => {
    mount(`<main>
        <button>Before</button>
        <b-tabs type="is-toggle"><b-tab-item label="One">1</b-tab-item></b-tabs>
    </main>`)
    await nextTick()
    const tab = document.querySelector<HTMLElement>('.tabs a')!
    await userEvent.click(tab)
    expect(document.activeElement).toBe(tab)
    expect(getComputedStyle(tab).outlineStyle).toBe('none')
    document.querySelector<HTMLElement>('main > button')!.focus()
    await userEvent.keyboard('{Tab}')
    expect(document.activeElement).toBe(tab)
    expect(getComputedStyle(tab).outlineStyle).toBe('solid')
})

// It was white in both
it.each([
    ['light', 'rgba(255, 255, 255, 0.5)'],
    ['dark', 'rgba(20, 22, 26, 0.5)'],
])('covers the page with the background of the %s theme while loading', (theme, color) => {
    document.documentElement.dataset.theme = theme
    onTestFinished(() => {
        delete document.documentElement.dataset.theme
    })
    mount(`<b-loading :model-value="true" />`)
    const { backgroundColor } = getComputedStyle(document.querySelector('.loading-background')!)
    expect(backgroundColor).toBe(color)
})

/** Adds the CSS of an app until the test ends. */
const addStyle = (css: string) => {
    const style = document.createElement('style')
    style.textContent = css
    document.head.append(style)
    onTestFinished(() => style.remove())
}

/** Shows the page in a theme until the test ends, and optionally with another primary color. */
const useTheme = (theme: string, [h, s, l, invert]: string[] = []) => {
    document.documentElement.dataset.theme = theme
    if (h) {
        addStyle(`:root {
            --bulma-primary-h: ${h};
            --bulma-primary-s: ${s};
            --bulma-primary-l: ${l};
            --bulma-primary-invert-l: ${invert};
        }`)
    }
    onTestFinished(() => {
        delete document.documentElement.dataset.theme
    })
}
const find = (selector: string) => document.querySelector(selector)!

const themes = ['light', 'dark']
const primaryColors: Record<string, string[]> = {
    usual: [],
    purple: ['257deg', '60%', '59%', '100%'],
    yellow: ['48deg', '100%', '67%', '17%'],
}
const themesAndColors = themes.flatMap((theme) =>
    Object.keys(primaryColors).map((color) => [theme, color]),
)

describe.each(themesAndColors)('in the %s theme with the %s primary color', (theme, color) => {
    const date = (day: number) => new Date(2026, 6, day)

    it('has readable days in a chosen range', () => {
        useTheme(theme, primaryColors[color])
        mount(
            `<b-datepicker v-model="range" :focused-date="range[0]"
                range inline nearby-selectable-month-days />`,
            { range: [date(8), date(17)] },
        )
        expect(getContrastBehind(find('.is-within-selected'))).toBeGreaterThan(4.5)
        expect(getContrastBehind(find('.is-first-selected'))).toBeGreaterThan(4.5)
        expect(getContrastBehind(find('.is-nearby.is-selectable'))).toBeGreaterThan(4.5)
        expect(getContrastBehind(find('.datepicker-header .datepicker-cell'))).toBeGreaterThan(4.5)
    })

    it.each(['date', 'month'])(
        'has readable ends while a range of type "%s" is chosen',
        async (type) => {
            useTheme(theme, primaryColors[color])
            mount(`<b-datepicker :type="type" :focused-date="date" range inline />`, {
                type: type === 'month' ? type : undefined,
                date: date(8),
            })
            const cells = document.querySelectorAll('.datepicker-body a.datepicker-cell')
            await userEvent.click(cells[4])
            await userEvent.hover(cells[8])
            expect(getContrastBehind(find('.is-first-hovered'))).toBeGreaterThan(4.5)
            expect(getContrastBehind(find('.is-last-hovered'))).toBeGreaterThan(4.5)
        },
    )

    it('has a readable number in a completed step', async () => {
        useTheme(theme, primaryColors[color])
        mount(`<b-steps :model-value="1">
            <b-step-item label="One" step="1" />
            <b-step-item label="Two" step="2" />
        </b-steps>`)
        await nextTick()
        expect(getContrastBehind(find('.is-previous .step-marker'))).toBeGreaterThan(4.5)
    })
})

// An app that always has a white calendar sets these two. The color for the days is then also right for
// the days between, and the color for strong text would be white in the dark theme
it.each(themes)(
    'has readable days in a range on the white calendar of an app in the %s theme',
    (theme) => {
        useTheme(theme)
        addStyle(`.datepicker {
        --bulma-datepicker-background-color: #fff;
        --bulma-datepicker-item-color: #333;
    }`)
        mount(`<b-datepicker v-model="range" :focused-date="range[0]" range inline />`, {
            range: [new Date(2026, 6, 8), new Date(2026, 6, 17)],
        })
        const day = find('.is-within-selected')
        expect(getComputedStyle(day).color).toBe('rgb(51, 51, 51)')
        expect(getContrastBehind(day)).toBeGreaterThan(4.5)
    },
)

it('keeps the color that an app sets for the number of completed steps', async () => {
    document.documentElement.style.setProperty('--bulma-step-previous-color', 'rgb(1, 2, 3)')
    onTestFinished(() => {
        document.documentElement.style.removeProperty('--bulma-step-previous-color')
    })
    mount(`<b-steps :model-value="1">
        <b-step-item label="One" step="1" />
        <b-step-item label="Two" step="2" />
    </b-steps>`)
    await nextTick()
    expect(getComputedStyle(find('.is-previous .step-marker')).color).toBe('rgb(1, 2, 3)')
})

const types = [
    'is-white',
    'is-black',
    'is-light',
    'is-dark',
    'is-text',
    'is-primary',
    'is-link',
    'is-info',
    'is-success',
    'is-warning',
    'is-danger',
]
const buttons = `
    <b-button type="is-text">Text</b-button>
    <b-button type="is-ghost">Ghost</b-button>`
const navbar = `<b-navbar :type="inHero ? undefined : type" :model-value="true">
    <template #start>
        <b-navbar-item href="#">Usual</b-navbar-item>
        <b-navbar-item href="#" class="chosen" active>Chosen</b-navbar-item>
        <b-navbar-item href="#" class="is-tab" active>Tab</b-navbar-item>
        <b-navbar-item tag="div">${buttons}</b-navbar-item>
        <b-navbar-dropdown label="More">
            <b-navbar-item href="#" class="chosen" active>Chosen</b-navbar-item>
            <b-navbar-item tag="div">${buttons}</b-navbar-item>
        </b-navbar-dropdown>
    </template>
</b-navbar>`
const hero = `<section class="hero" :class="type">
    <div class="hero-head">${navbar}</div>
    <div class="hero-body">${buttons}</div>
</section>`

/** The elements with a lower contrast than they need. */
const findUnreadable = (limits: [selector: string, limit: number, property?: 'line' | 'fill'][]) =>
    limits.flatMap(([selector, limit, property]) => {
        const elements = [...document.querySelectorAll(selector)]
        expect(elements).not.toEqual([])
        const name = { line: 'borderBottomColor', fill: 'backgroundColor' } as const
        return elements
            .map((element) => getContrastBehind(element, property && name[property]))
            .filter((contrast) => contrast < limit)
            .map((contrast) => `${selector}: ${contrast.toFixed(2)}`)
    })

describe.each(themes)('in the %s theme', (theme) => {
    // `is-text` has no readable text in the dark theme
    const readable = types.filter((type) => theme === 'light' || type !== 'is-text')

    // the menu on phones is in the navbar, and has a background of its own
    describe.each([1200, 400])('on a screen of %i pixels', (width) => {
        beforeEach(async () => {
            await page.viewport(width, 800)
            return () => page.viewport(1200, 800)
        })

        it.each(readable)('has a readable navbar of type %s', (type) => {
            useTheme(theme)
            mount(navbar, { type, inHero: false })
            expect(
                findUnreadable([
                    ['.navbar-start > :not(.has-dropdown)', 4.5],
                    ['.navbar .button', 4.5],
                    ['.is-tab', 3, 'line'],
                    ['.navbar-burger span', 3, 'fill'],
                ]),
            ).toEqual([])
        })
    })

    it.each(readable)('has readable buttons in a hero of type %s', (type) => {
        useTheme(theme)
        mount(hero, { type, inHero: true })
        expect(findUnreadable([['.hero-body .button', 4.5]])).toEqual([])
    })

    // It has no background of its own there. An app may give it one, and the text color that fits
    it.each([1200, 400])(
        'changes nothing in a white navbar in a dark hero on a screen of %i pixels',
        async (width) => {
            await page.viewport(width, 800)
            onTestFinished(() => page.viewport(1200, 800))
            useTheme(theme)
            addStyle(`
                .hero .navbar, .hero .navbar-menu { background: white }
                .hero .navbar-item { color: #333 }`)
            mount(hero, { type: 'is-dark', inHero: true })
            const probe = document.createElement('div')
            document.querySelector('main, body')!.append(probe)
            onTestFinished(() => probe.remove())
            const color = (value: string) => {
                probe.style.color = `var(--bulma-${value})`
                return getComputedStyle(probe).color
            }
            // the colors that Bulma gives them
            for (const [selector, property, value] of [
                ['.navbar-burger', 'color', 'link'],
                ['.is-tab', 'borderBottomColor', 'link'],
                ['.navbar-start > .navbar-item > .is-text', 'color', 'text'],
                ['.navbar-start > .navbar-item > .is-ghost', 'color', 'link-text'],
            ] as const) {
                expect([selector, getComputedStyle(find(selector))[property]]).toEqual([
                    selector,
                    color(value),
                ])
            }
            expect(getContrastBehind(find('.navbar-burger'))).toBeGreaterThan(4.5)
        },
    )

    it('has readable buttons under the pointer in a colored hero', async () => {
        useTheme(theme)
        mount(hero, { type: 'is-link', inHero: true })
        for (const button of document.querySelectorAll('.hero-body .button')) {
            await userEvent.hover(button)
            expect(getContrastBehind(button)).toBeGreaterThan(4.5)
        }
    })

    // These have a background for the page, and some of them no color of their own
    it.each([
        'box',
        'card',
        'dropdown-content',
        'message',
        'modal-card-body',
        'navbar-dropdown',
        'panel',
        'sidebar-content',
        'has-background-white',
        'has-background-dark',
        'has-background-primary',
    ])('keeps the buttons of a %s in a colored hero', (name) => {
        useTheme(theme)
        const surface = name === 'modal-card-body' ? 'modal is-active' : name
        const html = `<div class="${surface}"><div class="${name}">${buttons}</div></div>`
        mount(`<div>${html}<section class="hero is-dark">${html}</section></div>`)
        const colors = Array.from(
            document.querySelectorAll('.button'),
            (button) => getComputedStyle(button).color,
        )
        expect(colors.slice(2)).toEqual(colors.slice(0, 2))
    })

    it.each([undefined, 'is-primary', 'is-link', 'is-dark'])(
        'has a readable heading in a panel of type %s',
        (type) => {
            useTheme(theme)
            mount(
                `<b-collapse class="panel" :class="type">
                    <template #trigger>
                        <div class="panel-heading">Text <strong>Bold</strong></div>
                    </template>
                </b-collapse>`,
                { type },
            )
            expect(findUnreadable([['.panel-heading, .panel-heading strong', 4.5]])).toEqual([])
        },
    )

    it('has a readable heading in a panel to which an app gave a dark background', () => {
        useTheme(theme)
        mount(`<div class="panel">
            <p class="panel-heading" style="background: navy">Text <strong>Bold</strong></p>
        </div>`)
        expect(findUnreadable([['.panel-heading, .panel-heading strong', 4.5]])).toEqual([])
    })
})

it('lets an app set the colors in a colored navbar', () => {
    addStyle(`
        .navbar { --bulma-navbar-burger-color: rgb(1, 2, 3); --bulma-navbar-tab-active-color: rgb(1, 2, 3) }
        .button { --bulma-button-text-color: rgb(1, 2, 3); --bulma-button-ghost-color: rgb(1, 2, 3) }`)
    mount(navbar, { type: 'is-primary', inHero: false })
    for (const selector of ['.navbar-burger', '.is-tab', '.is-text', '.is-ghost']) {
        expect(getComputedStyle(find(selector)).color).toBe('rgb(1, 2, 3)')
    }
})

describe.each(themesAndColors)('in the %s theme with the %s primary color', (theme, color) => {
    const steps = `<b-steps :type="type" :model-value="0">
        <b-step-item label="One" step="1" />
        <b-step-item label="Two" step="2" />
    </b-steps>`

    it.each([undefined, ...types])('has readable steps of type %s', async (type) => {
        useTheme(theme, primaryColors[color])
        mount(steps, { type })
        await nextTick()
        const marker = find('.is-active .step-marker')
        expect(getContrastBehind(marker)).toBeGreaterThan(4.5)
        expect(getContrastBehind(marker, 'borderTopColor')).toBeGreaterThan(3)
    })

    it('has arrows in the datepicker that are easy to see', () => {
        useTheme(theme, primaryColors[color])
        mount('<b-datepicker inline />')
        for (const arrow of ['.pagination-previous .icon', '.pagination-next .icon']) {
            expect(getContrastBehind(find(arrow))).toBeGreaterThan(3)
        }
    })
})

it('makes the number of the active step from the color that an app sets', async () => {
    addStyle('.b-steps { --bulma-steps-active-color: rgb(128, 0, 0) }')
    mount('<b-steps :model-value="0"><b-step-item label="One" step="1" /></b-steps>')
    await nextTick()
    const context = document.createElement('canvas').getContext('2d')!
    context.fillStyle = getComputedStyle(find('.is-active .step-marker')).color
    context.fillRect(0, 0, 1, 1)
    const [red, green, blue] = context.getImageData(0, 0, 1, 1).data
    // it is readable, so it stays, apart from rounding
    expect(Math.abs(red - 128)).toBeLessThan(3)
    expect(Math.max(green, blue)).toBeLessThan(3)
})
