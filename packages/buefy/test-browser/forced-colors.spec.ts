import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { commands, userEvent } from 'vitest/browser'
import { nextTick } from 'vue'

import { mount } from './mount'
import { templateData } from './templates'

const find = (selector: string) => {
    const element = document.querySelector<HTMLElement>(selector)
    if (!element) throw new Error(`Nothing matches ${selector}`)
    return element
}
const style = (selector: string, part?: string) => getComputedStyle(find(selector), part)

/** What the browser makes of a system color, such as `CanvasText`. */
const system = (color: string) => {
    const element = document.createElement('p')
    element.style.cssText = `forced-color-adjust: none; color: ${color}`
    document.body.append(element)
    const result = getComputedStyle(element).color
    element.remove()
    return result
}

beforeEach(async ({ skip }) => {
    // Playwright can turn it on in WebKit, but Safari has no such mode
    skip(!CSS.supports('forced-color-adjust', 'none'), 'The browser has no forced colors')
    await commands.emulateForcedColors('active')
})
afterEach(() => commands.emulateForcedColors(null))
// the next test file on this page would start with the theme
afterEach(() => {
    localStorage.removeItem('theme')
    document.documentElement.removeAttribute('data-theme')
})

const tabs = `<b-tabs :model-value="0" STYLE><b-tab-item label="A" /><b-tab-item label="B" /></b-tabs>`
const themes = `:themes="[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]"`

// What it shows, the template, what is chosen, and one next to it that isn't
const chosen: [name: string, template: string, chosen: string, other: string][] = [
    [
        'a selected button',
        `<b-button type="is-primary" selected /><b-button type="is-primary" class="other" />`,
        '.button.is-selected',
        '.other',
    ],
    ...['', 'type="is-danger"', 'indeterminate'].map(
        (attributes): [string, string, string, string] => [
            `a checkbox ${attributes}`,
            `<b-checkbox class="on" :model-value="true" ${attributes} /><b-checkbox class="off" />`,
            '.on .check',
            '.off .check',
        ],
    ),
    ...['', 'type="is-danger"', 'outlined', 'outlined type="is-danger"'].map(
        (attributes): [string, string, string, string] => [
            `a switch ${attributes}`,
            `<b-switch class="on" :model-value="true" ${attributes} />
            <b-switch class="off" ${attributes} />`,
            '.on .check',
            '.off .check',
        ],
    ),
    [
        'a checkbox button',
        `<b-checkbox-button :model-value="['a']" native-value="a" type="is-info">A</b-checkbox-button>
        <b-checkbox-button :model-value="['a']" native-value="b">B</b-checkbox-button>`,
        '.control:first-child .button',
        '.control:last-child .button',
    ],
    [
        'a radio button',
        `<b-radio-button model-value="a" native-value="a" type="is-info">A</b-radio-button>
        <b-radio-button model-value="a" native-value="b">B</b-radio-button>`,
        '.control:first-child .button',
        '.control:last-child .button',
    ],
    [
        'an item of a dropdown',
        `<b-dropdown inline model-value="a"><b-dropdown-item value="a">A</b-dropdown-item>
            <b-dropdown-item value="b">B</b-dropdown-item></b-dropdown>`,
        '.dropdown-item.is-active',
        '.dropdown-item:not(.is-active)',
    ],
    [
        'an item of a menu',
        `<b-menu><b-menu-list><b-menu-item label="A" :model-value="true" />
            <b-menu-item label="B" /></b-menu-list></b-menu>`,
        '.menu-list li:first-child a',
        '.menu-list li:last-child a',
    ],
    ...['', 'is-boxed', 'is-toggle', 'is-toggle-rounded'].map(
        (type): [string, string, string, string] => [
            `a tab ${type}`,
            tabs.replace('STYLE', `type="${type}"`),
            '.tabs li:first-child a',
            '.tabs li:last-child a',
        ],
    ),
    [
        'a step',
        `<b-steps :model-value="1"><b-step-item step="1" type="is-info" />
            <b-step-item step="2" type="is-info" /><b-step-item step="3" /></b-steps>`,
        '.step-item.is-active .step-marker',
        '.step-item:nth-child(3) .step-marker',
    ],
    [
        'a page',
        `<b-pagination :model-value="2" :total="50" :per-page="10" />`,
        '.pagination-link.is-current',
        '.pagination-list li:first-child .pagination-link',
    ],
    [
        'a row of a table',
        `<b-table :data="rows" :selected="rows[0]" :columns="[{ field: 'name', label: 'Name' }]" />`,
        'tbody tr:first-child td',
        'tbody tr:last-child td',
    ],
    [
        'a node of a tree',
        `<b-tree :data="[{ id: 1, label: 'A' }, { id: 2, label: 'B' }]" selection-mode="single" :selected="1" />`,
        '.b-tree-node:first-child .b-tree-node-content',
        '.b-tree-node:last-child .b-tree-node-content',
    ],
    [
        'a day',
        `<b-datepicker :model-value="date" inline />`,
        '.datepicker-cell.is-selected',
        '.datepicker-cell.is-selectable:not(.is-selected)',
    ],
    [
        'a range of days',
        `<b-datepicker :model-value="[date, new Date(2026, 0, 18)]" range inline />`,
        '.datepicker-cell.is-within-selected',
        '.datepicker-cell.is-selectable:not(.is-selected)',
    ],
    [
        'an hour',
        `<b-clockpicker :model-value="date" inline type="is-info" />`,
        '.b-clockpicker-face-number.active',
        '.b-clockpicker-face-number:not(.active)',
    ],
    [
        'a slide of a carousel',
        `<b-carousel :autoplay="false"><b-carousel-item /><b-carousel-item /></b-carousel>`,
        '.indicator-item.is-active .indicator-style',
        '.indicator-item:not(.is-active) .indicator-style',
    ],
    [
        'an item of a navbar',
        `<b-navbar><template #start><b-navbar-item active href="#">A</b-navbar-item>
            <b-navbar-item href="#">B</b-navbar-item></template></b-navbar>`,
        '.navbar-item.is-active',
        '.navbar-item:not(.is-active)',
    ],
    [
        'a theme as a button',
        `<b-theme-switcher variant="buttons" ${themes} />`,
        '.button.is-selected',
        '.button:not(.is-selected)',
    ],
]

describe('shows what is chosen', () => {
    it.each(chosen)('for %s', async (_, template, on, off) => {
        localStorage.setItem('theme', 'light')
        mount(template, templateData())
        const colors = (selector: string) => {
            const { backgroundColor, color } = style(selector)
            return [backgroundColor, color]
        }
        const expected = [system('SelectedItem'), system('SelectedItemText')]
        await expect.poll(() => colors(on)).toEqual(expected)
        expect(colors(off)[0]).not.toBe(expected[0])

        // the colors for the mouse are not those of the system
        await userEvent.hover(find(on), { force: true })
        await expect.poll(() => colors(on)).toEqual(expected)
    })

    it('for the highlighted item of an autocomplete', async () => {
        mount(`<b-autocomplete :data="['Alpha', 'Beta']" open-on-focus keep-first />`)
        find('input').focus()
        await expect
            .poll(() => style('.dropdown-item.is-hovered').backgroundColor)
            .toBe(system('SelectedItem'))
        expect(style('.dropdown-item:not(.is-hovered)').backgroundColor).not.toBe(
            system('SelectedItem'),
        )
    })

    it('for the selected characters of a code', async () => {
        mount(`<b-otpinput model-value="123456" />`)
        const input = find('.b-otpinput input') as HTMLInputElement
        input.focus()
        input.setSelectionRange(1, 3)
        const cell = (index: number) => style(`.b-otpinput-cell:nth-child(${index})`)
        await expect.poll(() => cell(2).backgroundColor).toBe(system('Highlight'))
        expect(cell(2).color).toBe(system('HighlightText'))
        expect(cell(3).backgroundColor).toBe(system('Highlight'))
        expect(cell(4).backgroundColor).not.toBe(system('Highlight'))
    })

    it('for a radio', () => {
        mount(`<b-radio model-value="a" native-value="a" type="is-danger" />`)
        expect(style('.check', '::before').backgroundColor).toBe(system('SelectedItem'))
        expect(style('.check').borderTopColor).toBe(system('SelectedItem'))
    })

    it('for the stars of a rating', () => {
        mount(`<b-rate :model-value="2" />`)
        expect(style('.rate-item:nth-child(2) .icon').color).toBe(system('SelectedItem'))
        expect(style('.rate-item:nth-child(3) .icon').color).toBe(system('GrayText'))
    })

    it('for the value of a slider and of a progress', () => {
        mount(`<b-slider :model-value="40" type="is-danger" /><b-progress><template #bar>
            <b-progress-bar :value="40" type="is-danger" /></template></b-progress>`)
        expect(style('.b-slider-fill').backgroundColor).toBe(system('SelectedItem'))
        expect(style('.progress-bar').backgroundColor).toBe(system('SelectedItem'))
    })
})

it.each([
    ['', 'ButtonText'],
    ['outlined', 'ButtonText'],
])('shows the knob of a switch %s', (attributes, color) => {
    mount(`<b-switch class="off" ${attributes} />
        <b-switch class="on" :model-value="true" ${attributes} />`)
    expect(style('.off .check', '::before').backgroundColor).toBe(system(color))
    expect(style('.on .check', '::before').backgroundColor).toBe(system('SelectedItemText'))
})

describe('gives an edge to', () => {
    it.each([
        ['.button', `<b-button type="is-primary">Save</b-button>`],
        ['.button', `<b-button type="is-danger is-light">Save</b-button>`],
        ['.tag', `<b-tag type="is-info">New</b-tag>`],
        ['.b-badge-badge', `<b-badge value="3" type="is-danger">Inbox</b-badge>`],
        ['.delete', `<b-message title="Title">Text</b-message>`],
        ['.message', `<b-message title="Title">Text</b-message>`],
        ['.notification', `<b-notification type="is-danger">Text</b-notification>`],
        ['.toast', `<div class="notices"><div class="toast is-info">Text</div></div>`],
        ['.snackbar', `<div class="notices"><div class="snackbar">Text</div></div>`],
        ['.box', `<div class="box">Text</div>`],
        ['.card', `<div class="card">Text</div>`],
        ['.dropdown-content', `<b-dropdown inline />`],
        ['.tooltip-content', `<b-tooltip label="Help" always>Text</b-tooltip>`],
        ['.sidebar-content', `<b-sidebar model-value position="static">Text</b-sidebar>`],
        ['.b-slider-track', `<b-slider />`],
        ['.progress', `<b-progress :value="40" />`],
        ['.b-clockpicker-face', `<b-clockpicker inline />`],
        ['.b-skeleton-item', `<b-skeleton />`],
        ['.off .check', `<b-switch class="off" />`],
    ])('%s of %s', (selector, template) => {
        mount(template)
        const { borderTopStyle, borderTopWidth } = style(selector)
        expect([borderTopStyle, parseFloat(borderTopWidth) > 0]).toEqual(['solid', true])
    })
})

// Bulma and Buefy show the focus of these by a shadow or a color
it.each([
    ['.button', '', `<b-button type="is-primary">Save</b-button>`],
    ['.input', '', `<b-input />`],
    ['textarea', '', `<b-input type="textarea" />`],
    ['select', '', `<b-select />`],
    ['.delete', '', `<b-message title="Title">Text</b-message>`],
    ['.checkbox input', '.check', `<b-checkbox />`],
    ['.radio input', '.check', `<b-radio native-value="a" />`],
    ['.switch input', '.check', `<b-switch />`],
    ['.checkbox input', '.button', `<b-checkbox-button native-value="a">A</b-checkbox-button>`],
    ['.radio input', '.button', `<b-radio-button native-value="a">A</b-radio-button>`],
    ['.taginput input', '.taginput-container', `<b-taginput />`],
    ['.b-otpinput input', '.b-otpinput-cell', `<b-otpinput />`],
    ['.upload input', '.upload', `<b-upload drag-drop>Drop</b-upload>`],
    ['.b-slider-thumb', '', `<b-slider />`],
    ['.tabs a', '', tabs.replace('STYLE', '')],
    ['.pagination-link', '', `<b-pagination :total="50" :per-page="10" />`],
])('outlines the focused %s %s', async (focused, outlined, template) => {
    mount(template)
    await nextTick()
    find(focused).focus({ focusVisible: true })
    await expect.poll(() => style(outlined || focused).outlineStyle).toBe('solid')
    expect(parseFloat(style(outlined || focused).outlineWidth)).toBeGreaterThan(0)
})

// With a color on all four sides, a spinner seems to stand still
it.each([
    ['.button', `<b-button loading>Save</b-button>`],
    ['.control', `<b-input loading />`],
    ['.b-otpinput', `<b-otpinput loading />`],
    ['.select', `<b-select loading />`],
    ['.loading-icon', `<b-loading model-value :is-full-page="false" />`],
    ['.upload-draggable', `<b-upload drag-drop loading />`],
])('leaves two sides of the spinner in %s empty', (selector, template) => {
    mount(template)
    const { borderTopColor, borderLeftColor } = style(selector, '::after')
    expect(borderTopColor).toBe('rgba(0, 0, 0, 0)')
    expect(borderLeftColor).toBe(system('CanvasText'))
})

it('keeps the colors that a colorpicker is about', () => {
    mount(`<b-colorpicker model-value="#ff8800" inline /><b-colorpicker model-value="#ff8800" />`)
    expect(style('.colorpicker-triangle-hue').backgroundImage).toContain('conic-gradient')
    expect(style('.colorpicker .button').backgroundImage).toContain('rgb(255, 136, 0)')
})

const luminance = (color: string) => {
    const [r, g, b] = color.match(/[\d.]+/g)!.map((channel) => {
        const value = Number(channel) / 255
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (...colors: [string, string]) => {
    const [high, low] = colors.map(luminance).sort((a, b) => b - a)
    return (high + 0.05) / (low + 0.05)
}
const background = (element: Element): string => {
    const { backgroundColor } = getComputedStyle(element)
    return /, 0\)$/.test(backgroundColor) && element.parentElement
        ? background(element.parentElement)
        : backgroundColor
}

describe('keeps what is in a chosen part readable', () => {
    // their own colors are for the background that they have without the mode
    const content = `<span class="has-text-grey">1</span><b class="has-text-danger">2</b>
        <b-icon class="has-text-warning" custom-class="x" /><p class="help is-danger">3</p>
        <span class="has-background-warning">4</span><strong>5</strong><code>6</code>
        <a class="has-text-link" href="#">7</a><b-tag type="is-warning">8</b-tag>
        <span class="tag has-text-danger">9</span><small class="subtitle">10</small>
        <b-button type="is-danger">11</b-button><b-button type="is-info" outlined>12</b-button>
        <b-button type="is-ghost">13</b-button><b-button class="is-text">14</b-button>
        <b-checkbox>15</b-checkbox><b-radio native-value="a">16</b-radio><b-switch>17</b-switch>
        <span class="has-text-danger is-size-7">18</span><p class="title">19</p>
        <span class="tag has-background-warning">20</span>
        <div class="box has-text-danger">21<span class="has-text-grey">22</span></div>`

    it.each([
        [
            'row',
            `<b-table :data="rows" :selected="rows[0]"><b-table-column label="A">${content}
                </b-table-column></b-table>`,
            'tr.is-selected',
        ],
        [
            'dropdown item',
            `<b-dropdown inline model-value="a"><b-dropdown-item value="a">${content}
                </b-dropdown-item></b-dropdown>`,
            '.dropdown-item.is-active',
        ],
        [
            'menu item',
            `<b-menu><b-menu-list><b-menu-item :model-value="true"><template #label>${content}
                </template></b-menu-item></b-menu-list></b-menu>`,
            '.menu-list a.is-active',
        ],
        [
            'tab',
            `<b-tabs><b-tab-item><template #header>${content}</template></b-tab-item></b-tabs>`,
            '.tabs li.is-active a',
        ],
    ])('in a %s', async (_, template, selector) => {
        mount(template, templateData())
        await expect.poll(() => document.querySelector(`${selector} .help`)).not.toBeNull()
        // The system decides how much contrast its colors have
        const enough = Math.min(4.5, contrast(system('SelectedItem'), system('SelectedItemText')))
        const low = () =>
            [...find(selector).querySelectorAll('*')]
                .filter((element) =>
                    [...element.childNodes].some(
                        ({ nodeType, textContent }) =>
                            nodeType === Node.TEXT_NODE && textContent!.trim(),
                    ),
                )
                .filter((element) => {
                    const { color } = getComputedStyle(element)
                    return contrast(color, background(element)) < enough
                })
                .map(({ textContent }) => textContent)
        // the colors of buttons fade
        await expect.poll(low).toEqual([])
    })
})

it.each(['', 'type="is-primary"', 'type="is-primary" selected'])(
    'hides the label of a loading button %s',
    (attributes) => {
        const button = `<b-button loading ${attributes}>Save</b-button>`
        mount(
            `<div class="alone">${button}</div>
            <b-table :data="rows" :selected="rows[0]"><b-table-column label="A">${button}
                </b-table-column></b-table>`,
            templateData(),
        )
        for (const selector of ['.alone .button', 'tr.is-selected .button']) {
            const { color, forcedColorAdjust, backgroundColor } = style(
                selector,
            ) as CSSStyleDeclaration & { forcedColorAdjust: string }
            expect([color, forcedColorAdjust]).toEqual(['rgba(0, 0, 0, 0)', 'none'])
            const spinner = style(selector, '::after').borderLeftColor
            const enough = contrast(system('SelectedItem'), system('SelectedItemText'))
            expect(contrast(spinner, backgroundColor)).toBeGreaterThanOrEqual(Math.min(3, enough))
        }
    },
)

it.each([
    ['.checkbox .check', `<b-checkbox :model-value="true" />`],
    ['.radio .check', `<b-radio native-value="a" model-value="a" />`],
    ['.switch .check', `<b-switch :model-value="true" />`],
    [
        '.checkbox.button',
        `<b-checkbox-button native-value="a" :model-value="['a']">A</b-checkbox-button>`,
    ],
    ['.radio.button', `<b-radio-button native-value="a" model-value="a">A</b-radio-button>`],
])('gives an edge and an outline to %s in a selected row', (part, control) => {
    mount(
        `<b-table :data="rows" :selected="rows[0]"><b-table-column label="A">${control}
            </b-table-column></b-table>`,
        templateData(),
    )
    find('tr.is-selected input').focus({ focusVisible: true })
    const { borderTopColor, outlineColor } = style(`tr.is-selected ${part}`)
    const expected = system('SelectedItemText')
    expect([borderTopColor, outlineColor]).toEqual([expected, expected])
})
