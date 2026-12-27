import axe from 'axe-core'
import { page, userEvent } from 'vitest/browser'
import { describe, expect, it } from 'vitest'

import { getContrast } from './get-contrast'
import { mount } from './mount'
import './no-animations.css'

const press = (keys: string) => userEvent.keyboard(keys)
const slider = (name: string) => page.getByRole('slider', { name })
const input = () => document.querySelector<HTMLInputElement>('.b-clockpicker input')!
const isOpen = () => document.querySelector('.b-clockpicker .dropdown.is-active') !== null
const time = (date: Date | null) => date && `${date.getHours()}:${date.getMinutes()}`

const data = (rest = {}) => ({ date: new Date(2026, 0, 15, 10, 30) as Date | null, ...rest })

describe.each(['', 'append-to-body', 'editable', 'editable open-on-focus append-to-body'])(
    'a clock in a menu, %s',
    (attributes) => {
        const template = `<b-clockpicker v-model="date" locale="en-US" ${attributes} />`

        it('sets a time without a mouse', async () => {
            const state = mount(template, data())
            await press('{Tab}')
            expect(document.activeElement).toBe(input())
            await press('{Enter}')
            await expect.element(slider('Hours')).toHaveFocus()
            await press('{ArrowRight}{ArrowRight}')
            // 11 AM is the last hour of the morning
            expect(time(state.date)).toBe('11:30')
            await expect.element(slider('Hours')).toHaveFocus()

            await press('{Enter}')
            await expect.element(slider('Min')).toHaveFocus()
            await press('{ArrowDown}')
            expect(time(state.date)).toBe('11:25')

            await press('{Enter}')
            await expect.poll(isOpen).toBe(false)
            expect(document.activeElement).toBe(input())
            expect(input().value).toBe('11:25 AM')
            // nothing opens it again
            await new Promise((resolve) => setTimeout(resolve, 100))
            expect(isOpen()).toBe(false)
        })

        it('returns the focus with Escape', async () => {
            mount(template, data())
            input().focus()
            await press('{Enter}')
            await expect.element(slider('Hours')).toHaveFocus()
            await press('{Escape}')
            await expect.poll(isOpen).toBe(false)
            expect(document.activeElement).toBe(input())
        })
    },
)

it('reaches all controls with Tab, and leaves an inline clock', async () => {
    const state = mount(
        `<b-clockpicker v-model="date" locale="en-US" inline /><button>After</button>`,
        data(),
    )
    const focused = () => {
        const element = document.activeElement!
        return element.getAttribute('aria-label') ?? element.textContent!.trim()
    }
    const order = []
    for (let i = 0; i < 6; i++) {
        await press('{Tab}')
        order.push(focused())
    }
    expect(order).toEqual(['Hours 10', 'Min 30', 'AM', 'PM', 'Hours', 'After'])

    await press('{Shift>}{Tab}{Tab}{/Shift}{Enter}')
    await expect.poll(() => time(state.date)).toBe('22:30')
    await expect.element(page.getByRole('button', { name: 'PM' })).toHaveFocus()
})

it('shows the focus', async () => {
    mount(`<b-clockpicker v-model="date" locale="en-US" inline />`, data())
    for (let i = 0; i < 5; i++) {
        await press('{Tab}')
        const { outlineStyle, outlineWidth } = getComputedStyle(document.activeElement!)
        expect([outlineStyle, outlineWidth]).toEqual(['solid', '2px'])
    }
    expect(document.activeElement).toBe(slider('Hours').element())
    expect(getContrast(getComputedStyle(document.activeElement!).outlineColor)).toBeGreaterThan(3)
})

it('skips times outside of the limits', async () => {
    const state = mount(
        `<b-clockpicker v-model="date" hour-format="24" inline :min-time="min" :max-time="max"
            :unselectable-times="[new Date(2026, 0, 15, 10, 45)]" :increment-minutes="15" />`,
        data({ min: new Date(2026, 0, 15, 9, 15), max: new Date(2026, 0, 15, 17, 0) }),
    )
    ;(slider('Hours').element() as HTMLElement).focus()
    await press('{End}')
    expect(state.date!.getHours()).toBe(17)
    await press('{Home}')
    expect(state.date!.getHours()).toBe(9)
    await press('{ArrowRight}{Enter}')
    await expect.element(slider('Min')).toHaveFocus()
    // 10:45 can't be selected
    await press('{End}')
    expect(time(state.date)).toBe('10:30')
})

it('moves the focus only for the keyboard', async () => {
    const state = mount(`<b-clockpicker v-model="date" locale="en-US" />`, data())
    await userEvent.click(input())
    await expect.poll(isOpen).toBe(true)
    expect(document.activeElement).toBe(input())
    // the mouse still goes on to the minutes by itself, and then closes the clock
    const click = async (label: string) => {
        const numbers = [...document.querySelectorAll('.b-clockpicker-face-number')]
        await userEvent.click(numbers.find((number) => number.textContent === label)!)
    }
    await click('3')
    await expect.element(slider('Min')).toBeInTheDocument()
    expect(document.activeElement).toBe(input())
    await click('45')
    await expect.poll(isOpen).toBe(false)
    expect(time(state.date)).toBe('3:45')
})

it('has no problems for screen readers', async () => {
    mount(
        `<main>
            <b-clockpicker v-model="date" inline />
            <b-clockpicker v-model="date" inline disabled />
            <b-clockpicker v-model="date" aria-label="Time" />
        </main>`,
        data(),
    )
    input().focus()
    await press('{Enter}')
    await expect.poll(isOpen).toBe(true)
    const { violations } = await axe.run(document.body, {
        runOnly: { type: 'tag', values: ['cat.aria', 'cat.name-role-value', 'cat.keyboard'] },
    })
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([])
})

it.each([
    ['AM', '', '12 AM', '0:0', '12:00 AM'],
    ['PM', '', '12 PM', '12:0', '12:00 PM'],
    ['24 hours', 'hour-format="24"', '00', '0:0', '00:00'],
])(
    'confirms the first hour and minute of an empty clock, %s',
    async (half, attrs, hour, set, text) => {
        const state = mount(`<b-clockpicker v-model="date" locale="en-US" ${attrs} />`, {
            date: null as Date | null,
        })
        input().focus()
        await press('{Enter}')
        await expect.element(slider('Hours')).toHaveFocus()
        if (half === 'PM') {
            ;(page.getByRole('button', { name: 'PM' }).element() as HTMLElement).focus()
            await press('{Enter}')
            ;(slider('Hours').element() as HTMLElement).focus()
        }
        await expect.element(slider('Hours')).toHaveAttribute('aria-valuetext', hour)
        await press('{Enter}')
        await expect.element(slider('Min')).toHaveFocus()
        await expect.element(slider('Min')).toHaveAttribute('aria-valuetext', '00')
        await press('{Enter}')
        await expect.poll(isOpen).toBe(false)
        expect(time(state.date)).toBe(set)
        expect(input().value).toBe(text)
    },
)

it('stays in the input when Enter applies a typed time', async () => {
    const state = mount(`<b-clockpicker v-model="date" locale="en-US" editable />`, data())
    await userEvent.fill(input(), '9:15 AM')
    await press('{Enter}')
    await expect.poll(() => time(state.date)).toBe('9:15')
    await expect.poll(isOpen).toBe(true)
    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(document.activeElement).toBe(input())
    // nothing left to apply
    await press('{Enter}')
    await expect.element(slider('Hours')).toHaveFocus()
})

it.each([true, false])(
    'stays in the input when Enter rejects a typed text (with a time: %s)',
    async (hasTime) => {
        const state = mount(`<b-clockpicker v-model="date" locale="en-US" editable />`, {
            date: hasTime ? new Date(2026, 0, 15, 10, 30) : null,
        })
        await userEvent.fill(input(), 'later')
        await press('{Enter}')
        await expect.poll(isOpen).toBe(true)
        await new Promise((resolve) => setTimeout(resolve, 100))
        expect(document.activeElement).toBe(input())
        expect(state.date).toBeNull()
        await press('{Enter}')
        await expect.element(slider('Hours')).toHaveFocus()
    },
)

describe.each(['', 'append-to-body'])('a trigger of the app, %s', (attributes) => {
    const clock = (trigger: string) =>
        `<b-clockpicker v-model="date" locale="en-US" ${attributes}>
            <template #trigger>${trigger}</template>
        </b-clockpicker>`
    const trigger = () => document.querySelector<HTMLElement>('.dropdown-trigger')!

    it.each([
        ['{Enter}', '<button>Pick</button>'],
        [' ', '<button>Pick</button>'],
        ['{Enter}', '<span>Pick</span>'],
        [' ', '<span>Pick</span>'],
    ])('leads into the clock with "%s" on %s', async (key, content) => {
        const state = mount(clock(content), data())
        const target = trigger().querySelector('button') ?? trigger()
        target.focus()
        await press(key)
        await expect.element(slider('Hours')).toHaveFocus()
        await press('{ArrowUp}{Enter}')
        await expect.element(slider('Min')).toHaveFocus()
        await press('{Enter}')
        await expect.poll(isOpen).toBe(false)
        expect(time(state.date)).toBe('11:30')
        expect(document.activeElement).toBe(target)
    })

    it('keeps the focus with the mouse, and when the keyboard closes it', async () => {
        mount(clock('<button>Pick</button>'), data())
        const button = trigger().querySelector('button')!
        await userEvent.click(button)
        await expect.poll(isOpen).toBe(true)
        await new Promise((resolve) => setTimeout(resolve, 100))
        expect(document.querySelector('[role="slider"]')).not.toBe(document.activeElement)
        button.focus()
        await press('{Enter}')
        await expect.poll(isOpen).toBe(false)
        expect(document.activeElement).toBe(button)
    })
})
