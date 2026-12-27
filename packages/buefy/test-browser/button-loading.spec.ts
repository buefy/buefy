import { page, userEvent } from 'vitest/browser'
import { expect, it } from 'vitest'

import { mount } from './mount'

const form = `<form @submit.prevent="state.sent++; state.loading = true">
    <input aria-label="Name" />
    <b-button native-type="submit" :loading="state.loading">Send</b-button>
</form>`

it.each(['Enter', ' '])('sends a form once with the key "%s"', async (key) => {
    const state = mount(form, { sent: 0, loading: false })
    const button = page.getByRole('button', { name: 'Send' }).element() as HTMLElement
    button.focus()
    await userEvent.keyboard(key === ' ' ? ' ' : '{Enter}')
    await expect.poll(() => button.getAttribute('aria-busy')).toBe('true')
    await userEvent.keyboard(key === ' ' ? ' ' : '{Enter}')
    expect(state.sent).toBe(1)
    expect(document.activeElement).toBe(button)

    state.loading = false
    await expect.poll(() => button.getAttribute('aria-busy')).toBe(null)
    await userEvent.keyboard(key === ' ' ? ' ' : '{Enter}')
    await expect.poll(() => state.sent).toBe(2)
})

it('sends a form once with Enter in a field', async () => {
    const state = mount(form, { sent: 0, loading: false })
    await page.getByLabelText('Name').click()
    await userEvent.keyboard('{Enter}')
    await expect.poll(() => state.loading).toBe(true)
    await userEvent.keyboard('{Enter}')
    expect(state.sent).toBe(1)
})

it('opens a dropdown whose trigger is loading, as with the mouse', async () => {
    mount(
        `<b-dropdown aria-role="list">
            <template #trigger><b-button loading>Menu</b-button></template>
            <b-dropdown-item aria-role="listitem">First</b-dropdown-item>
        </b-dropdown>`,
    )
    ;(page.getByRole('button', { name: 'Menu' }).element() as HTMLElement).focus()
    await userEvent.keyboard('{Enter}')
    await expect.element(page.getByText('First')).toBeVisible()
})
