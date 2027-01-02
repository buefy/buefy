import { page, userEvent } from 'vitest/browser'
import { expect, it, onTestFinished, vi } from 'vitest'

import { mount } from './mount'
import { part, stateClass } from '../test-adapters/parts'

it('filters an autocomplete, and selects with the keyboard', async () => {
    const state = mount(
        `<b-autocomplete v-model="state.value" aria-label="City" open-on-focus
            :data="['Oslo', 'Osaka', 'Rome'].filter((c) => c.startsWith(state.value))" />`,
        { value: '' },
    )
    await page.getByLabelText('City').click()
    await expect.element(page.getByText('Rome')).toBeVisible()
    await userEvent.keyboard('Os')
    await expect.element(page.getByText('Rome')).not.toBeInTheDocument()
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}')
    await expect.poll(() => state.value).toBe('Osaka')
    await expect.element(page.getByText('Oslo')).not.toBeInTheDocument()
})

it('types and pastes an OTP while showing focus at the end of the code', async () => {
    const state = mount(
        '<b-otpinput aria-label="Verification code" v-model="state.code" :length="6" />',
        { code: '' },
    )
    const input = page.getByRole('textbox', { name: 'Verification code' })

    await input.click()
    await userEvent.keyboard('12345a6')
    await expect.poll(() => state.code).toBe('123456')
    const cells = document.querySelectorAll(part('otpinput.cell'))
    expect(cells[5].classList).toContain(stateClass('otpinput.cell', 'focused'))

    const clipboardSource = document.createElement('input')
    clipboardSource.value = '123-456'
    document.body.append(clipboardSource)
    clipboardSource.select()
    await userEvent.copy()
    clipboardSource.remove()
    await userEvent.keyboard('{Control>}a{/Control}')
    await userEvent.paste()
    await expect.poll(() => state.code).toBe('123456')
})

it('keeps large OTP cells readable and ordered in a narrow RTL layout', () => {
    mount(
        '<div dir="rtl" style="width: 220px"><b-otpinput mode="alphanumeric" size="is-large" model-value="123456" /></div>',
    )
    const root = document.querySelector<HTMLElement>('.b-otpinput')!
    const parent = root.parentElement!
    const cells = Array.from(root.querySelectorAll<HTMLElement>('.b-otpinput-cell'))

    expect(root.getBoundingClientRect().width).toBeLessThanOrEqual(
        parent.getBoundingClientRect().width,
    )
    expect(cells[0].textContent?.trim()).toBe('1')
    expect(cells[0].getBoundingClientRect().left).toBeLessThan(
        cells[cells.length - 1].getBoundingClientRect().left,
    )
})

it('preserves the cursor position when it filters a character', async () => {
    mount('<b-otpinput aria-label="Verification code" v-model="state.code" :length="6" />', {
        code: '12356',
    })
    const input = page
        .getByRole('textbox', { name: 'Verification code' })
        .element() as HTMLInputElement

    await input.focus()
    input.setSelectionRange(3, 3)
    await userEvent.keyboard('a4')

    await expect.poll(() => input.value).toBe('123456')
    expect(input.selectionStart).toBe(4)
})

it('keeps composing text and accepts input after composition is interrupted', async () => {
    const state = mount(
        '<b-otpinput aria-label="Verification code" v-model="state.code" :length="6" />',
        { code: '' },
    )
    const input = page
        .getByRole('textbox', { name: 'Verification code' })
        .element() as HTMLInputElement

    input.value = 'に'
    input.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }))
    await expect.poll(() => input.value).toBe('に')
    expect(state.code).toBe('')

    input.value = '12'
    input.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: false }))
    await expect.poll(() => state.code).toBe('12')
    await expect.poll(() => input.value).toBe('12')
})

it('chooses a date with the arrow keys', async () => {
    const state = mount(`<b-datepicker v-model="state.date" inline />`, {
        date: new Date(2026, 0, 15),
    })
    const selected = document.querySelector<HTMLElement>(part('datepicker.day', 'selected'))!
    selected.focus()
    // from Thursday the 15th to Friday the 23rd
    await userEvent.keyboard('{ArrowRight}{ArrowDown}{Enter}')
    await expect.poll(() => state.date.toDateString()).toBe('Fri Jan 23 2026')
})

it('moves a slider with the keyboard and the mouse', async () => {
    const state = mount(
        `<div style="width: 400px; padding: 50px"><b-slider v-model="state.value" /></div>`,
        { value: 20 },
    )
    const thumb = page.getByRole('slider')
    ;(thumb.element() as HTMLElement).focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect.poll(() => state.value).toBe(21)
    const track = document.querySelector<HTMLElement>('.b-slider-track')!
    await userEvent.click(track, { position: { x: track.clientWidth * 0.75, y: 2 } })
    await expect.poll(() => state.value).toBe(75)
})

it.each(['', 'is-small', 'is-medium', 'is-large'])(
    'keeps the text of a textarea next to its icons: %s',
    (size) => {
        mount(
            `<b-input type="textarea" size="${size}" icon="email" icon-right="close" model-value="Text" />`,
        )
        const textarea = document.querySelector('textarea')!
        const { left, right } = textarea.getBoundingClientRect()
        const { borderLeftWidth, paddingLeft, paddingRight } = getComputedStyle(textarea)
        const border = parseFloat(borderLeftWidth)
        const start = left + border + parseFloat(paddingLeft)
        const end = right - border - parseFloat(paddingRight)
        const icon = (side: 'left' | 'right') =>
            document.querySelector(`${part('input.icon', `side:${side}`)}`)!.getBoundingClientRect()
        expect(start).toBeGreaterThanOrEqual(icon('left').right)
        expect(end).toBeLessThanOrEqual(icon('right').left)
    },
)

it('toggles a checkbox and a switch with a click on the label', async () => {
    const state = mount(
        `<b-checkbox v-model="state.a">Agree</b-checkbox><b-switch v-model="state.b">Dark</b-switch>`,
        { a: false, b: false },
    )
    await page.getByText('Agree').click()
    await page.getByText('Dark').click()
    expect(state).toEqual({ a: true, b: true })
    await userEvent.keyboard(' ')
    expect(state.b).toBe(false)
})

it('focuses the control with a click on the label of its field', async () => {
    const state = mount(
        `<b-field label="Name"><b-input v-model="name" /></b-field>
        <b-field label="Day" horizontal>
            <b-datepicker open-on-focus :date-formatter="() => 'x'" />
        </b-field>`,
        { name: '' },
    )
    await page.getByText('Name').click()
    await userEvent.keyboard('Ada')
    expect(state.name).toBe('Ada')
    await expect.element(page.getByLabelText('Name')).toHaveValue('Ada')

    await page.getByText('Day').click()
    await expect.element(page.getByRole('dialog')).toBeVisible()
})

it('describes a control with the message of its field', async () => {
    const state = mount(
        `<b-field label="Name" :message="message" :type="type"><b-input /></b-field>
        <b-field label="Day" message="Closed on Sunday" horizontal><b-datepicker /></b-field>`,
        { message: '', type: '' },
    )
    const name = page.getByLabelText('Name')
    await expect.element(name).not.toHaveAccessibleDescription()
    await expect.element(page.getByLabelText('Day')).toHaveAccessibleDescription('Closed on Sunday')
    Object.assign(state, { message: 'Required', type: 'is-danger' })
    await expect.element(name).toHaveAccessibleDescription('Required')
    await expect.element(name).toBeInvalid()
})

it('keeps a timepicker with open-on-focus open after a click', async () => {
    mount(
        `<button>Other</button>
        <b-field label="Start"><b-timepicker open-on-focus /></b-field>`,
    )
    const menu = () =>
        document.querySelector(`${part('timepicker')} ${part('dropdown')}`)!.classList
    for (const target of [page.getByText('Start'), page.getByRole('textbox')]) {
        await target.click()
        // longer than the closing took
        await new Promise((resolve) => setTimeout(resolve, 400))
        expect(menu()).toContain(stateClass('dropdown', 'open'))
        await page.getByText('Other').click()
        await expect.poll(() => menu().contains(stateClass('dropdown', 'open'))).toBe(false)
    }
})

it('shows the native color picker on mobile', async () => {
    const userAgent = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Android')
    onTestFinished(() => userAgent.mockRestore())
    const state = mount(
        `<b-field label="Color" label-for="color">
            <b-colorpicker v-model="state.color" id="color" mobile-native />
        </b-field>`,
        { color: '#ff0000' as unknown },
    )
    const input = page.getByLabelText('Color')
    await expect.element(input).toBeVisible()
    await expect.element(input).toHaveValue('#ff0000')
    expect(input.element().getBoundingClientRect().height).toBeGreaterThan(20)
    await input.fill('#00ff00')
    await expect.poll(() => String(state.color)).toBe('#00ff00')
})

it('keeps the native color picker visible in a grouped field', () => {
    const userAgent = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Android')
    onTestFinished(() => userAgent.mockRestore())
    mount('<b-field grouped><b-colorpicker mobile-native aria-label="Color" /></b-field>')
    const { width } = page.getByLabelText('Color').element().getBoundingClientRect()
    expect(width).toBeGreaterThan(60)
})

it.each(['', 'is-large'])('leaves room for the color next to an icon: %s', (size) => {
    const userAgent = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Android')
    onTestFinished(() => userAgent.mockRestore())
    mount(`<b-field grouped>
        <b-colorpicker mobile-native icon="palette" size="${size}" aria-label="Color" />
    </b-field>`)
    const input = page.getByLabelText('Color').element()
    const { paddingLeft, paddingRight } = getComputedStyle(input)
    expect(input.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight)).toBeGreaterThan(
        40,
    )
})

it('shows only the spinner on a loading color picker', () => {
    mount('<b-colorpicker model-value="#223344" loading />')
    const button = document.querySelector(`${part('colorpicker')} ${part('button')}`)!
    expect(getComputedStyle(button).color).toBe('rgba(0, 0, 0, 0)')
    expect(getComputedStyle(button).textShadow).toBe('none')
    expect(getComputedStyle(button, '::after').borderBottomColor).toBe('rgb(255, 255, 255)')
})

it('opens the color picker with a click on its label', async () => {
    mount(`<b-field label="Color" label-for="color">
        <b-colorpicker id="color" open-on-focus />
    </b-field>`)
    await userEvent.click(page.getByText('Color', { exact: true }))
    await new Promise((resolve) => setTimeout(resolve, 300))
    await expect.element(page.getByRole('dialog')).toBeVisible()
})
