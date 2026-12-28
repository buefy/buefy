import { page } from 'vitest/browser'
import { expect, it, onTestFinished } from 'vitest'

import { mount } from './mount'

it.each([
    ['default-sort', 'default-sort="name"'],
    ['a click on a header', ''],
])('removes the sorting by %s with the button above the cards', async (_title, attributes) => {
    onTestFinished(() => page.viewport(1200, 800))
    mount(
        `<b-table :data="state.rows" sort-multiple ${attributes}>
            <b-table-column field="age" label="Age" sortable v-slot />
            <b-table-column field="name" label="Name" sortable v-slot="{ row }">{{ row.name }}</b-table-column>
        </b-table>`,
        { rows: [{ name: 'c' }, { name: 'a' }, { name: 'b' }] },
    )
    const names = () =>
        Array.from(document.querySelectorAll('td:last-child'), (td) => td.textContent.trim())
    if (!attributes) await page.getByRole('columnheader', { name: 'Name' }).click()
    await expect.poll(names).toEqual(['a', 'b', 'c'])

    await page.viewport(375, 700)
    const select = page.getByRole('combobox')
    await expect.element(select).toHaveValue('1')
    await page.getByRole('button', { name: 'Remove sorting' }).click()
    await expect.poll(names).toEqual(['c', 'a', 'b'])
    expect((select.element() as HTMLSelectElement).selectedIndex).toBe(-1)
})
