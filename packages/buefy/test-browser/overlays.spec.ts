import { page, userEvent } from 'vitest/browser'
import { expect, it } from 'vitest'

import { mount } from './mount'

it('keeps the focus in an open modal, and closes it with Escape', async () => {
    const state = mount(
        `<button>Outside</button>
        <b-modal v-model="state.open" has-modal-card>
            <div class="modal-card"><input aria-label="Name"><button>Save</button></div>
        </b-modal>`,
        { open: true },
    )
    const name = page.getByRole('textbox', { name: 'Name' })
    const save = page.getByRole('button', { name: 'Save' })
    await name.click()
    await expect.element(name).toHaveFocus()
    await userEvent.tab()
    await expect.element(save).toHaveFocus()
    // more often than there are elements in the modal
    for (let i = 0; i < 4; i++) {
        await userEvent.tab()
        expect(document.activeElement!.closest('.modal')).not.toBeNull()
    }
    await userEvent.keyboard('{Escape}')
    await expect.element(name).not.toBeInTheDocument()
    expect(state.open).toBe(false)
})

it('stops the page behind a modal from scrolling, until it closes', async () => {
    const state = mount(
        `<div style="height: 3000px"></div><b-modal v-model="state.open">Text</b-modal>`,
        { open: false },
    )
    const overflow = () => getComputedStyle(document.documentElement).overflowY
    expect(overflow()).not.toBe('hidden')
    state.open = true
    await expect.poll(overflow).toBe('hidden')
    await userEvent.keyboard('{Escape}')
    await expect.poll(overflow).not.toBe('hidden')
})

it('opens a dropdown with a click, and closes it with a click outside', async () => {
    const state = mount(
        `<b-dropdown v-model="state.value">
            <template #trigger><button class="button">Menu</button></template>
            <b-dropdown-item value="a">First</b-dropdown-item>
            <b-dropdown-item value="b">Second</b-dropdown-item>
        </b-dropdown>
        <p style="margin-top: 200px">Outside</p>`,
        { value: '' },
    )
    const second = page.getByText('Second')
    await expect.element(second).not.toBeVisible()
    await page.getByText('Menu').click()
    await expect.element(second).toBeVisible()
    await page.getByText('Outside').click()
    await expect.element(second).not.toBeVisible()
    await page.getByText('Menu').click()
    await second.click()
    expect(state.value).toBe('b')
    await expect.element(second).not.toBeVisible()
})

it('shows a toast on top of the page, and removes it', async () => {
    const state = mount(`<b-button @click="$buefy.toast.open(state)">Save</b-button>`, {
        message: 'Saved',
        // long enough for a slow machine to see it
        duration: 2000,
    })
    await page.getByText('Save', { exact: true }).click()
    const toast = page.getByText(state.message)
    await expect.element(toast).toBeVisible()
    const { x, y } = toast.element().getBoundingClientRect()
    expect(document.elementFromPoint(x + 2, y + 2)).toBe(toast.element())
    await expect.element(toast).not.toBeInTheDocument()
})
