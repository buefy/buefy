import { expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'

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
