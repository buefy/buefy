import { describe, expect, it, onTestFinished } from 'vitest'
import { commands } from 'vitest/browser'

import { mount } from './mount'
import './no-animations.css'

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

const controls: Record<string, [template: string, selector: string]> = {
    input: ['<b-input />', '.input'],
    textarea: ['<b-input type="textarea" />', '.textarea'],
    select: ['<b-select />', 'select'],
    'select with lines': ['<b-select multiple />', 'select'],
    taginput: ['<b-taginput />', '.taginput-container'],
    autocomplete: ['<b-autocomplete />', '.input'],
    numberinput: ['<b-numberinput />', '.input'],
    datepicker: ['<b-datepicker />', '.input'],
    timepicker: ['<b-timepicker />', '.input'],
    radio: ['<b-radio native-value="a" />', '.check'],
}
const names = Object.keys(controls)

/** Mounts all controls in a part of the page, and returns the border color of one. */
const mountControls = (attributes = '', outer = '') => {
    mount(
        `<div ${outer}><div id="part" ${attributes}
            style="background: var(--bulma-scheme-main)">${names
                .map((name, index) => `<div class="c${index}">${controls[name][0]}</div>`)
                .join('')}</div></div>`,
    )
    return (name: string) =>
        getComputedStyle(document.querySelector(`.c${names.indexOf(name)} ${controls[name][1]}`)!)
            .borderTopColor
}
const page = () => getComputedStyle(document.querySelector('#part')!).backgroundColor
const all = (color: (name: string) => string) => names.map((name) => [name, color(name)])
const each = (color: string) => names.map((name) => [name, color])

const addStyle = (css: string) => {
    const style = document.createElement('style')
    style.textContent = css
    document.head.append(style)
    onTestFinished(() => style.remove())
}

/** A border color with the hue of Bulma. Browsers round it differently. */
const hsl = (lightness: string) => {
    const element = document.createElement('div')
    element.style.color = `hsl(221, 14%, ${lightness})`
    document.body.append(element)
    const { color } = getComputedStyle(element)
    element.remove()
    return color
}
const strong = { light: hsl('60%'), dark: hsl('41%') }
const old = { light: hsl('86%'), dark: hsl('24%') }

describe.each(['light', 'dark'] as const)('the borders of fields in the %s theme', (theme) => {
    const other = theme === 'light' ? 'dark' : 'light'

    it.each([
        ['an attribute', `data-theme="${theme}"`, ''],
        ['a class', `class="theme-${theme}"`, ''],
        ['an attribute in the other theme', `data-theme="${theme}"`, `data-theme="${other}"`],
        ['a class in the other theme', `class="theme-${theme}"`, `class="theme-${other}"`],
    ])('have a contrast of 3:1 with %s', (_, attributes, outer) => {
        const color = mountControls(attributes, outer)
        expect(all(color)).toEqual(each(strong[theme]))
        expect(contrast(strong[theme], page())).toBeGreaterThanOrEqual(3)
    })

    it('have a contrast of 3:1 if the system decides', async () => {
        await commands.emulateColorScheme(theme)
        onTestFinished(() => commands.emulateColorScheme(null))
        expect(all(mountControls())).toEqual(each(strong[theme]))
    })

    it('get stronger when the pointer is on a field, or presses it', () => {
        mount(
            `<div id="part" data-theme="${theme}" style="background: var(--bulma-scheme-main)">
                <input class="input" /><input class="input is-hovered" />
                <input class="input is-active" /></div>`,
        )
        const [usual, hovered, active] = [...document.querySelectorAll('.input')].map((input) =>
            contrast(getComputedStyle(input).borderTopColor, page()),
        )
        expect(hovered).toBeGreaterThan(usual + 0.5)
        expect(active).toBeGreaterThan(hovered + 0.5)
    })

    it('look as before with a strength of 0 on the root, also in the other theme', () => {
        addStyle(':root { --bulma-input-border-strength: 0 }')
        expect(all(mountControls(`data-theme="${theme}"`, `data-theme="${other}"`))).toEqual(
            each(old[theme]),
        )
    })

    it('can be stronger, or as before in a part of the page', () => {
        const color = mountControls(`data-theme="${theme}"`)
        const part = document.querySelector<HTMLElement>('#part')!
        part.style.setProperty('--bulma-input-border-strength', '1.5')
        expect(contrast(color('input'), page())).toBeGreaterThan(4)
        part.style.setProperty('--bulma-input-border-strength', '0')
        expect(all(color)).toEqual(each(old[theme]))
    })

    it('follow a border color of the app only if it is stronger', () => {
        const color = mountControls(`data-theme="${theme}"`)
        const part = document.querySelector<HTMLElement>('#part')!
        const [weaker, stronger] = theme === 'light' ? ['90%', '40%'] : ['20%', '60%']
        part.style.setProperty('--bulma-border-l', weaker)
        expect(all(color)).toEqual(each(strong[theme]))
        part.style.setProperty('--bulma-border-l', stronger)
        expect(all(color)).toEqual(each(hsl(stronger)))
    })

    it('have a contrast of 3:1 on a page of any lightness, and never less than before', () => {
        const color = mountControls(`data-theme="${theme}"`)
        const part = document.querySelector<HTMLElement>('#part')!
        const low = Array.from({ length: 101 }, (_, lightness) => {
            part.style.setProperty('--bulma-scheme-main-l', `${lightness}%`)
            const before = contrast(old[theme], page())
            const now = ['input', 'select', 'radio'].map((name) => contrast(color(name), page()))
            return { lightness, before, now: Math.min(...now) }
        }).filter(({ before, now }) => now < Math.max(3, before))
        expect(low).toEqual([])
    })

    it('do not change other borders, disabled fields and types', () => {
        mount(
            `<div data-theme="${theme}"><b-button>A</b-button><b-input disabled />
                <b-field type="is-danger"><b-input /><b-select /></b-field></div>`,
        )
        const border = (selector: string) =>
            getComputedStyle(document.querySelector(selector)!).borderTopColor
        expect(border('.button')).toBe(old[theme])
        expect(border('.input[disabled]')).toBe(
            getComputedStyle(document.querySelector('.input[disabled]')!).backgroundColor,
        )
        expect([border('.input.is-danger'), border('.is-danger select')]).toEqual(
            Array(2).fill('rgb(255, 102, 133)'),
        )
    })
})
