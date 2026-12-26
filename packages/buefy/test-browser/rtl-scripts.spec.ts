import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { mount } from './mount'

const find = (selector: string) => document.querySelector<HTMLElement>(selector)!
const box = (selector: string) => find(selector).getBoundingClientRect()

// What a script moves or measures. `rtl.spec.ts` has what only the styles decide.
describe.each(['ltr', 'rtl'] as const)('in a %s page', (dir) => {
    beforeEach(() => {
        document.documentElement.dir = dir
    })
    afterEach(() => {
        document.documentElement.removeAttribute('dir')
    })

    /** How far a box is from the start edge of another one, in reading direction. */
    const indent = (outer: DOMRect, inner: DOMRect) =>
        dir === 'ltr' ? inner.left - outer.left : outer.right - inner.right

    /** `amount` in reading direction, as a distance to the right. */
    const toRight = (amount: number) => (dir === 'ltr' ? amount : -amount)

    describe('Table', () => {
        const rows = [{ id: 1, name: 'Anna', city: 'Utrecht', date: 'May' }]
        // `own` is for a cell with numbers or names in another direction than the page
        const table = `<div style="width: 300px">
            <b-table :data="state.rows" checkable sticky-checkbox :mobile-cards="false">
                <b-table-column field="id" label="ID" width="50" sticky
                    :th-attrs="() => ({ dir: state.own, class: 'id' })"
                    :td-attrs="() => ({ dir: state.own, class: 'id' })"
                    v-slot="{ row }">{{ row.id }}</b-table-column>
                <b-table-column field="name" label="Name" v-slot="{ row }">
                    <div style="width: 600px">{{ row.name }}</div>
                </b-table-column>
                <b-table-column field="date" label="Date" width="60" sticky
                    :th-attrs="() => ({ class: 'date' })" :td-attrs="() => ({ class: 'date' })"
                    v-slot="{ row }">{{ row.date }}</b-table-column>
                <b-table-column field="city" label="City" v-slot="{ row }">
                    <div style="width: 600px">{{ row.city }}</div>
                </b-table-column>
            </b-table>
        </div>`

        it.each([undefined, 'ltr', 'rtl', 'auto'])(
            'keeps sticky columns at the start while scrolling, with dir="%s" on a cell',
            (own) => {
                mount(table, { rows, own })
                const wrapper = find('.table-wrapper')
                wrapper.scrollLeft = toRight(800)
                expect(wrapper.scrollLeft).toBe(toRight(800))
                for (const part of ['thead', 'tbody']) {
                    const at = (cell: string) =>
                        indent(box('.table-wrapper'), box(`${part} ${cell}`))
                    expect(at('.checkbox-cell')).toBeCloseTo(0, 0)
                    expect(at('.id')).toBeCloseTo(40, 0)
                    expect(at('.date')).toBeCloseTo(90, 0)
                }
            },
        )

        it('keeps a sticky checkbox at the start in a table in a sticky cell', () => {
            mount(
                `<b-table :data="state.rows" checkable sticky-checkbox :mobile-cards="false">
                    <b-table-column label="ID" width="50" sticky>
                        <div class="inner" style="width: 200px">
                            <b-table :data="state.rows" checkable sticky-checkbox scrollable :mobile-cards="false">
                                <b-table-column label="Name">
                                    <div style="width: 600px">Anna</div>
                                </b-table-column>
                            </b-table>
                        </div>
                    </b-table-column>
                </b-table>`,
                { rows },
            )
            const wrapper = find('.inner .table-wrapper')
            wrapper.scrollLeft = toRight(300)
            expect(wrapper.scrollLeft).toBe(toRight(300))
            const cell = box('.inner td.checkbox-cell')
            expect(indent(box('.inner .table-wrapper'), cell)).toBeCloseTo(0, 0)
        })
    })
})
