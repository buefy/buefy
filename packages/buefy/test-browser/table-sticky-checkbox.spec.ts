import { describe, expect, it, onTestFinished } from 'vitest'
import { nextTick } from 'vue'

import { part } from '../test-adapters/parts'
import { mount } from './mount'

const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()

describe.each(['ltr', 'rtl'])('a sticky column next to sticky checkboxes, dir="%s"', (dir) => {
    const mountTable = (attributes = '') => {
        document.documentElement.dir = dir
        onTestFinished(() => document.documentElement.removeAttribute('dir'))
        return mount(
            `<div style="width: 300px">
                <b-table class="own" :data="rows" checkable :sticky-checkbox="sticky"
                    :mobile-cards="false" ${attributes}>
                    <b-table-column field="id" label="ID" width="50" sticky v-slot="{ row }"
                        :th-attrs="() => ({ class: 'id' })" :td-attrs="() => ({ class: 'id' })">
                        {{ row.id }}</b-table-column>
                    <b-table-column field="name" label="Name" v-slot="{ row }">
                        <div style="width: 900px">{{ row.name }}</div></b-table-column>
                </b-table>
            </div>`,
            { rows: [{ id: 1, name: 'Anna' }], sticky: true },
        )
    }
    /** How far the column is from the checkboxes. Less than 0 if they cover it. */
    const gap = (section: string) => {
        const wrapper = document.querySelector(`.own ${part('table.wrapper')}`)!
        wrapper.scrollLeft = dir === 'rtl' ? -400 : 400
        const checkbox = box(`.own ${section} ${part('table.checkbox-cell')}`)
        const column = box(`.own ${section} .id`)
        return dir === 'rtl' ? checkbox.left - column.right : column.left - checkbox.right
    }

    it.each([
        ['', 'thead'],
        ['', 'tbody'],
        ['narrow', 'tbody'],
        ['bordered', 'tbody'],
        [':show-header="false"', 'tbody'],
    ])('is not covered with "%s", in %s', async (attributes, section) => {
        mountTable(attributes)
        await expect.poll(() => Math.abs(gap(section))).toBeLessThan(1.1)
    })

    it('follows rows that come later', async () => {
        const state = mountTable(':show-header="false"')
        const { rows } = state
        state.rows = []
        await nextTick()
        state.rows = rows
        await expect.poll(() => Math.abs(gap('tbody'))).toBeLessThan(1.1)
    })

    it('follows a new width', async () => {
        mountTable(':show-header="false"')
        await expect.poll(() => Math.abs(gap('tbody'))).toBeLessThan(1.1)
        const { width } = box(`.own ${part('table.checkbox-cell')}`)
        document
            .querySelector<HTMLElement>(`.own ${part('table.table')}`)!
            .style.setProperty('--bulma-table-cell-padding', '1em 2em')
        expect(box(`.own ${part('table.checkbox-cell')}`).width).toBeGreaterThan(width + 30)
        await expect.poll(() => Math.abs(gap('tbody'))).toBeLessThan(1.1)
    })

    it('starts at the edge again without sticky checkboxes', async () => {
        const state = mountTable()
        await expect.poll(() => Math.abs(gap('tbody'))).toBeLessThan(1.1)
        state.sticky = false
        await nextTick()
        expect(
            getComputedStyle(document.querySelector('.own td.id')!).getPropertyValue('left'),
        ).toBe(dir === 'rtl' ? 'auto' : '0px')
    })
})
