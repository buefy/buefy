import { page, userEvent } from 'vitest/browser'
import { expect, it } from 'vitest'

import { mount } from './mount'
import './no-animations.css'

const press = (keys: string) => userEvent.keyboard(keys)

const playing = `
    <button>Before</button>
    <b-carousel v-model="slide" :interval="150" :pause-hover="pauseHover"
        aria-previous-label="Previous" aria-next-label="Next">
        <b-carousel-item v-for="i in 50" :key="i">Slide {{ i }}</b-carousel-item>
    </b-carousel>
    <button style="margin-top: 200px">After</button>`
/** Whether it changes the slide by itself. */
const plays = async (state: { slide: number }) => {
    const { slide } = state
    await new Promise((resolve) => setTimeout(resolve, 500))
    return state.slide !== slide
}

it('pauses autoplay while the keyboard is in the carousel', async () => {
    const state = mount(playing, { slide: 0, pauseHover: true })
    await userEvent.click(page.getByText('Before'))
    expect(await plays(state)).toBe(true)
    await press('{Tab}')
    await expect.element(page.getByRole('button', { name: 'Previous' })).toHaveFocus()
    expect(await plays(state)).toBe(false)
    // moving inside and using the arrow
    await press('{Tab}{Enter}')
    expect(await plays(state)).toBe(false)
    await press('{Shift>}{Tab}{Tab}{/Shift}')
    await expect.element(page.getByText('Before')).toHaveFocus()
    expect(await plays(state)).toBe(true)
})

it('plays on after a click on an arrow', async () => {
    const state = mount(playing, { slide: 0, pauseHover: true })
    await userEvent.click(page.getByRole('button', { name: 'Next' }))
    await userEvent.hover(page.getByText('After'))
    expect(await plays(state)).toBe(true)
})

it('plays on with the focus if pause-hover is off', async () => {
    const state = mount(playing, { slide: 0, pauseHover: false })
    await userEvent.click(page.getByText('Before'))
    await press('{Tab}')
    expect(await plays(state)).toBe(true)
})
