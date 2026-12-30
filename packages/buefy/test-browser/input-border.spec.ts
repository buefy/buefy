import { describe, expect, it, onTestFinished } from 'vitest'
import { commands } from 'vitest/browser'

import { mount } from './mount'
import './no-animations.css'

/** The channels of a color, from 0 to 255. Mixed colors are given in `oklab()`. */
const channels = (color: string) => {
    const context = document.createElement('canvas').getContext('2d')!
    context.fillStyle = color
    context.fillRect(0, 0, 1, 1)
    return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)]
}
const luminance = (color: string) => {
    const [r, g, b] = channels(color).map((channel) => {
        const value = channel / 255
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
    otpinput: ['<b-otpinput />', '.b-otpinput-cell'],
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

    it('do not change other borders and disabled fields', () => {
        mount(
            `<div data-theme="${theme}"><b-button>A</b-button><b-input disabled type="is-danger" /></div>`,
        )
        const border = (selector: string) =>
            getComputedStyle(document.querySelector(selector)!).borderTopColor
        expect(border('.button')).toBe(old[theme])
        expect(border('.input[disabled]')).toBe(
            getComputedStyle(document.querySelector('.input[disabled]')!).backgroundColor,
        )
    })
})

describe('the styles of an app for fields', () => {
    const border = (selector: string) =>
        getComputedStyle(document.querySelector(selector)!).borderTopColor
    const own = 'rgb(1, 2, 3)'
    const states = ['', 'is-hovered', 'is-focused']

    it.each(['input', 'textarea', 'select'])('win with a variable on an %s with a type', (name) => {
        addStyle(`.${name} { --bulma-input-border-color: ${own} }`)
        mount(
            name === 'select'
                ? `<div class="select is-warning"><select class="part"></select></div>`
                : `<${name} class="part ${name} is-warning"></${name}>`,
        )
        expect(border('.part')).toBe(own)
    })

    it.each(states)('win with a color for a type %s', (state) => {
        addStyle(`.input.is-warning { border-color: ${own} }
            .select.is-warning select { border-color: ${own} }`)
        mount(`<div><input class="input is-warning ${state}" />
            <div class="select is-warning"><select></select></div></div>`)
        expect(border('.input')).toBe(own)
        expect(border('select')).toBe(own)
    })

    it('are not needed for a focused field without a border', () => {
        const fields = (type: string) =>
            `<div><input class="input is-static is-focused ${type}" readonly />
                <input class="input is-focused ${type}" disabled />
                <div class="select ${type}"><select class="is-focused" disabled></select></div></div>`
        const parts = ['.is-static', '.input[disabled]', 'select']
        mount(fields(''))
        const plain = parts.map(border)
        mount(fields('is-warning').replace('<div>', '<div class="typed">'))
        expect(parts.map((part) => border(`.typed ${part}`))).toEqual(plain)
    })
})

const types = ['text', 'primary', 'link', 'info', 'success', 'warning', 'danger']

/** The hue of a color in degrees. */
const hue = (color: string) => {
    const [r, g, b] = channels(color)
    const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)]
    const sector =
        max === r
            ? (g - b) / (max - min)
            : max === g
              ? 2 + (b - r) / (max - min)
              : 4 + (r - g) / (max - min)
    return (sector * 60 + 360) % 360
}

describe.each(['light', 'dark'] as const)('the borders of types in the %s theme', (theme) => {
    const mountTypes = (names = types, css = '') => {
        mount(
            `<div id="part" data-theme="${theme}" style="background: var(--bulma-scheme-main); ${css}">
                <div v-for="type in types" :class="'t-' + type">
                    <b-field :type="'is-' + type"><b-input /></b-field>
                    <b-field :type="'is-' + type"><b-input type="textarea" /></b-field>
                    <b-field :type="'is-' + type"><b-select /></b-field>
                    <b-field :type="'is-' + type"><b-taginput /></b-field>
                    <b-field :type="'is-' + type"><b-otpinput /></b-field>
                    <b-radio :type="'is-' + type" native-value="a" model-value="a" />
                    <i :style="{ color: 'var(--bulma-' + type + ')' }"></i>
                </div></div>`,
            { types: names },
        )
        return names.map((type) => {
            const find = (part: string) => document.querySelector(`.t-${type} ${part}`)!
            return {
                type,
                parts: [
                    '.input:not(.taginput-container)',
                    '.textarea',
                    'select',
                    '.taginput-container',
                    '.b-otpinput-cell',
                    '.check',
                ].map(find),
                color: getComputedStyle(find('i')).color,
            }
        })
    }
    const border = (element: Element) => getComputedStyle(element).borderTopColor
    const inputs = (parts: Element[]) => parts.filter((part) => !part.matches('.check'))

    it('have a contrast of 3:1 and the hue of the type', () => {
        for (const { parts, color } of mountTypes()) {
            for (const part of parts) {
                expect(contrast(border(part), page())).toBeGreaterThanOrEqual(3)
                const difference = Math.abs(hue(border(part)) - hue(color))
                expect(Math.min(difference, 360 - difference)).toBeLessThan(6)
            }
        }
    })

    it('stay as they are if they have enough contrast', () => {
        for (const { parts, color } of mountTypes()) {
            if (contrast(color, page()) < 3.5) continue
            for (const part of parts) {
                const [now, before] = [border(part), color].map(channels)
                now.forEach((channel, index) => {
                    expect(Math.abs(channel - before[index])).toBeLessThanOrEqual(1)
                })
            }
        }
    })

    it('are not weaker with the focus, and stronger with the pointer', () => {
        for (const { parts } of mountTypes()) {
            for (const part of inputs(parts)) {
                const usual = contrast(border(part), page())
                part.classList.add('is-focused')
                expect(contrast(border(part), page())).toBeCloseTo(usual, 1)
                part.classList.remove('is-focused')
                // the hover of a select has no effect in Bulma
                if (part.matches('select')) continue
                part.classList.add('is-hovered')
                expect(contrast(border(part), page())).toBeGreaterThan(usual + 0.3)
                part.classList.remove('is-hovered')
            }
        }
    })

    it('have the usual color of the type with a strength of 0', () => {
        for (const { parts, color } of mountTypes(types, '--bulma-input-border-strength: 0')) {
            for (const part of parts) {
                const [now, before] = [border(part), color].map(channels)
                now.forEach((channel, index) => {
                    expect(Math.abs(channel - before[index])).toBeLessThanOrEqual(1)
                })
            }
        }
    })

    it('have a contrast of 3:1 with any color that an app sets', () => {
        const [{ parts }] = mountTypes(['danger'])
        const part = document.querySelector<HTMLElement>('#part')!
        const low = []
        for (let h = 0; h < 360; h += 20) {
            for (const l of [10, 30, 50, 70, 90]) {
                part.style.setProperty('--bulma-danger-h', `${h}deg`)
                part.style.setProperty('--bulma-danger-s', '100%')
                part.style.setProperty('--bulma-danger-l', `${l}%`)
                for (const element of parts) {
                    const ratio = contrast(border(element), page())
                    if (ratio < 3) low.push([element.className, h, l, ratio])
                }
            }
        }
        expect(low).toEqual([])
    })
})
