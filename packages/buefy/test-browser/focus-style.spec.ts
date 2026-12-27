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
