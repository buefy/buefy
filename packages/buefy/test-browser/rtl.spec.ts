import { page } from 'vitest/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { mount } from './mount'

const find = (selector: string) => document.querySelector<HTMLElement>(selector)!
const box = (selector: string) => find(selector).getBoundingClientRect()

// Each test runs in both directions with mirrored expectations, so a rule that
// only works in one of them fails.
describe.each(['ltr', 'rtl'] as const)('in a %s page', (dir) => {
    const [start, end] = dir === 'ltr' ? (['Left', 'Right'] as const) : (['Right', 'Left'] as const)

    beforeEach(() => {
        document.documentElement.dir = dir
    })
    afterEach(() => {
        document.documentElement.removeAttribute('dir')
    })

    /** The space between the start edges of two boxes, in reading direction. */
    const indent = (outer: DOMRect, inner: DOMRect) =>
        dir === 'ltr' ? inner.left - outer.left : outer.right - inner.right

    it('keeps the space for the arrow of a select at its end', () => {
        mount(`<b-select><option>One</option></b-select>`)
        const style = getComputedStyle(find('select'))
        expect(parseFloat(style[`padding${end}`])).toBeCloseTo(40)
        expect(parseFloat(style[`padding${start}`])).toBeLessThan(20)
    })

    it('indents the children of a tree node at the start', async () => {
        mount(`<b-tree :data="state.nodes" default-expand-all />`, {
            nodes: [{ id: 1, label: 'Parent', children: [{ id: 2, label: 'Child' }] }],
        })
        await expect.element(page.getByText('Child')).toBeVisible()
        const style = getComputedStyle(find('.b-tree-children'))
        expect(parseFloat(style[`padding${start}`])).toBeGreaterThan(0)
        expect(parseFloat(style[`padding${end}`])).toBe(0)
    })

    it('fills the first half of a half star', () => {
        // the tests don't load an icon font, so the icons have no size of their own
        mount(
            `<component is="style">.mdi { width: 24px; height: 24px }</component>
            <b-rate :model-value="0.5" disabled />`,
        )
        const star = box('.rate-item')
        const half = box('.rate-item .is-half')
        expect(half.width).toBeLessThan(star.width)
        expect(indent(star, half)).toBeCloseTo(0)
        // the clipped star has to lie exactly on the full one
        expect(box('.rate-item .is-half > i').left).toBeCloseTo(box('.rate-item .icon').left, 0)
    })

    it('puts the button of a snackbar at its end', async () => {
        mount(`<b-snackbar message="Saved" action-text="Undo" indefinite />`)
        await expect.element(page.getByText('Undo')).toBeVisible()
        const bar = box('.snackbar')
        const action = box('.snackbar .action')
        expect(indent(bar, action)).toBeGreaterThan(bar.width / 2)
    })

    it('rounds the outer corners of a range of days', async () => {
        mount(`<b-datepicker inline range :model-value="state.range" />`, {
            range: [new Date(2024, 4, 14), new Date(2024, 4, 16)],
        })
        const first = getComputedStyle(find('.is-first-selected'))
        const last = getComputedStyle(find('.is-last-selected'))
        expect(first[`borderTop${end}Radius`]).toBe('0px')
        expect(first[`borderTop${start}Radius`]).not.toBe('0px')
        expect(last[`borderTop${start}Radius`]).toBe('0px')
        expect(last[`borderTop${end}Radius`]).not.toBe('0px')
    })
})
