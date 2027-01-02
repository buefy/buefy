import { userEvent } from 'vitest/browser'
import { describe, expect, it } from 'vitest'

import { mount } from './mount'
import './short-animations.css'
import { anyPart, part } from '../test-adapters/parts'

/* Picking a date closes the calendar, and the focus must not get lost with it. */

const $ = <T extends HTMLElement = HTMLElement>(selector: string) =>
    document.querySelector<T>(selector)!
const isOpen = () => !!$(part('dropdown.menu'))?.checkVisibility()
/** Longer than the transition, in which the calendar is still visible and can take the focus. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 250))
const cell = (text: string) =>
    [
        ...document.querySelectorAll<HTMLElement>(
            `${anyPart('datepicker.day', 'datepicker.month')}[role="button"]`,
        ),
    ].find((element) => element.textContent?.trim() === text)!
const open = async (trigger: string) => {
    await userEvent.click($(trigger))
    await expect.poll(isOpen).toBe(true)
    await settle()
}
const expectClosedWithFocusOn = async (selector: string) => {
    await expect.poll(isOpen).toBe(false)
    await settle()
    expect(isOpen()).toBe(false)
    expect(document.activeElement).toBe($(selector))
}

const data = () => ({
    date: new Date(2026, 0, 15) as Date | null,
    range: [] as Date[],
    start: new Date(2026, 0, 15),
    submits: 0,
})
const button = '<template #trigger><button type="button" class="trigger">Pick</button></template>'
const cases: [name: string, attributes: string, slot: string, trigger: string][] = [
    ['an input', '', '', 'input'],
    ['an editable input', 'editable', '', 'input'],
    ['an input that opens on focus', 'open-on-focus', '', 'input'],
    ['an input with the calendar in the body', 'append-to-body', '', 'input'],
    ['a trigger of the app', '', button, '.trigger'],
]

describe.each(cases)('with %s', (_, attributes, slot, trigger) => {
    const template = `<form @submit.prevent="submits++">
        <b-datepicker v-model="date" ${attributes}>${slot}</b-datepicker></form>`

    it('returns the focus after a click on a day', async () => {
        const state = mount(template, data())
        await open(trigger)
        await userEvent.click(cell('20'))
        await expectClosedWithFocusOn(trigger)
        expect(state.date?.getDate()).toBe(20)
    })

    it.each(['{Enter}', '[Space]', '{Enter>3/}'])(
        'returns the focus after %s on a day, and stays closed',
        async (keys) => {
            const state = mount(template, data())
            await open(trigger)
            cell('15').focus()
            await userEvent.keyboard('{ArrowRight}')
            await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('16')
            await userEvent.keyboard(keys)
            await expectClosedWithFocusOn(trigger)
            expect(state.date?.getDate()).toBe(16)
            expect(state.submits).toBe(0)
        },
    )
})

it('opens again with the next Enter', async () => {
    mount('<b-datepicker v-model="date" />', data())
    await open('input')
    cell('20').focus()
    await userEvent.keyboard('{Enter}')
    await expectClosedWithFocusOn('input')
    await userEvent.keyboard('{Enter}')
    await expect.poll(isOpen).toBe(true)
})

it('returns the focus after picking a month', async () => {
    const state = mount('<b-datepicker v-model="date" type="month" />', data())
    await open('input')
    await userEvent.click(cell('May'))
    await expectClosedWithFocusOn('input')
    expect(state.date?.getMonth()).toBe(4)
})

it('returns the focus after the end of a range, not after its start', async () => {
    mount('<b-datepicker v-model="range" range :focused-date="start" />', data())
    await open('input')
    await userEvent.click(cell('10'))
    await settle()
    expect(isOpen()).toBe(true)
    expect($(part('dropdown.menu')).contains(document.activeElement)).toBe(true)
    await userEvent.click(cell('12'))
    await expectClosedWithFocusOn('input')
})

it('returns the focus from a button in the footer that changes the date', async () => {
    const state = mount(
        `<b-datepicker v-model="date"><button type="button" class="clear" @click="date = null">
            Clear</button></b-datepicker>`,
        data(),
    )
    await open('input')
    $('.clear').focus()
    await userEvent.keyboard('{Enter}')
    await expectClosedWithFocusOn('input')
    expect(state.date).toBeNull()
})

it('leaves the focus in the calendar if that stays open', async () => {
    mount('<b-datepicker v-model="date" :close-on-click="false" />', data())
    await open('input')
    await userEvent.click(cell('20'))
    await settle()
    expect(isOpen()).toBe(true)
    expect($(part('dropdown.menu')).contains(document.activeElement)).toBe(true)
})

it('leaves the focus where the app moves it', async () => {
    const state = mount(
        `<b-datepicker :model-value="date" @update:model-value="date = $event; $refs.next.focus()" />
        <input ref="next" class="next">`,
        data(),
    )
    await open(`${part('datepicker')} input`)
    await userEvent.click(cell('20'))
    await expectClosedWithFocusOn('.next')
    expect(state.date?.getDate()).toBe(20)
})

describe('after a touch, which would open the keyboard in a text field', () => {
    const press = (element: HTMLElement, pointerType: string) =>
        element.dispatchEvent(new PointerEvent('pointerdown', { pointerType, bubbles: true }))
    const pick = (day: string, pointerType: string) => {
        press(cell(day), pointerType)
        cell(day).focus()
        cell(day).click()
    }

    it.each([
        ['touch', 'editable', part('dropdown.trigger')],
        ['pen', 'editable', part('dropdown.trigger')],
        ['touch', 'editable append-to-body', part('dropdown.trigger')],
        ['touch', 'editable open-on-focus', part('dropdown.trigger')],
        ['mouse', 'editable', 'input'],
        ['touch', '', 'input'],
    ])('a %s with "%s" moves the focus to %s', async (pointerType, attributes, selector) => {
        const state = mount(`<b-datepicker v-model="date" ${attributes} />`, data())
        await open('input')
        pick('20', pointerType)
        await expectClosedWithFocusOn(selector)
        expect(state.date?.getDate()).toBe(20)
    })

    it('returns the focus to a button', async () => {
        const state = mount(
            `<b-datepicker v-model="date" editable>${button}</b-datepicker>`,
            data(),
        )
        await open('.trigger')
        pick('20', 'touch')
        await expectClosedWithFocusOn('.trigger')
        expect(state.date?.getDate()).toBe(20)
    })

    it('returns the focus to the field if a key picks the day', async () => {
        const state = mount('<b-datepicker v-model="date" editable />', data())
        await open('input')
        press($(part('datepicker.header')), 'touch')
        cell('20').focus()
        await userEvent.keyboard('{Enter}')
        await expectClosedWithFocusOn('input')
        expect(state.date?.getDate()).toBe(20)
    })
})

describe('Tab after typing', () => {
    const fields = (attributes = '') => `
        <b-datepicker v-model="date" editable ${attributes} /><input class="next">`
    const type = async (text: string) => {
        await open(`${part('datepicker')} input`)
        await userEvent.fill($(`${part('datepicker')} input`), text)
        await userEvent.keyboard('{Tab}')
    }

    it.each([
        ['1/20/2026', '', 20],
        ['1/20/2026', 'append-to-body', 20],
        ['1/20/2026', 'open-on-focus', 20],
        ['abc', '', undefined],
    ])('goes from "%s" to the next field, with %s', async (text, attributes, day) => {
        const state = mount(fields(attributes), data())
        await type(text)
        await expectClosedWithFocusOn('.next')
        expect(state.date?.getDate()).toBe(day)
    })

    it('still goes into the calendar from a text that did not change', async () => {
        mount(fields(), data())
        await open(`${part('datepicker')} input`)
        await userEvent.keyboard('{Tab}')
        await settle()
        expect(isOpen()).toBe(true)
        expect($(part('dropdown.menu')).contains(document.activeElement)).toBe(true)
    })

    it('goes into a calendar that stays open', async () => {
        mount(fields(':close-on-click="false"'), data())
        await type('1/20/2026')
        await settle()
        expect(isOpen()).toBe(true)
        expect($(part('dropdown.menu')).contains(document.activeElement)).toBe(true)
    })

    it('does not leave the calendar unusable', async () => {
        const state = mount(fields(), data())
        await type('1/20/2026')
        await expectClosedWithFocusOn('.next')
        await open(`${part('datepicker')} input`)
        await userEvent.click(cell('21'))
        await expectClosedWithFocusOn(`${part('datepicker')} input`)
        expect(state.date?.getDate()).toBe(21)
    })
})
