import { expect, it } from 'vitest'

import { mount } from './mount'

const find = (selector: string) => document.querySelector(selector)!
const style = (selector: string) => getComputedStyle(find(selector))

it('sizes an SVG icon by its height variable, which follows the width by default', () => {
    mount(
        `<span class="icon" id="width" style="--bulma-icon-svg-width: 10px"><svg /></span>
        <span class="icon" id="height" style="--bulma-icon-svg-height: 7px"><svg /></span>`,
    )
    expect(style('#width svg').height).toBe('10px')
    expect(style('#height svg').height).toBe('7px')
})

it('colors the rate icons by the rate color variable', () => {
    mount(`<b-rate style="--bulma-rate-color: rgb(1, 2, 3)" />`)
    expect(style('.rate .icon').color).toBe('rgb(1, 2, 3)')
})

it("leaves the weight of labels in Bulma's variable", () => {
    mount(`<b-field label="Name" /><p style="font-weight: var(--bulma-label-weight)">Text</p>`)
    expect(style('p').fontWeight).toBe('600')
    expect(style('.label').fontWeight).toBe('600')
})

it('changes the shadows of toasts and snackbars by the notices variable', () => {
    mount(
        `<div class="notices" style="--bulma-notices-box-shadow: rgb(1, 2, 3) 0px 0px 4px 0px">
            <div class="toast">Toast</div>
            <div class="snackbar">Snackbar</div>
        </div>`,
    )
    expect(style('.toast').boxShadow).toBe('rgb(1, 2, 3) 0px 0px 4px 0px')
    expect(style('.snackbar').boxShadow).toBe('rgb(1, 2, 3) 0px 0px 4px 0px')
})

it('shows the color name of a colorpicker in the code font', () => {
    mount(
        `<div class="colorpicker" style="--bulma-family-code: Courier">
            <span class="color-name">#ff0000</span>
        </div>`,
    )
    expect(style('.color-name').fontFamily).toBe('Courier')
})

// Buefy sets none of these variables without a type
it('colors parts without a type by variables that an app sets further up', async () => {
    const template = `<b-tooltip type="" label="Tip" always>Text</b-tooltip>
        <b-clockpicker type="" inline />
        <b-field label="Name" label-position="on-border"><b-input /></b-field>
        <div class="notices"><div class="snackbar"><div class="action">
            <button class="button">OK</button>
        </div></div></div>`
    const backgrounds = () =>
        ['.tooltip-content', '.card-header', '.notices .button']
            .map((selector) => style(selector).backgroundColor)
            .concat(getComputedStyle(find('.label'), '::before').backgroundColor)
    const names = ['tooltip', 'clockpicker', 'notice', 'input']

    const state = mount(`<div :style="style" style="color: rgb(9, 8, 7)">${template}</div>`, {
        style: {},
    })
    // the label covers the border of the input with the background of Bulma
    const [transparent, white] = ['rgba(0, 0, 0, 0)', 'rgb(255, 255, 255)']
    expect(backgrounds()).toEqual([transparent, transparent, transparent, white])
    expect(style('.tooltip-content').color).toBe('rgb(9, 8, 7)')

    state.style = Object.fromEntries(
        names.map((name, index) => [`--bulma-${name}-background-color`, `rgb(${index}, 2, 3)`]),
    )
    // the color of a button fades
    await expect.poll(backgrounds).toEqual(names.map((_, index) => `rgb(${index}, 2, 3)`))
})
