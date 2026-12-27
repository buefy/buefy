import { page } from 'vitest/browser'
import { expect, it } from 'vitest'

import { mount } from './mount'

const table = (attributes: string) =>
    `<b-table :data="[{ id: 1 }]" :columns="[{ field: 'id', label: 'ID' }]" ${attributes} />`

it('names a table with a caption that is not shown, which takes no room', async () => {
    mount(`${table('')}${table('caption="Users" :show-caption="false"')}`)
    await expect.element(page.getByRole('table', { name: 'Users' })).toBeInTheDocument()
    // the name alone is also found with a caption that screen readers don't get
    await expect.element(page.getByRole('caption')).toHaveTextContent('Users')

    const [without, hidden] = document.querySelectorAll('table')
    expect(hidden.offsetHeight).toBe(without.offsetHeight)
    expect(hidden.offsetWidth).toBe(without.offsetWidth)
    expect(hidden.parentElement!.scrollHeight).toBe(without.parentElement!.scrollHeight)
    const { width, height } = hidden.caption!.getBoundingClientRect()
    expect(Math.max(width, height)).toBeLessThan(1)
})
