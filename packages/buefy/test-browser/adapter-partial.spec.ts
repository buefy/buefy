import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'

import { defineCssAdapter } from '../src'
import { mount } from './mount'
import { addStyle } from './without-classes'
import './no-animations.css'

/*
 * An adapter may know only a few components. The styles for Bulma then still have to find these
 * inside of the others: an icon in a table, an input in a taginput.
 */

const cssAdapter = defineCssAdapter(({ name }) =>
    /^(autocomplete|icon|input)$/.test(name) ? `own-${name}` : undefined,
)
const show = async (template: string) => {
    mount(template, {}, { cssAdapter })
    await nextTick()
    return (selector: string) => getComputedStyle(document.querySelector(selector)!)
}

describe('with an adapter for icons, inputs and autocompletes', () => {
    it('a taginput has one border', async () => {
        addStyle('.own-input { border: 1px solid; box-shadow: 0 0 2px }')
        const styleOf = await show('<b-taginput id="tags" />')
        expect(styleOf('input')).toMatchObject({ borderTopWidth: '0px', boxShadow: 'none' })
        expect(styleOf('#tags > div').borderTopWidth).toBe('1px')
    })

    it('a star has the color of its state', async () => {
        const styleOf = await show('<b-rate :max="3" :model-value="1.5" disabled />')
        const colors = [1, 2, 3].map(
            (index) => styleOf(`.rate-item:nth-child(${index}) .icon`).color,
        )
        const half = styleOf('.is-half .icon').color
        expect(new Set(colors).size).toBe(2)
        expect(colors[1]).toBe(colors[2])
        expect(half).toBe(colors[0])
    })

    it('the arrow of an open row points down, and the one of a column has its place', async () => {
        const styleOf = await show(
            `<b-table :data="[{ id: 1 }, { id: 2 }]" detailed detail-key="id" :opened-detailed="[1]"
                :columns="[{ field: 'id', label: 'Id', sortable: true }]" />`,
        )
        const arrow = (open: boolean) => styleOf(`[aria-expanded="${open}"] > *`).transform
        expect(arrow(true)).toBe('matrix(0, 1, -1, 0, 0, 0)')
        expect(arrow(false)).toBe('none')
        expect(styleOf('th[aria-sort] > div > :last-child').position).toBe('absolute')
    })
})

describe.each(['ltr', 'rtl'])('with an adapter for the box of a table, %s', (dir) => {
    it('the spinner of the app stays in the middle of a table that scrolls', async () => {
        mount(
            `<div dir="${dir}" style="width: 300px">
                <b-table scrollable loading :mobile-cards="false" :data="[{}]">
                    <b-table-column label="Name"><p style="width: 900px">Ada</p></b-table-column>
                    <template #loading>
                        <b-loading :is-full-page="false" :model-value="true">
                            <p id="spinner" style="width: 40px; height: 40px" />
                        </b-loading>
                    </template>
                </b-table>
            </div>`,
            {},
            {
                cssAdapter: defineCssAdapter(({ name }) =>
                    name === 'table.wrapper' ? 'own-box' : undefined,
                ),
            },
        )
        addStyle('.own-box { overflow: auto }')
        await nextTick()
        const box = document.querySelector('.own-box')!
        box.scrollLeft = dir === 'rtl' ? -200 : 200
        const middleOf = (element: Element) => {
            const { left, right } = element.getBoundingClientRect()
            return (left + right) / 2
        }
        expect(Math.abs(box.scrollLeft)).toBe(200)
        expect(middleOf(document.querySelector('#spinner')!)).toBeCloseTo(middleOf(box), 0)
    })
})
