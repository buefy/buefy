import { page, userEvent } from 'vitest/browser'
import { expect, it, onTestFinished } from 'vitest'

import { mount } from './mount'

it('shows the clicked tab, and only that one', async () => {
    mount(
        `<b-tabs :animated="false">
            <b-tab-item label="One">First text</b-tab-item>
            <b-tab-item label="Two">Second text</b-tab-item>
        </b-tabs>`,
    )
    await expect.element(page.getByText('First text')).toBeVisible()
    await page.getByText('Two').click()
    await expect.element(page.getByText('Second text')).toBeVisible()
    await expect.element(page.getByText('First text')).not.toBeVisible()
})

it('sorts a table by the clicked column', async () => {
    mount(
        `<b-table :data="state.rows" :columns="[{ field: 'name', label: 'Name', sortable: true }]" />`,
        { rows: [{ name: 'Bo' }, { name: 'Al' }, { name: 'Cy' }] },
    )
    const names = () => Array.from(document.querySelectorAll('td'), (td) => td.textContent.trim())
    const header = page.getByRole('columnheader').getByText('Name')
    expect(names()).toEqual(['Bo', 'Al', 'Cy'])
    await header.click()
    await expect.poll(names).toEqual(['Al', 'Bo', 'Cy'])
    await header.click()
    await expect.poll(names).toEqual(['Cy', 'Bo', 'Al'])
})

it('shows the burger menu of a navbar only on small screens', async () => {
    mount(
        `<b-navbar><template #start><b-navbar-item href="#">Docs</b-navbar-item></template></b-navbar>`,
    )
    const burger = page.getByRole('button', { name: 'menu' })
    const link = page.getByText('Docs')
    await expect.element(link).toBeVisible()
    onTestFinished(() => page.viewport(1200, 800))
    await page.viewport(400, 800)
    await expect.element(link).not.toBeVisible()
    await burger.click()
    await expect.element(link).toBeVisible()
})

it('opens and closes a collapse', async () => {
    mount(
        `<b-collapse :model-value="false" aria-id="content">
            <template #trigger><b-button aria-controls="content">Toggle</b-button></template>
            Hidden text
        </b-collapse>`,
    )
    const text = page.getByText('Hidden text')
    await expect.element(text).not.toBeVisible()
    await page.getByText('Toggle').click()
    await expect.element(text).toBeVisible()
    await userEvent.keyboard('{Enter}')
    await expect.element(text).not.toBeVisible()
})

it('shows the placeholder of an image while a new one loads', async () => {
    const image = (color: string) =>
        `data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"><rect width="9" height="9" fill="${color}"/></svg>`
    const state = mount(
        `<b-image :src="state.src" alt="Photo" :lazy="false">
            <template #placeholder><p>Loading</p></template>
        </b-image>`,
        { src: image('red') },
    )
    const placeholder = page.getByText('Loading')
    await expect.element(placeholder).not.toBeInTheDocument()
    // doesn't exist, so it never finishes loading
    state.src = '/missing.png'
    await expect.element(placeholder).toBeVisible()
    state.src = image('blue')
    await expect.element(placeholder).not.toBeInTheDocument()
})
