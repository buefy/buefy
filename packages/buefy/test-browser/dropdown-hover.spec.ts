import { userEvent } from 'vitest/browser'
import { describe, expect, it } from 'vitest'

import { mount } from './mount'
import { part } from '../test-adapters/parts'

/* A menu that opens under the mouse has to work without one too. */

const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!
const isOpen = () => $(part('dropdown.menu')).checkVisibility()
const focused = () => document.activeElement
/** Longer than it takes to open. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 150))
const press = (key: string) => userEvent.keyboard(key === 'Space' ? '[Space]' : `{${key}}`)

const mountDropdown = (trigger: string, attributes = '', triggers = ['hover']) =>
    mount(
        `<div style="padding: 50px"><b-dropdown v-model="value" :triggers="triggers" ${attributes}
            @active-change="changes.push($event)">
            <template #trigger>${trigger}</template>
            <b-dropdown-item class="item" value="a">Item</b-dropdown-item>
        </b-dropdown><p class="outside">Outside</p></div>`,
        { triggers, value: null as string | null, changes: [] as boolean[] },
    )

const button = '<button class="open">Open</button>'

describe.each([
    ['a button', button, '.open'],
    ['text', '<span>Open</span>', part('dropdown.trigger')],
])('a hover menu with %s as its trigger', (_, trigger, target) => {
    it.each([
        ['Enter', ''],
        ['Space', ''],
        ['Enter', 'append-to-body'],
    ])('opens and closes with %s %s', async (key, attributes) => {
        const { changes } = mountDropdown(trigger, attributes)
        $(target).focus()
        await press(key)
        await expect.poll(isOpen).toBe(true)
        await expect.poll(focused).toBe($('.item'))
        $(target).focus()
        await press(key)
        await expect.poll(isOpen).toBe(false)
        expect(changes).toEqual([true, false])

        await press(key)
        await expect.poll(isOpen).toBe(true)
        await settle()
        await press('Escape')
        await expect.poll(isOpen).toBe(false)
        expect(focused()).toBe($(target))
    })

    it('chooses an item and returns the focus', async () => {
        const state = mountDropdown(trigger)
        $(target).focus()
        await press('Enter')
        await expect.poll(isOpen).toBe(true)
        await expect.poll(focused).toBe($('.item'))
        await press('Enter')
        await expect.poll(() => state.value).toBe('a')
        await expect.poll(isOpen).toBe(false)
        expect(focused()).toBe($(target))
    })

    it('closes with a click outside', async () => {
        mountDropdown(trigger)
        $(target).focus()
        await press('Enter')
        await expect.poll(isOpen).toBe(true)
        await userEvent.click($('.outside'))
        await expect.poll(isOpen).toBe(false)
    })
})

it('opens on focus and closes with Enter', async () => {
    const { changes } = mountDropdown('<span>Open</span>', '', ['hover', 'focus'])
    await userEvent.tab()
    await expect.poll(isOpen).toBe(true)
    await press('Enter')
    await expect.poll(isOpen).toBe(false)
    expect(changes).toEqual([true, false])
})

it.each([[['hover']], [['hover', 'click']]])(
    'only follows the mouse, also when it clicks, with %o',
    async (triggers) => {
        const { changes } = mountDropdown(button, '', triggers)
        await userEvent.hover($('.open'))
        await expect.poll(isOpen).toBe(true)
        await userEvent.click($('.open'))
        await userEvent.dblClick($('.open'))
        await settle()
        expect(isOpen()).toBe(true)
        await userEvent.hover($('.outside'))
        await expect.poll(isOpen).toBe(false)
        expect(changes).toEqual([true, false])
    },
)

describe.each(['', 'position="is-top-right"', 'position="is-auto-right"'])(
    'a hover menu in the body, %s',
    (position) => {
        /** Moves like a real mouse, so that it crosses each border. */
        const moveTo = async (selector: string) => {
            await userEvent.hover($(selector))
            await settle()
        }

        it('follows the mouse from the trigger to the menu and back', async () => {
            const state = mountDropdown(button, `append-to-body ${position}`)
            $('.open').parentElement!.style.marginTop = '100px'
            await moveTo('.open')
            expect(isOpen()).toBe(true)
            await moveTo('.item')
            expect(isOpen()).toBe(true)
            await moveTo('.open')
            expect(isOpen()).toBe(true)
            expect(state.changes).toEqual([true])

            await moveTo('.item')
            await moveTo('.outside')
            expect(isOpen()).toBe(false)
            expect(state.changes).toEqual([true, false])
            await moveTo('.open')
            await moveTo('.outside')
            expect(isOpen()).toBe(false)
        })

        it('closes with a click on an item', async () => {
            const state = mountDropdown(button, `append-to-body ${position}`)
            $('.open').parentElement!.style.marginTop = '100px'
            await moveTo('.open')
            await userEvent.click($('.item'))
            await expect.poll(isOpen).toBe(false)
            expect(state.value).toBe('a')
            expect(state.changes).toEqual([true, false])
            await moveTo('.outside')
            await moveTo('.open')
            expect(isOpen()).toBe(true)
        })
    },
)

/* Before 3.6, an app had to do this itself. */
describe.each([
    ['nothing', ''],
    ['a click', '@click="$refs.menu.toggle()"'],
    ['a click with isActive', '@click="$refs.menu.isActive = !$refs.menu.isActive"'],
    ['a keydown', '@keydown.enter="$refs.menu.toggle()" @keydown.space="$refs.menu.toggle()"'],
    ['a keyup', '@keyup.enter="$refs.menu.toggle()" @keyup.space="$refs.menu.toggle()"'],
])('a hover menu if the app handles %s', (_, listeners) => {
    const own = button.replace('<button', `<button ${listeners}`)
    /** A person holds a key for a while. */
    const hold = async (key: string) => {
        await userEvent.keyboard(`{${key}>}`)
        await new Promise((resolve) => setTimeout(resolve, 80))
        await userEvent.keyboard(`{/${key}}`)
        await settle()
    }

    it.each([
        ['Enter', 'Enter'],
        ['Space', ' '],
    ])('toggles once with %s', async (_, key) => {
        const { changes } = mountDropdown(own, 'ref="menu"')
        for (const expected of [true, false, true]) {
            // opening moves the focus into the menu
            $('.open').focus()
            await hold(key)
            expect(isOpen()).toBe(expected)
        }
        expect(changes).toEqual([true, false, true])
    })
})

it('stays closed if Escape closes it while Enter is down', async () => {
    mountDropdown(button)
    $('.open').focus()
    await press('Enter')
    await expect.poll(isOpen).toBe(true)
    await settle()
    await userEvent.keyboard('{Enter>}{Escape}')
    await expect.poll(isOpen).toBe(false)
    await userEvent.keyboard('{/Enter}')
    await settle()
    expect(isOpen()).toBe(false)
})

it('does not open with a later key press elsewhere if its keyup got lost', async () => {
    mountDropdown(button)
    const lose = (event: Event) => event.stopImmediatePropagation()
    window.addEventListener('keyup', lose, { capture: true, once: true })
    $('.open').focus()
    await press('Enter')
    $('.outside').tabIndex = 0
    $('.outside').focus()
    await press('Enter')
    await settle()
    expect(isOpen()).toBe(false)
})
