import axe from 'axe-core'
import { page, userEvent } from 'vitest/browser'
import { describe, expect, it, onTestFinished, vi } from 'vitest'

import { part } from '../test-adapters/parts'
import { getContrast } from './get-contrast'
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

it('stays paused after a click on an arrow until the mouse leaves', async () => {
    const state = mount(playing, { slide: 0, pauseHover: true })
    const next = page.getByRole('button', { name: 'Next' })
    await userEvent.click(next)
    expect(state.slide).toBeGreaterThan(0)
    expect(await plays(state)).toBe(false)
    await expect.element(page.getByText('Pause')).toBeVisible()
    ;(document.activeElement as HTMLElement).blur()
    expect(await plays(state)).toBe(false)
    await userEvent.hover(page.getByText('After'))
    expect(await plays(state)).toBe(true)
})

it('plays on with the focus if pause-hover is off', async () => {
    const state = mount(playing, { slide: 0, pauseHover: false })
    await userEvent.click(page.getByText('Before'))
    await press('{Tab}')
    expect(await plays(state)).toBe(true)
})

it('chooses a slide of a list, and keeps the focused slide in view', async () => {
    const state = mount(
        `<main style="width: 600px"><b-carousel-list v-model="active" :data="items" as-indicator
            :items-to-show="3" :arrow="false" @switch="active = $event" /></main>`,
        {
            active: 0,
            items: Array.from({ length: 8 }, (_, i) => ({ image: '/a.png', alt: `Photo ${i}` })),
        },
    )
    const list = document.querySelector(part('carousel-list'))!
    const expectInView = async () => {
        const box = list.getBoundingClientRect()
        const slide = () => document.activeElement!.getBoundingClientRect()
        // undone by the scroll event, which browsers fire before the next frame
        await expect.poll(() => list.scrollLeft).toBe(0)
        await expect.poll(() => slide().left).toBeGreaterThanOrEqual(box.left - 1)
        await expect.poll(() => slide().right).toBeLessThanOrEqual(box.right + 1)
    }
    for (let i = 0; i < 8; i++) {
        await press('{Tab}')
        await expect.element(page.getByRole('button', { name: `Photo ${i}` })).toHaveFocus()
        await expectInView()
    }
    await press('{Shift>}{Tab}{Tab}{Tab}{Tab}{/Shift}')
    await expectInView()
    expect(state.active).toBe(0)
    await press('{Enter}')
    expect(state.active).toBe(3)
    await expectInView()
    await expect
        .element(page.getByRole('button', { name: 'Photo 3' }))
        .toHaveAttribute('aria-current', 'true')

    const { violations } = await axe.run(document.body, {
        runOnly: { type: 'tag', values: ['cat.aria', 'cat.name-role-value', 'cat.keyboard'] },
    })
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([])
})

it('shows the focus on a slide of a list', async () => {
    mount(`<b-carousel-list :data="[{ image: '/a.png', alt: 'Photo' }]" as-indicator />`)
    await press('{Tab}')
    await expect.element(page.getByRole('button', { name: 'Photo' })).toHaveFocus()
    const { outlineStyle, outlineColor } = getComputedStyle(document.activeElement!)
    expect(outlineStyle).toBe('solid')
    expect(getContrast(outlineColor)).toBeGreaterThan(3)
})

it.each([
    // the slot of the active slide, counted from the left
    [1, '', 0],
    [2, '', 0],
    [2.5, '', 0],
    [6, ':breakpoints="{ 0: { itemsToShow: 2 } }"', 1],
    // these were never cut, and stay where they are
    [3, '', 0],
    [4, '', 0.5],
    [5, '', 1],
    [6, '', 1.5],
])('shows the whole active slide of %d, %s', async (itemsToShow, attributes, slot) => {
    const state = mount(
        `<main style="width: 600px"><b-carousel-list v-model="active" :data="items" as-indicator
            :items-to-show="${itemsToShow}" ${attributes} :arrow="false" /></main>`,
        { active: 0, items: Array.from({ length: 12 }, () => ({ image: '/a.png' })) },
    )
    const getSlot = () => {
        const list = document.querySelector(part('carousel-list'))!.getBoundingClientRect()
        const slide = document
            .querySelector(part('carousel-list.slide', 'selected'))!
            .getBoundingClientRect()
        return (slide.left - list.left) / slide.width
    }
    state.active = 5
    await expect.poll(getSlot).toBeCloseTo(slot, 1)
})

describe('a list that repeats, as an indicator', () => {
    const slides = () => [...document.querySelectorAll<HTMLElement>(part('carousel-list.slide'))]
    /** The slot of the active slide, counted from the left. */
    const getSlot = () => {
        const list = document.querySelector(part('carousel-list'))!.getBoundingClientRect()
        const slide = slides().find((slide) =>
            slide.matches(part('carousel-list.slide', 'selected')),
        )!
        const { left, width } = slide.getBoundingClientRect()
        return (left - list.left) / width
    }
    const mountList = (itemsToShow: number, length: number) =>
        mount(
            `<main style="width: 600px"><b-carousel-list v-model="active" :data="items" repeat
                as-indicator :items-to-show="${itemsToShow}" :arrow="false"
                @switch="active = $event" /></main>`,
            { active: 3, items: Array.from({ length }, () => ({ image: '/a.png' })) },
        )

    it.each([
        // the slots of the slides 0, 1, 10 and 11
        [2, [0, 0, 0, 1]],
        [3, [0, 0, 1, 2]],
        [4, [0, 0.5, 2, 3]],
        [6, [0, 1, 4, 5]],
    ])('shows the active slide at both ends, %d in view', async (itemsToShow, slots) => {
        const state = mountList(itemsToShow, 12)
        for (const [i, index] of [0, 1, 10, 11].entries()) {
            state.active = index
            await expect.poll(getSlot).toBeCloseTo(slots[i], 1)
        }
    })

    it('shows the slide that is clicked at both ends', async () => {
        const state = mountList(4, 12)
        state.active = 9
        await expect.poll(getSlot).toBeCloseTo(1, 1)
        await userEvent.click(slides()[11])
        expect(state.active).toBe(11)
        await expect.poll(getSlot).toBeCloseTo(3, 1)
        state.active = 2
        await expect.poll(getSlot).toBeCloseTo(0.5, 1)
        state.active = 1
        await expect.poll(getSlot).toBeCloseTo(0.5, 1)
        await userEvent.click(slides()[0], { position: { x: 120, y: 5 } })
        expect(state.active).toBe(0)
        await expect.poll(getSlot).toBeCloseTo(0, 1)
    })

    it('stays where it is in a short list that showed it anyway', async () => {
        const state = mountList(5, 7)
        state.active = 4
        await expect.poll(getSlot).toBeCloseTo(4, 1)
    })
})

describe('a list in a carousel, which clicks once more after each press', () => {
    const image = `data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>`
    const settle = () => new Promise((resolve) => setTimeout(resolve, 100))
    const slides = () => [...document.querySelectorAll<HTMLElement>(part('carousel-list.slide'))]
    const mountNested = async (onSwitch = () => {}) => {
        const chosen: number[] = []
        mount(
            `<b-carousel :autoplay="false" :arrow="false">
                <b-carousel-item><b-carousel-list :data="items" as-indicator :arrow="false"
                    @switch="choose" /></b-carousel-item>
            </b-carousel>`,
            {
                items: [{ image }, { image }, { image }, { image }],
                choose(index: number) {
                    chosen.push(index)
                    onSwitch()
                },
            },
        )
        await settle()
        return chosen
    }
    /** Presses the image of the second slide, and moves before the release. */
    const pressImage = (distance = 0) => {
        const target = slides()[1].querySelector('img')!
        const { x, y } = target.getBoundingClientRect()
        const send = (type: string, to: EventTarget, moved: number) =>
            to.dispatchEvent(
                new MouseEvent(type, {
                    bubbles: true,
                    cancelable: true,
                    clientX: x + 50 + moved,
                    clientY: y + 5,
                    detail: 1,
                }),
            )
        send('mousedown', target, 0)
        if (distance) send('mousemove', window, distance)
        return () => send('mouseup', target, distance)
    }

    it('chooses once with the mouse, and with the click of assistive technology', async () => {
        const chosen = await mountNested()
        await userEvent.click(slides()[1])
        expect(chosen).toEqual([1])
        await settle()
        slides()[2].click()
        expect(chosen).toEqual([1, 2])
    })

    it('chooses once when the app needs long for it', async () => {
        const chosen = await mountNested(() => {
            const end = performance.now() + 80
            while (performance.now() < end);
        })
        await userEvent.click(slides()[1])
        await settle()
        expect(chosen).toEqual([1])
    })

    it('chooses nothing with a right click', async () => {
        const chosen = await mountNested()
        await userEvent.click(slides()[1], { button: 'right' })
        await settle()
        expect(chosen).toEqual([])
    })

    it('chooses nothing with a short drag', async () => {
        const chosen = await mountNested()
        pressImage(20)()
        await settle()
        expect(chosen).toEqual([])
    })

    it('chooses nothing with a long press', async () => {
        const chosen = await mountNested()
        const now = Date.now()
        const release = pressImage()
        const spy = vi.spyOn(Date, 'now').mockReturnValue(now + 3000)
        onTestFinished(() => spy.mockRestore())
        release()
        await settle()
        expect(chosen).toEqual([])
    })
})
