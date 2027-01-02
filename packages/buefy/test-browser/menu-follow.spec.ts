import { page, userEvent } from 'vitest/browser'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { markRaw } from 'vue'

import { mount } from './mount'
import { anyPart, part } from '../test-adapters/parts'

/*
 * An open menu in the body stays at its trigger (#4708). The B numbers are those of the comparison
 * of Dropdown and Autocomplete in #4649.
 */

const ITEMS = Array.from({ length: 6 }, (_, index) => `Item ${index}`)

const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!
const menu = () =>
    [
        ...document.querySelectorAll<HTMLElement>(
            `body > div > div > ${anyPart('dropdown.menu', 'autocomplete.menu')}`,
        ),
    ].find((element) => element.getBoundingClientRect().height > 0)
const trigger = () =>
    $(`.trigger, ${part('taginput.container')}, ${part('dropdown.trigger')}, ${part('input')}`)

/** Waits until the menu has moved: some of that takes a few ticks, or an event of the window. */
const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve, 50))
    await new Promise(requestAnimationFrame)
}
/** Where the menu is, seen from its trigger: 0 for edges that touch. */
const place = () => {
    const list = menu()?.getBoundingClientRect()
    if (!list) return 'hidden'
    const { top, bottom, left, right } = trigger().getBoundingClientRect()
    const near = (a: number, b: number) => Math.abs(a - b) <= 2
    const vertical = near(list.top, bottom)
        ? 'below'
        : near(list.bottom, top)
          ? 'above'
          : `${list.top - bottom}px below`
    const horizontal =
        near(list.left, left) || near(list.right, right) ? '' : `, ${list.left - left}px right`
    return vertical + horizontal
}
const open = async () => {
    await userEvent.click($('.trigger input, input, .trigger'))
    await settle()
}
const resize = async (width: number, height: number) => {
    onTestFinished(() => page.viewport(1200, 800))
    await page.viewport(width, height)
    await settle()
}
const collectErrors = () => {
    const errors: string[] = []
    const onError = (event: ErrorEvent) => errors.push(event.message)
    window.addEventListener('error', onError)
    onTestFinished(() => window.removeEventListener('error', onError))
    return errors
}

const dropdown = (attributes = '') => `
    <b-dropdown append-to-body :mobile-modal="false" ${attributes}>
        <template #trigger><button class="trigger" style="width: 120px">Open</button></template>
        <b-dropdown-item v-for="item in items" :key="item">{{ item }}</b-dropdown-item>
    </b-dropdown>`
const autocomplete = (attributes = '') =>
    `<b-autocomplete :data="items" open-on-focus append-to-body ${attributes} />`
const taginput = (attributes = '') =>
    `<b-taginput v-model="tags" autocomplete :data="items" open-on-focus append-to-body ${attributes} />`
const datepicker = (attributes = '') =>
    `<b-datepicker append-to-body :mobile-modal="false" ${attributes} />`

const data = () => ({ items: [...ITEMS], tags: [] as string[] })

// with the side on which they open in a place with much room below
const menus: [name: string, template: string, side: string][] = [
    ['a dropdown', dropdown(), 'below'],
    ['a dropdown at the top right', dropdown('position="is-top-right"'), 'above'],
    ['a dropdown at the bottom left', dropdown('position="is-bottom-left"'), 'below'],
    ['an automatic dropdown', dropdown('position="is-auto-right"'), 'below'],
    ['a datepicker', datepicker(), 'below'],
    ['an autocomplete', autocomplete(), 'below'],
    ['an autocomplete at the top', autocomplete('dropdown-position="top"'), 'above'],
    ['an autocomplete at the bottom', autocomplete('dropdown-position="bottom"'), 'below'],
    ['a taginput', taginput(), 'below'],
]

describe.each(menus)('%s', (_name, template, side) => {
    it('follows a container that scrolls (B5)', async () => {
        mount(
            `<div style="height: 200px"></div>
            <div class="scroller" style="height: 300px; width: 500px; overflow: auto">
                <div style="padding: 150px 100px; width: 900px; height: 1500px">${template}</div>
            </div>`,
            data(),
        )
        await open()
        // a click can scroll to the input
        $('.scroller').scrollTo(0, 0)
        await settle()
        expect(place()).toBe(side)
        const before = trigger().getBoundingClientRect()
        $('.scroller').scrollTo(60, 80)
        await settle()
        expect(trigger().getBoundingClientRect().top).toBe(before.top - 80)
        expect(trigger().getBoundingClientRect().left).toBe(before.left - 60)
        expect(place()).toBe(side)

        // also out of the container, on the same side
        $('.scroller').scrollTo(0, 400)
        await settle()
        expect(place()).toBe(side)
        $('.scroller').scrollTo(0, 0)
        await settle()
        expect(place()).toBe(side)
    })

    it('stays at a trigger in a fixed bar (B5)', async () => {
        mount(
            `<div style="position: fixed; top: 300px; left: 50px; width: 300px">${template}</div>
            <div style="height: 3000px"></div>`,
            data(),
        )
        await open()
        window.scrollTo(0, 500)
        await settle()
        expect(place()).toBe(side)
    })

    it('follows when the window is resized (B5)', async () => {
        mount(
            `<div style="width: 300px; margin: 350px auto 0; position: relative">${template}</div>`,
            data(),
        )
        await open()
        const { left } = trigger().getBoundingClientRect()
        await resize(1100, 800)
        expect(trigger().getBoundingClientRect().left).toBe(left - 50)
        expect(place()).toBe(side)
    })
})

it.each([
    ['a dropdown', dropdown()],
    ['a datepicker', datepicker()],
    ['an autocomplete', autocomplete()],
])('follows the body of a modal that scrolls: %s (B5)', async (_name, template) => {
    mount(
        `<b-modal :model-value="true" has-modal-card :can-cancel="false">
            <div class="modal-card">
                <section class="modal-card-body" style="height: 400px">
                    <div style="padding: 150px 0; height: 1500px">${template}</div>
                </section>
            </div>
        </b-modal>`,
        data(),
    )
    // the modal opens with an animation
    await new Promise((resolve) => setTimeout(resolve, 400))
    await open()
    expect(place()).toBe('below')
    $('.modal-card-body').scrollTop = 90
    await settle()
    expect(place()).toBe('below')
})

it('follows a container in a custom element (B5)', async () => {
    mount(`<div class="light">${dropdown()}</div>`, data())
    // a scroll event doesn't leave its shadow root
    const host = document.createElement('div')
    onTestFinished(() => host.remove())
    const shadow = host.attachShadow({ mode: 'open' })
    shadow.innerHTML = `<div style="height: 300px; overflow: auto">
        <div style="padding: 150px 0; height: 1500px"><slot></slot></div></div>`
    const light = $('.light')
    const parent = light.parentElement!
    parent.append(host)
    host.append(light)
    onTestFinished(() => parent.append(light))
    await open()
    shadow.querySelector('div')!.scrollTop = 80
    await settle()
    expect(place()).toBe('below')
})

it('follows a menu around it that follows its own trigger', async () => {
    mount(
        `<div class="scroller" style="height: 300px; overflow: auto">
            <div style="padding: 150px 0; height: 1500px">
                <b-dropdown append-to-body :mobile-modal="false" :close-on-click="false">
                    <template #trigger><button class="outer">Open</button></template>
                    <b-dropdown-item custom>${autocomplete()}</b-dropdown-item>
                </b-dropdown>
            </div>
        </div>`,
        data(),
    )
    await userEvent.click($('.outer'))
    await settle()
    await userEvent.click($('input'))
    await settle()
    const list = [
        ...document.querySelectorAll(
            `${part('autocomplete')} ${anyPart('dropdown.menu', 'autocomplete.menu')}`,
        ),
    ].pop()!
    const gap = () =>
        list.getBoundingClientRect().top - $(part('input')).getBoundingClientRect().bottom
    expect(Math.abs(gap())).toBeLessThan(2)
    $('.scroller').scrollTop = 80
    await settle()
    expect($(part('input')).getBoundingClientRect().top).toBeLessThan(300)
    expect(Math.abs(gap())).toBeLessThan(2)
})

describe('sizes (B6)', () => {
    it('stays below a taginput whose tags wrap', async () => {
        const errors = collectErrors()
        const state = mount(`<div style="width: 300px">${taginput()}</div>`, data())
        await open()
        const { height } = trigger().getBoundingClientRect()
        state.tags = ITEMS.map((item) => `${item} with a long name`)
        await settle()
        expect(trigger().getBoundingClientRect().height).toBeGreaterThan(height * 2)
        expect(place()).toBe('below')
        state.tags = []
        await settle()
        expect(place()).toBe('below')
        expect(errors).toEqual([])
    })

    it.each([
        ['a dropdown', dropdown('position="is-top-right"')],
        ['an autocomplete', autocomplete('dropdown-position="top"')],
    ])('stays at the trigger when a menu above it gets shorter: %s', async (_name, template) => {
        const state = mount(`<div style="padding-top: 500px">${template}</div>`, data())
        await open()
        state.items.splice(2)
        await settle()
        expect(place()).toBe('above')
    })

    it('causes no ResizeObserver error with an expanded dropdown', async () => {
        const errors = collectErrors()
        const state = mount(
            `<div :style="{ width, paddingTop: '300px' }">
                <b-dropdown append-to-body expanded :mobile-modal="false">
                    <template #trigger><button class="button is-fullwidth">Open</button></template>
                    <b-dropdown-item>{{ 'some words '.repeat(20) }}</b-dropdown-item>
                </b-dropdown>
            </div>`,
            { width: '500px' },
        )
        await userEvent.click($('.button'))
        await settle()
        const width = menu()!.offsetWidth
        state.width = '300px'
        await settle()
        expect(place()).toBe('below')
        expect(menu()!.offsetWidth).toBe(width)
        // the next event brings the right width
        window.dispatchEvent(new Event('resize'))
        await settle()
        expect(menu()!.offsetWidth).toBe(300)
        expect(errors).toEqual([])
    })

    it('stays where it is while the trigger is hidden', async () => {
        const state = mount(
            `<div v-show="shown" style="padding: 200px 100px">${dropdown()}</div>`,
            { ...data(), shown: true },
        )
        await open()
        const { top } = menu()!.getBoundingClientRect()
        state.shown = false
        await settle()
        expect(menu()!.getBoundingClientRect().top).toBe(top)
        window.dispatchEvent(new Event('resize'))
        await settle()
        expect(menu()!.getBoundingClientRect().top).toBe(top)
        state.shown = true
        await settle()
        expect(place()).toBe('below')
    })
})

describe('listeners', () => {
    /** Counts what listens for the place of menus, on the window or with an observer. */
    const track = () => {
        const active = new Set<unknown>()
        const { addEventListener, removeEventListener } = window
        const isTracked = (type: string) => type === 'scroll' || type === 'resize'
        vi.spyOn(window, 'addEventListener').mockImplementation((...args: unknown[]) => {
            if (isTracked(args[0] as string)) active.add(args[1])
            addEventListener.apply(window, args as Parameters<typeof addEventListener>)
        })
        vi.spyOn(window, 'removeEventListener').mockImplementation((...args: unknown[]) => {
            if (isTracked(args[0] as string)) active.delete(args[1])
            removeEventListener.apply(window, args as Parameters<typeof removeEventListener>)
        })
        const { observe, disconnect } = ResizeObserver.prototype
        vi.spyOn(ResizeObserver.prototype, 'observe').mockImplementation(function (
            this: ResizeObserver,
            ...args
        ) {
            active.add(this)
            observe.apply(this, args)
        })
        vi.spyOn(ResizeObserver.prototype, 'disconnect').mockImplementation(function (
            this: ResizeObserver,
        ) {
            active.delete(this)
            disconnect.apply(this)
        })
        onTestFinished(() => {
            vi.restoreAllMocks()
        })
        return () => active.size
    }

    it.each(menus)('has none while closed: %s', async (_name, template) => {
        const count = track()
        const state = mount(
            `<div style="padding-top: 350px"><div v-if="shown">${template}</div></div>
            <div v-for="n in 20" :key="n">${template}</div>
            <p>Outside</p>`,
            { ...data(), shown: true },
        )
        await settle()
        expect(count()).toBe(0)
        await open()
        expect(count()).toBe(3)
        await userEvent.keyboard('{Escape}')
        await expect.poll(count).toBe(0)

        await userEvent.click($('p'))
        await open()
        expect(count()).toBe(3)
        state.shown = false
        await settle()
        expect(count()).toBe(0)
    })

    it.each([
        ...menus,
        ['a dropdown that opens with the pointer', dropdown(`:triggers="['hover']"`), 'below'],
    ])('has none while <keep-alive> hides it: %s', async (_name, template) => {
        const count = track()
        const state = mount(
            `<keep-alive><component :is="shown ? page : 'p'" /></keep-alive><footer>Outside</footer>`,
            {
                shown: true,
                page: markRaw({
                    data,
                    template: `<div style="padding-top: 350px">${template}</div>`,
                }),
            },
        )
        await open()
        expect(count()).toBe(3)
        state.shown = false
        await settle()
        expect(count()).toBe(0)
        await expect.poll(place).toBe('hidden')
        // or the trigger appears under the pointer
        await userEvent.hover($('footer'))
        state.shown = true
        await settle()
        expect(count()).toBe(0)
    })
})
