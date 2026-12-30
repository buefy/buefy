import { describe, expect, it, onTestFinished } from 'vitest'
import { commands } from 'vitest/browser'

import { mount } from './mount'
import './no-animations.css'

const find = (selector: string) => document.querySelector<HTMLElement>(selector)!
const types = [
    ...['', 'is-white', 'is-black', 'is-light', 'is-dark', 'is-text', 'is-primary'],
    ...['is-link', 'is-info', 'is-success', 'is-warning', 'is-danger'],
]
const field = (content: string, attributes = '') =>
    `<div class="context" style="width: 15em"><b-field label="Name of it" label-position="on-border"
        ${attributes}>${content}</b-field></div>`

/** What is wrong with the part of the label that covers the border behind its text. */
const problems = (part: string, context = '.context') => {
    const label = find(`${context} .label`)
    const cover = getComputedStyle(label, '::before')
    const box = label.getBoundingClientRect()
    const element = find(`${context} ${part}`)
    const { borderTopWidth, paddingTop, backgroundColor } = getComputedStyle(element)
    const borderTop = element.getBoundingClientRect().top
    const borderBottom = borderTop + parseFloat(borderTopWidth)
    const top = box.top + parseFloat(cover.top)
    const bottom = top + parseFloat(cover.height)
    const checks = {
        'another color': cover.backgroundColor === backgroundColor,
        'not at the border': Math.abs(top - borderTop) < 0.1 && bottom >= borderBottom,
        'over the text': bottom <= borderBottom + parseFloat(paddingTop),
        'not as wide as the label': Math.abs(parseFloat(cover.width) - box.width) < 1,
    }
    return Object.entries(checks).flatMap(([problem, isRight]) => (isRight ? [] : [problem]))
}

describe.each(['light', 'dark'])('a label on the border in the %s theme', (theme) => {
    const mountIn = (template: string) =>
        mount(`<div data-theme="${theme}" style="background: tomato">${template}</div>`)

    it.each([
        ['<b-input />', '.input'],
        ['<b-input rounded />', '.input'],
        ['<b-input type="textarea" />', '.textarea'],
        ['<b-select />', 'select'],
        ['<b-autocomplete />', '.input'],
        ['<b-datepicker />', '.input'],
        ['<b-numberinput />', '.input'],
        ['<b-otpinput />', '.b-otpinput-cell'],
        ['<b-select /><b-input />', 'select'],
        ['<b-input /><b-input disabled />', '.input'],
        ['<b-input /><b-button>Go</b-button>', '.input'],
        ['<input class="input" />', '.input'],
    ])('has no line behind it with %s', (content, part) => {
        for (const type of types) {
            mountIn(
                field(content, type && `type="${type}"`).replace('context', `context t-${type}`),
            )
            expect(problems(part, `.t-${type}`)).toEqual([])
        }
    })

    it('has no line behind it with tags', () => {
        mountIn(field('<b-taginput :model-value="[1]" />'))
        const { backgroundColor } = getComputedStyle(find('.taginput-container'))
        expect(getComputedStyle(find('.label'), '::before').backgroundColor).toBe(backgroundColor)
    })

    it.each(['is-small', 'is-medium', 'is-large'])('has no line behind it if it %s', (size) => {
        mountIn(field(`<b-input size="${size}" />`, `custom-class="${size}"`))
        expect(problems('.input')).toEqual([])
    })

    it('stays shorter than the field, and covers the line if it is long', () => {
        mountIn(
            field('<b-input />', `:label="'Long label '.repeat(9)"`).replace(
                /label="Name of it"/,
                '',
            ),
        )
        expect(find('.label').offsetWidth).toBeLessThan(find('.input').offsetWidth - 20)
        expect(problems('.input')).toEqual([])
    })

    it.each([
        '<b-input disabled />',
        '<b-select disabled />',
        '<b-taginput disabled />',
        '<fieldset disabled><b-input /></fieldset>',
        '<b-input disabled /><b-input />',
        '<b-switch />',
        '<b-slider />',
        '<b-checkbox />',
        '<b-radio />',
        '<b-rate />',
        '<b-upload />',
        '<b-button>Go</b-button>',
        '<b-button>Go</b-button><b-input />',
        '<b-datepicker inline />',
    ])('adds nothing to a field without a line: %s', (content) => {
        mountIn(
            content.startsWith('<fieldset')
                ? `<fieldset disabled>${field('<b-input />')}</fieldset>`
                : field(content),
        )
        expect(getComputedStyle(find('.label'), '::before').backgroundColor).toBe(
            'rgba(0, 0, 0, 0)',
        )
    })
})

it('covers the line with the color that an app sets', () => {
    mount(
        `<div style="--bulma-input-background-color: rgb(1, 2, 3)">
            ${field('<b-input />', 'type="is-danger"')}</div>`,
    )
    expect(getComputedStyle(find('.label'), '::before').backgroundColor).toBe('rgb(1, 2, 3)')
})

it.each(['', 'disabled'])('covers the line in high contrast modes %s', async (attributes) => {
    await commands.emulateForcedColors('active')
    onTestFinished(() => commands.emulateForcedColors(null))
    mount(field(`<b-input ${attributes} />`))
    const canvas = document.createElement('div')
    canvas.style.backgroundColor = 'Canvas'
    find('.context').append(canvas)
    expect(getComputedStyle(find('.label'), '::before').backgroundColor).toBe(
        getComputedStyle(canvas).backgroundColor,
    )
})
