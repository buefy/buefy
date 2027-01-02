import axe from 'axe-core'
import { describe, expect, it, onTestFinished } from 'vitest'
import { userEvent } from 'vitest/browser'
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
