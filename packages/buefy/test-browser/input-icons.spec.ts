import axe from 'axe-core'
import { page, userEvent } from 'vitest/browser'
import { expect, it } from 'vitest'

import { mount } from './mount'
import './no-animations.css'
import { part } from '../test-adapters/parts'

const press = (keys: string) => userEvent.keyboard(keys)
const button = (name: string) => page.getByRole('button', { name })
const settle = () => new Promise((resolve) => setTimeout(resolve, 100))

it('reveals a password with the keyboard, and stays at the button', async () => {
    mount(`<b-input type="password" model-value="secret" password-reveal aria-label="Password" />`)
    const input = page.getByLabelText('Password', { exact: true })
    await press('{Tab}')
    await expect.element(input).toHaveFocus()
    await press('{Tab}')
    const reveal = button('Show password')
    await expect.element(reveal).toHaveFocus()
    await press(' ')
    await expect.element(input).toHaveAttribute('type', 'text')
    await expect.element(reveal).toHaveAttribute('aria-pressed', 'true')
    await expect.element(reveal).toHaveFocus()
    await press('{Enter}')
    await expect.element(input).toHaveAttribute('type', 'password')

    // the mouse goes on in the input
    ;(document.activeElement as HTMLElement).blur()
    await userEvent.click(reveal)
    await expect.element(input).toHaveAttribute('type', 'text')
    await expect.element(input).toHaveFocus()
})

it('shows the focus on the button that reveals a password', async () => {
    mount(`<b-input type="password" model-value="secret" password-reveal />`)
    await press('{Tab}{Tab}')
    const reveal = button('Show password')
    await expect.element(reveal).toHaveFocus()
    expect(getComputedStyle(reveal.element()).outlineStyle).toBe('solid')
})

it('clears an autocomplete with the keyboard, and goes on in the input', async () => {
    const state = mount(
        `<b-autocomplete v-model="value" :data="['Oslo']" clearable aria-label="City" />`,
        { value: 'Oslo' },
    )
    await press('{Tab}{Tab}')
    await expect.element(button('Clear')).toHaveFocus()
    await press('{Enter}')
    await expect.poll(() => state.value).toBe('')
    await expect.element(page.getByLabelText('City')).toHaveFocus()
})

it('does not open a picker when its icon clears it and disappears', async () => {
    const state = mount(
        `<b-datepicker v-model="date" :icon-right="date ? 'close' : ''" icon-right-clickable
            aria-icon-right-label="Clear date" @icon-right-click="clear" />`,
        {
            date: new Date(2026, 0, 15) as Date | null,
            clear(event: MouseEvent) {
                // the click would open the picker
                event.stopPropagation()
                state.date = null
            },
        },
    )
    ;(button('Clear date').element() as HTMLElement).focus()
    await press('{Enter}')
    await expect.poll(() => state.date).toBeNull()
    await settle()
    expect(document.activeElement).toBe(document.querySelector(`${part('datepicker')} input`))
    expect(document.querySelector(part('dropdown', 'open'))).toBeNull()
})

it('has no problems for screen readers', async () => {
    mount(`<main>
        <b-input aria-label="A" icon="magnify" icon-clickable icon-right="close" icon-right-clickable />
        <b-input aria-label="B" type="password" password-reveal />
        <b-input aria-label="C" type="password" password-reveal disabled />
        <b-autocomplete aria-label="D" model-value="a" clearable />
        <b-datetimepicker aria-label="E" icon-right="close" icon-right-clickable />
    </main>`)
    const { violations } = await axe.run(document.body, {
        runOnly: { type: 'tag', values: ['cat.aria', 'cat.name-role-value', 'cat.keyboard'] },
    })
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([])
})
