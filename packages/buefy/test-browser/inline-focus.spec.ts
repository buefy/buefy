import { page, userEvent } from 'vitest/browser'
import { expect, it } from 'vitest'

import { mount } from './mount'
import './no-animations.css'
import { part } from '../test-adapters/parts'

const press = (keys: string) => userEvent.keyboard(keys)

/** Presses a key until the button has the focus. A trap would go around forever. */
const expectToReach = async (name: string, keys: string) => {
    const button = page.getByRole('button', { name, exact: true }).element()
    for (let i = 0; i < 60 && document.activeElement !== button; i++) await press(keys)
    expect(document.activeElement).toBe(button)
}

it.each([
    '<b-timepicker inline />',
    '<b-datepicker inline />',
    '<b-datetimepicker inline />',
    '<b-clockpicker inline />',
    '<b-colorpicker inline />',
    '<b-dropdown inline><b-dropdown-item>One</b-dropdown-item></b-dropdown>',
])('Tab leaves %s in both directions', async (template) => {
    mount(`<button>Before</button>${template}<button>After</button>`)
    await userEvent.click(page.getByText('Before'))
    await press('{Tab}')
    expect(document.activeElement!.closest(part('dropdown.menu'))).not.toBeNull()
    await expectToReach('After', '{Tab}')
    await press('{Shift>}{Tab}{/Shift}')
    expect(document.activeElement!.closest(part('dropdown.menu'))).not.toBeNull()
    await expectToReach('Before', '{Shift>}{Tab}{/Shift}')
})

it('goes back from the time to the day in a menu, and stays in the menu', async () => {
    mount(`<b-datetimepicker v-model="date" /><button>After</button>`, {
        date: new Date(2026, 0, 15, 10, 30),
    })
    await userEvent.click(document.querySelector('input')!)
    await expect
        .poll(() => document.querySelector(`${part('datepicker')} ${part('dropdown', 'open')}`))
        .not.toBeNull()
    const menu = document.querySelector(`${part('datepicker')} ${part('dropdown.menu')}`)!
    const time = menu.querySelector(part('timepicker'))!
    time.querySelector('select')!.focus()
    const inTime = []
    for (let i = 0; i < 20; i++) {
        await press('{Shift>}{Tab}{/Shift}')
        expect(menu.contains(document.activeElement)).toBe(true)
        inTime.push(time.contains(document.activeElement))
    }
    expect(inTime).toContain(false)
})
