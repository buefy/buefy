import { nextTick } from 'vue'
import { page, userEvent } from 'vitest/browser'
import { expect, it } from 'vitest'

import { part } from '../test-adapters/parts'
import { mount } from './mount'
import './no-animations.css'

it('keeps the focus and the text of an input when a row is added above', async () => {
    const { rows } = mount(
        `<b-table :data="rows" default-sort="name" custom-row-key="id">
            <b-table-column field="name" label="Name" sortable v-slot="{ row }">
                <input v-model="row.name" :aria-label="'Name ' + row.id" />
            </b-table-column>
        </b-table>`,
        { rows: ['b', 'd', 'f'].map((name, id) => ({ id, name })) },
    )
    const input = page.getByRole('textbox', { name: 'Name 1' })
    await userEvent.click(input)
    await userEvent.keyboard('{End}2')
    expect(rows[1].name).toBe('d2')

    rows.push({ id: 3, name: 'a' })
    await nextTick()
    const values = () =>
        Array.from(document.querySelectorAll<HTMLInputElement>('td input'), (el) => el.value)
    await expect.poll(values).toEqual(['a', 'b', 'd2', 'f'])
    await userEvent.keyboard('3')

    expect(rows.map(({ name }) => name)).toEqual(['b', 'd23', 'f', 'a'])
    await expect.element(input).toHaveFocus()
})

it('sorts, filters and counts rows that are added, removed or replaced', async () => {
    const { rows } = mount(
        `<b-table :data="rows" default-sort="name" custom-row-key="name" paginated :per-page="2">
            <b-table-column field="name" label="Name" sortable searchable v-slot="{ row }">
                {{ row.name }}
            </b-table-column>
        </b-table>`,
        { rows: ['a5', 'b', 'a3', 'a1'].map((name) => ({ name })) },
    )
    const shown = () => ({
        names: Array.from(document.querySelectorAll('tbody td'), (td) => td.textContent!.trim()),
        pages: document.querySelectorAll(`${part('pagination.list')} ${part('pagination.button')}`)
            .length,
    })
    await userEvent.fill(page.getByRole('textbox'), 'a')
    await expect.poll(shown).toEqual({ names: ['a1', 'a3'], pages: 2 })

    rows.push({ name: 'a2' }, { name: 'b2' })
    await expect.poll(shown).toEqual({ names: ['a1', 'a2'], pages: 2 })

    rows.splice(3, 1)
    await expect.poll(shown).toEqual({ names: ['a2', 'a3'], pages: 2 })

    rows[1] = { name: 'a0' }
    await expect.poll(shown).toEqual({ names: ['a0', 'a2'], pages: 2 })

    rows.push({ name: 'a1' })
    await expect.poll(shown).toEqual({ names: ['a0', 'a1'], pages: 3 })
})
