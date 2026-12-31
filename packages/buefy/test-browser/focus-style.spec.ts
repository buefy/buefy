import { describe, expect, it, onTestFinished } from 'vitest'
import { page, userEvent } from 'vitest/browser'

import { mount } from './mount'

const find = (selector: string) => document.querySelector<HTMLElement>(selector)!
const style = (selector: string) => getComputedStyle(find(selector))
const outline = (selector: string) => {
    const { outlineStyle, outlineWidth, outlineColor } = style(selector)
    return outlineStyle === 'none' ? 'none' : `${outlineWidth} ${outlineStyle} ${outlineColor}`
}

/** What Bulma's focus variables give. */
const focusOutline = '2px solid rgb(66, 88, 255)'

it('outlines the tree node that has the keyboard focus', async () => {
    mount(`<b-tree :data="[{ id: 1, label: 'One' }, { id: 2, label: 'Two' }]" />`)
    const node = '.b-tree-node:focus > .b-tree-node-content'

    await userEvent.click(find('.b-tree-node-label'))
    expect(outline(node)).toBe('none')

    await userEvent.keyboard('{ArrowDown}')
    expect(outline(node)).toBe(focusOutline)
})

// They are read-only, which has its own style in Buefy
it.each(['datepicker', 'clockpicker'])(
    'gives the field of a %s the focus shadow of other fields',
    async (name) => {
        mount(`<b-${name} placeholder="Picker" /><b-input placeholder="Text" />`)
        const shadow = (label: string) => {
            find(`[placeholder="${label}"]`).focus()
            return () => style(`[placeholder="${label}"]`).boxShadow
        }
        const expected = 'rgba(66, 88, 255, 0.25) 0px 0px 0px 3px'

        await expect.poll(shadow('Text')).toBe(expected)
        await expect.poll(shadow('Picker')).toBe(expected)
    },
)

it('outlines the switch that has the keyboard focus', async () => {
    // from the only control of a page, WebKit doesn't come back with Tab
    mount(`<b-input /><b-switch>Switch</b-switch>`)

    await userEvent.click(find('.switch'))
    expect(document.activeElement).toBe(find('.switch input'))
    expect(outline('.switch .check')).toBe('none')

    await userEvent.keyboard('{Shift>}{Tab}{/Shift}{Tab}')
    expect(document.activeElement).toBe(find('.switch input'))
    expect(outline('.switch .check')).toBe(focusOutline)
})

it('keeps the own focus color of the theme switcher', async () => {
    mount(
        `<b-theme-switcher
            variant="toggle"
            :themes="[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]"
            style="--bulma-theme-switcher-focus-color: rgb(1, 2, 3)" />`,
    )
    await userEvent.keyboard('{Tab}')
    expect(document.activeElement).toBe(find('.switch input'))
    expect(outline('.switch .check')).toBe('2px solid rgb(1, 2, 3)')
})

/** The contrast of two opaque colors, as the browser computes them. */
const contrast = (...colors: [string, string]) => {
    const [high, low] = colors
        .map((color) => {
            const channels = color.match(/[\d.]+/g)!.map(Number)
            if (channels.length !== 3) throw new Error(`${color} is not opaque`)
            const [r, g, b] = channels.map((channel) => {
                const value = channel / 255
                return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
            })
            return 0.2126 * r + 0.7152 * g + 0.0722 * b
        })
        .sort((a, b) => b - a)
    return (high + 0.05) / (low + 0.05)
}
/** The color that is behind an element. */
const background = (element: Element | null): string => {
    if (!element) throw new Error('No background')
    const { backgroundColor } = getComputedStyle(element)
    return backgroundColor === 'rgba(0, 0, 0, 0)'
        ? background(element.parentElement)
        : backgroundColor
}
const useTheme = (theme: string) => {
    document.documentElement.dataset.theme = theme
    onTestFinished(() => {
        delete document.documentElement.dataset.theme
    })
}

const types = [
    ...['', 'is-white', 'is-black', 'is-light', 'is-dark', 'is-text', 'is-primary'],
    ...['is-link', 'is-info', 'is-success', 'is-warning', 'is-danger'],
]

describe.each([
    ['b-checkbox', '.check', true],
    ['b-radio', '.check', 'a'],
    ['b-checkbox-button', '.button', ['a']],
    ['b-radio-button', '.button', 'a'],
])('the outline of a %s', (name, part, chosen) => {
    const template = `<button id="before">Before</button>
        <div class="app"><${name} native-value="a" v-bind="attributes">A</${name}></div>`
    const input = () => find('.app input') as HTMLInputElement

    it('shows for the keyboard', async () => {
        mount(template, { attributes: {} })
        expect(outline(`.app ${part}`)).toBe('none')
        find('#before').focus()
        await userEvent.keyboard('{Tab}')
        expect(document.activeElement).toBe(input())
        expect(outline(`.app ${part}`)).toBe(focusOutline)

        await userEvent.keyboard(' ')
        expect(input().checked).toBe(true)
        expect(outline(`.app ${part}`)).toBe(focusOutline)
    })

    it.each([
        ['the first click', () => {}],
        ['a click after a script moved the focus', () => find('#before').focus()],
        ['a click after a script focused the control', () => input().focus()],
    ])('does not show after %s', async (_, before) => {
        mount(template, { attributes: {} })
        before()
        await userEvent.click(find('.app label'))
        expect(document.activeElement).toBe(input())
        expect(input().checked).toBe(true)
        expect(outline(`.app ${part}`)).toBe('none')
    })

    it('does not show if it is disabled', async () => {
        mount(template, { attributes: { disabled: true } })
        find('#before').focus()
        await userEvent.keyboard('{Tab}')
        expect(document.activeElement).not.toBe(input())
        await userEvent.click(find('.app label'), { force: true })
        expect(outline(`.app ${part}`)).toBe('none')
    })

    it.each(['light', 'dark'])('has enough contrast for each type in the %s theme', (theme) => {
        useTheme(theme)
        mount(
            `<div v-for="type in types" class="app">
                <${name} native-value="a" :type="type || undefined" :model-value="chosen" />
            </div>`,
            { types, chosen },
        )
        const low = types.filter((_, index) => {
            const app = `.app:nth-child(${index + 1})`
            find(`${app} input`).focus({ focusVisible: true })
            const { outlineColor, outlineStyle } = style(`${app} ${part}`)
            return outlineStyle !== 'solid' || contrast(outlineColor, background(find(app))) < 3
        })
        expect(low).toEqual([])
    })
})

describe.each(['light', 'dark'])('in a table in the %s theme', (theme) => {
    const rows = [...types, 'is-selected'].map((type) => ({ type }))
    const mountTable = async (attributes: string, control = '') => {
        useTheme(theme)
        mount(
            `<b-table :data="rows" ${attributes} :selected="rows.at(-1)"
                :row-class="({ type }) => type">
                <b-table-column field="type" label="Type">${control}</b-table-column>
            </b-table>`,
            { rows },
        )
        await expect.poll(() => document.querySelectorAll('tbody tr')).toHaveLength(rows.length)
    }
    /** The rows on which the outline can't be seen. */
    const low = (part: string) =>
        rows.filter((_, index) => {
            const row = `tbody tr:nth-child(${index + 1})`
            find(`${row} input`).focus({ focusVisible: true })
            const { outlineColor, outlineStyle } = style(`${row} ${part}`)
            const behind = background(find(`${row} ${part}`).closest('.box, td'))
            return outlineStyle !== 'solid' || contrast(outlineColor, behind) < 3
        })

    it('outlines the checkboxes of the rows with enough contrast', async () => {
        await mountTable('checkable')
        expect(low('.checkbox-cell .check')).toEqual([])

        // `force`, because the drawn box lies over the input
        const checkbox = page.getByRole('checkbox', { name: 'Select all rows' })
        await userEvent.click(checkbox, { force: true })
        await expect.element(checkbox).toBeChecked()
        expect(outline('thead .check')).toBe('none')
    })

    describe.each([
        ['b-checkbox', '.check', true],
        ['b-radio', '.check', 'a'],
        ['b-switch', '.check', true],
        ['b-checkbox-button', '.button', ['a']],
        ['b-radio-button', '.button', 'a'],
    ])('outlines a %s', (name, part, chosen) => {
        const control = `<${name} native-value="a" :model-value='${JSON.stringify(chosen)}' />`

        it('in a cell with enough contrast', async () => {
            await mountTable('', control)
            expect(low(part)).toEqual([])
        })

        it('in a box in a cell with enough contrast', async () => {
            await mountTable('', `<div class="box">${control}</div>`)
            expect(low(part)).toEqual([])
        })
    })
})

it('keeps the own focus color of the theme switcher for its buttons and radios', () => {
    for (const [variant, part] of [
        ['buttons', '.button'],
        ['radio', '.check'],
    ]) {
        mount(
            `<b-theme-switcher class="own-${variant}" variant="${variant}"
                style="--bulma-theme-switcher-focus-color: rgb(1, 2, 3)" />`,
        )
        find(`.own-${variant} input`).focus({ focusVisible: true })
        expect(outline(`.own-${variant} ${part}`)).toBe('2px solid rgb(1, 2, 3)')
    }
})
