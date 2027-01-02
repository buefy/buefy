import { commands, page, userEvent } from 'vitest/browser'
import { afterEach, beforeEach, describe, expect, it, onTestFinished } from 'vitest'
import type { ComponentCustomProperties } from 'vue'

import { mount } from './mount'
import { anyPart, part } from '../test-adapters/parts'

/*
 * For users who ask their system for less motion, everything still opens, closes and emits its
 * events, but without moving.
 */

const find = (selector: string) => document.querySelector<HTMLElement>(selector)
const isVisible = (selector: string) => find(selector)?.checkVisibility() ?? false
const opened = (selector: string) => expect.poll(() => isVisible(selector)).toBe(true)
const closed = (selector: string) => expect.poll(() => isVisible(selector)).toBe(false)
/** No component is halfway through a transition. */
const settled = () =>
    expect.poll(() => find('[class*="-enter-active"], [class*="-leave-active"]')).toBeNull()
const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time))

// the ones of Bulma that only change a color
const colors = ['background-color', 'border-', 'box-shadow', 'color', 'outline-']

/** Records what moves for longer than a frame, until the end of the test. */
const recordMotion = () => {
    const motion = new Set<string>()
    const record = (event: TransitionEvent | AnimationEvent) => {
        const name = 'propertyName' in event ? event.propertyName : event.animationName
        if (colors.some((color) => name.startsWith(color))) return
        for (const animation of (event.target as Element).getAnimations()) {
            const { duration } = animation.effect!.getComputedTiming()
            if (Number(duration) > 1) motion.add(`${name} ${duration}ms`)
        }
    }
    const events = ['transitionrun', 'animationstart'] as const
    events.forEach((name) => document.addEventListener(name, record, true))
    onTestFinished(() => events.forEach((name) => document.removeEventListener(name, record, true)))
    return motion
}

const modal = `<b-modal v-model="open" @after-enter="events.push('after-enter')"
    @after-leave="events.push('after-leave')"><div class="box">Content</div></b-modal>`
const data = <T extends object>(rest = {} as T) => ({
    open: false as unknown,
    events: [] as unknown[],
    ...rest,
})

it('moves without the setting', async () => {
    const motion = recordMotion()
    const state = mount(modal, data())
    state.open = true
    await expect.poll(() => state.events).toEqual(['after-enter'])
    expect([...motion]).toContain('opacity 150ms')
})

describe('with reduced motion', () => {
    beforeEach(() => commands.emulateReducedMotion('reduce'))
    afterEach(() => commands.emulateReducedMotion(null))

    it('opens and closes a modal', async () => {
        const motion = recordMotion()
        const state = mount(modal, data())
        state.open = true
        await expect.poll(() => state.events).toEqual(['after-enter'])
        expect(isVisible(part('modal'))).toBe(true)
        await userEvent.keyboard('{Escape}')
        await expect.poll(() => state.events).toEqual(['after-enter', 'after-leave'])
        await closed(part('modal'))
        expect([...motion]).toEqual([])
    })

    it('shows where the next character of a code goes', async () => {
        mount(`<b-otpinput aria-label="Code" />`)
        const caret = () => getComputedStyle(find('.b-otpinput-cell')!, '::after')
        find('.b-otpinput input')!.focus()
        await expect.poll(() => caret().borderInlineStartStyle).toBe('solid')
        // a caret that stays, instead of one that blinks
        const running = () =>
            document.getAnimations().filter(({ playState }) => playState === 'running')
        await expect.poll(running).toEqual([])
        expect(caret().opacity).toBe('1')
    })

    it('opens and closes a dialog from code', async () => {
        const motion = recordMotion()
        const { events } = mount(
            `<button @click="$buefy.dialog.confirm({ message: 'Sure?', onConfirm: () => events.push('confirm') })">Ask</button>`,
            data(),
        )
        await userEvent.click(page.getByRole('button', { name: 'Ask' }))
        await opened(part('dialog'))
        await userEvent.click(page.getByRole('button', { name: 'OK' }))
        await expect.poll(() => find(part('dialog'))).toBeNull()
        expect(events).toEqual(['confirm'])
        expect([...motion]).toEqual([])
    })

    it.each(['', 'append-to-body'])('shows a tooltip in a modal %s', async (append) => {
        const state = mount(
            `<b-modal v-model="open" destroy-on-hide><div class="box" style="padding: 100px">
                <b-tooltip label="Help" :triggers="['click']" :auto-close="['escape']" ${append}
                    @open="events.push('open')" @close="events.push('close')">
                    <button class="help-button">?</button>
                </b-tooltip>
            </div></b-modal>`,
            data(),
        )
        /** Opens and closes both, and returns where the tooltip was, seen from its trigger. */
        const getPlace = async () => {
            state.open = true
            await opened(part('modal'))
            await settled()
            await userEvent.click(find('.help-button')!)
            await opened(part('tooltip.content'))
            await settled()
            const content = find(part('tooltip.content'))!.getBoundingClientRect()
            const trigger = find('.help-button')!.getBoundingClientRect()
            await userEvent.keyboard('{Escape}')
            await closed(part('tooltip.content'))
            await settled()
            state.open = false
            await closed(part('modal'))
            await settled()
            return [content.left - trigger.left, content.top - trigger.top].map(Math.round)
        }
        await commands.emulateReducedMotion(null)
        const place = await getPlace()
        await commands.emulateReducedMotion('reduce')
        const motion = recordMotion()
        expect(await getPlace()).toEqual(place)
        expect(state.events).toEqual(['open', 'close', 'open', 'close'])
        expect([...motion]).toEqual([])
    })

    it('opens and closes a sidebar', async () => {
        const motion = recordMotion()
        const state = mount(
            `<b-sidebar v-model="open" overlay @close="events.push('close')">Content</b-sidebar>`,
            data(),
        )
        state.open = true
        await opened(part('sidebar.content'))
        await settled()
        await userEvent.keyboard('{Escape}')
        await closed(part('sidebar.content'))
        await settled()
        expect(state.open).toBe(false)
        expect(state.events).toEqual(['close'])
        expect([...motion]).toEqual([])
    })

    it('opens and closes a dropdown', async () => {
        const motion = recordMotion()
        const { events } = mount(
            `<b-dropdown @active-change="events.push($event)">
                <template #trigger><button>More</button></template>
                <b-dropdown-item>Item</b-dropdown-item>
            </b-dropdown>`,
            data(),
        )
        await userEvent.click(page.getByRole('button', { name: 'More' }))
        await opened(anyPart('dropdown.menu', 'autocomplete.menu'))
        await settled()
        await userEvent.click(find(anyPart('dropdown.item', 'autocomplete.option'))!)
        await closed(anyPart('dropdown.menu', 'autocomplete.menu'))
        await settled()
        expect(events).toEqual([true, false])
        expect([...motion]).toEqual([])
    })

    it('changes the slides of a carousel, also by itself', async () => {
        const motion = recordMotion()
        const state = mount(
            `<b-carousel v-model="slide" :interval="100" :autoplay="autoplay" @change="events.push($event)">
                <b-carousel-item v-for="i in 3" :key="i"><p class="slide">Slide {{ i }}</p></b-carousel-item>
            </b-carousel>`,
            data({ slide: 0, autoplay: false }),
        )
        const visible = () =>
            [...document.querySelectorAll('.slide')]
                .filter((slide) => slide.checkVisibility())
                .map((slide) => slide.textContent)
        await userEvent.click(find(part('carousel.arrow', 'direction:next'))!)
        await expect.poll(visible).toEqual(['Slide 2'])
        await settled()
        expect(state.events).toEqual([1])
        await userEvent.unhover(find(part('carousel'))!)
        state.autoplay = true
        await expect.poll(() => state.events.length).toBeGreaterThan(2)
        state.autoplay = false
        await expect.poll(visible).toEqual([`Slide ${state.slide + 1}`])
        await settled()
        expect([...motion]).toEqual([])
    })

    it('keeps a list of a carousel in place when a modal around it opens', async () => {
        const state = mount(
            `<b-modal v-model="open" :width="600"><div class="box"><b-carousel-list
                :data="[1, 2, 3, 4]" :items-to-show="2" :model-value="1">
                <template #item="{ list }"><p>{{ list }}</p></template>
            </b-carousel-list></div></b-modal>`,
            data(),
        )
        state.open = true
        await opened(part('carousel-list'))
        await settled()
        const left = (selector: string) => find(selector)!.getBoundingClientRect().left
        await expect
            .poll(
                () =>
                    left(`${part('carousel-list.slide')}:nth-child(2)`) -
                    left(part('carousel-list')),
            )
            .toBeCloseTo(0, 0)
    })

    it.each(['toast', 'snackbar', 'notification'] as const)(
        'shows and closes a %s',
        async (kind) => {
            const motion = recordMotion()
            type Buefy = ComponentCustomProperties['$buefy']
            const { events } = mount(
                `<button @click="open($buefy)">Open</button>`,
                data({
                    open: (buefy: Buefy) => {
                        const { close } = buefy[kind].open({
                            message: 'Saved',
                            duration: 300,
                            onClose: () => events.push('close'),
                        }) as unknown as { close: () => void }
                        onTestFinished(() => close())
                    },
                }),
            )
            // Starts to look before the click: on a busy computer, the notice can be gone again by
            // the time the browser reports the click as done.
            await Promise.all([
                opened(`.notices ${part(kind)}`),
                userEvent.click(page.getByRole('button', { name: 'Open' })),
            ])
            await expect.poll(() => find(`.notices ${part(kind)}`)).toBeNull()
            expect(events).toEqual(['close'])
            expect([...motion]).toEqual([])
        },
    )

    it('opens and closes a submenu and the details of a row', async () => {
        const motion = recordMotion()
        mount(
            `<b-menu><b-menu-list><b-menu-item label="Open"><b-menu-item label="Inside" />
            </b-menu-item></b-menu-list></b-menu>
            <b-table :data="[{ id: 1 }]" :columns="[{ field: 'id', label: 'ID' }]" detailed
                detail-key="id" detail-transition="fade">
                <template #detail><p class="details">Details</p></template>
            </b-table>`,
        )
        const inside = page.getByText('Inside')
        for (const visible of [true, false]) {
            await userEvent.click(page.getByText('Open'))
            await expect.poll(() => inside.element().checkVisibility()).toBe(visible)
            await userEvent.click(find(`${part('table.toggle-cell')} a`)!)
            await expect.poll(() => isVisible('.details')).toBe(visible)
            await settled()
        }
        expect([...motion]).toEqual([])
    })

    const duration = (selector: string) =>
        parseFloat(getComputedStyle(find(selector)!).transitionDuration)

    it('does not animate the stars of a rate', () => {
        mount(`<b-rate />`)
        expect(duration(part('rate.item'))).toBeCloseTo(0.00001, 6)
    })

    it('does not animate what has a duration of its own', () => {
        mount(`<b-clockpicker inline />`)
        expect(duration('.b-clockpicker-body')).toBeCloseTo(0.00001, 6)
        expect(duration('.b-clockpicker-face-hand')).toBeCloseTo(0.00001, 6)
    })

    it('does not keep a skeleton moving', async () => {
        mount(`<b-skeleton />`)
        const item = find(part('skeleton.item'))!
        expect(parseFloat(getComputedStyle(item).animationDuration)).toBeCloseTo(0.00001, 6)
        await expect.poll(() => item.getAnimations()).toEqual([])
    })

    it.each(['', 'data-theme="light"', 'class="theme-light"'])(
        'does not move or fade the parts of Bulma in a page %s',
        (theme) => {
            mount(`<div class="app"><div ${theme}><b-button>Save</b-button><a href="#">Link</a><b-navbar>
                <template #start><b-navbar-dropdown label="More" boxed>
                    <b-navbar-item>Item</b-navbar-item>
                </b-navbar-dropdown></template></b-navbar></div></div>`)
            const durations = [
                part('button'),
                'a',
                `${part('navbar.burger')} span`,
                part('navbar.dropdown-menu'),
            ].map((selector) => getComputedStyle(find(`.app ${selector}`)!).transitionDuration)
            expect(durations.map(parseFloat).filter((duration) => duration > 0.0001)).toEqual([])
        },
    )

    it('keeps what shows that something is still working', async () => {
        mount(`<b-loading :model-value="true" :is-full-page="false" /><b-button loading>Save</b-button>
            <b-progress />`)
        await wait(100)
        const running = document
            .getAnimations()
            .filter(({ playState }) => playState === 'running')
            .map((animation) => (animation as CSSAnimation).animationName)
        expect(running.filter((name) => name === 'spinAround')).toHaveLength(2)
        expect(running).toContain('moveIndeterminate')
    })
})
