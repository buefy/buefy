import { expect, it } from 'vitest'

import { mount } from './mount'

const style = (selector: string) => getComputedStyle(document.querySelector(selector)!)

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
