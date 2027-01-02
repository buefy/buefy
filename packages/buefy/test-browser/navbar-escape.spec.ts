import { page, userEvent } from 'vitest/browser'
import { beforeEach, describe, expect, it, onTestFinished } from 'vitest'

import { mount } from './mount'
import { part } from '../test-adapters/parts'

/* Escape folds the menu that the burger opens, and the focus must not go with it. */

const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!
const focused = () => document.activeElement
const settle = () => new Promise((resolve) => setTimeout(resolve, 100))
const isFolded = () => !$(part('navbar.menu')).checkVisibility()

const resize = async (width: number) => {
    onTestFinished(() => page.viewport(1200, 800))
    await page.viewport(width, 800)
}

const navbar = (attributes = '', slots = '') =>
    `<div><b-navbar ${attributes}>${slots}
        <template #start><b-navbar-item class="link" href="#">Link</b-navbar-item>
            <b-navbar-dropdown label="More"><b-navbar-item class="inner" href="#">Inner</b-navbar-item></b-navbar-dropdown>
        </template></b-navbar><button class="outside">Outside</button></div>`

describe('Escape in the menu of a navbar', () => {
    beforeEach(() => resize(600))

    it('moves the focus to the burger', async () => {
        mount(navbar())
        await userEvent.keyboard('{Tab}{Enter}{Tab}')
        expect(focused()).toBe($('.link'))
        await userEvent.keyboard('{Escape}')
        await expect.poll(isFolded).toBe(true)
        expect(focused()).toBe($(part('navbar.burger')))

        // and the menu opens again from there
        await userEvent.keyboard('{Enter}')
        await expect.poll(isFolded).toBe(false)
    })

    it('folds everything at once from a dropdown', async () => {
        mount(navbar())
        await userEvent.keyboard('{Tab}{Enter}{Tab}{Tab}{Enter}{Tab}')
        expect(focused()).toBe($('.inner'))
        await userEvent.keyboard('{Escape}')
        await expect.poll(isFolded).toBe(true)
        await settle()
        expect(focused()).toBe($(part('navbar.burger')))
        // the dropdown is as it was when the menu opens again
        expect($(part('navbar.dropdown')).matches(part('navbar.dropdown', 'open'))).toBe(true)
    })

    it('leaves the focus where it is outside of the menu', async () => {
        mount(
            navbar(
                '',
                '<template #brand><b-navbar-item class="logo" href="#">Logo</b-navbar-item></template>',
            ),
        )
        for (const selector of ['.outside', '.logo']) {
            await userEvent.click($(part('navbar.burger')))
            await expect.poll(isFolded).toBe(false)
            $(selector).focus()
            await userEvent.keyboard('{Escape}')
            await expect.poll(isFolded).toBe(true)
            await settle()
            expect(focused()).toBe($(selector))
        }
    })

    it('leaves the focus in a menu that stays open', async () => {
        mount(navbar(':model-value="true" :close-on-click="false"'))
        $('.link').focus()
        await userEvent.keyboard('{Escape}')
        await settle()
        expect(isFolded()).toBe(false)
        expect(focused()).toBe($('.link'))
    })

    it.each([
        ['a button', '<button class="mine" @click="toggleActive">Menu</button>'],
        [
            'the second of two',
            '<i>Menu</i><p><button disabled /><button class="mine">Menu</button></p>',
        ],
    ])('moves the focus to %s in the slot', async (_, burger) => {
        const brand = '<template #brand><a class="logo" href="#">Logo</a></template>'
        const slot = `<template #burger="{ toggleActive }">${burger}</template>`
        for (const slots of [slot, brand + slot]) {
            const state = mount(navbar('v-model="open"', slots), { open: true })
            $('.link').focus()
            await userEvent.keyboard('{Escape}')
            await expect.poll(() => state.open).toBe(false)
            await expect.poll(focused).toBe($('.mine'))
            $(part('navbar')).parentElement!.remove()
        }
    })

    it.each(['', 'append-to-body'])('works with a menu in the menu %s', async (place) => {
        const menu = `<b-dropdown ${place}><template #trigger><button class="trigger">Open</button></template>
            <b-dropdown-item class="option">Option</b-dropdown-item></b-dropdown>`
        const state = mount(
            `<b-navbar v-model="open"><template #start>${menu}
                <b-navbar-item href="#">Link</b-navbar-item></template></b-navbar>`,
            { open: true },
        )
        $('.trigger').focus()
        await userEvent.keyboard('{Enter}')
        await expect.poll(() => $('.option').checkVisibility()).toBe(true)
        await settle()
        $('.option').focus()
        expect(focused()).toBe($('.option'))
        await userEvent.keyboard('{Escape}')
        await expect.poll(focused).toBe($('.trigger'))
        await settle()
        expect(state.open).toBe(true)
        await userEvent.keyboard('{Escape}')
        await expect.poll(() => state.open).toBe(false)
        await settle()
        expect(focused()).toBe($(part('navbar.burger')))
    })

    it.each([
        ['a slot without a control', '', '<template #burger><i>Menu</i></template>'],
        ['no burger', ':mobile-burger="false"', ''],
    ])('does not move the focus to the logo with %s', async (_, attributes, slot) => {
        const brand = '<template #brand><a class="logo" href="#">Logo</a></template>'
        const state = mount(navbar(`v-model="open" ${attributes}`, brand + slot), { open: true })
        $('.link').focus()
        await userEvent.keyboard('{Escape}')
        await expect.poll(() => state.open).toBe(false)
        await settle()
        expect($(part('navbar.brand')).contains(focused())).toBe(false)
    })
})

it('leaves the focus in the menu of a wide navbar', async () => {
    await resize(1200)
    const burger = '<template #burger><button>Menu</button></template>'
    const state = mount(navbar('v-model="open"', burger), { open: true })
    $('.link').focus()
    await userEvent.keyboard('{Escape}')
    await expect.poll(() => state.open).toBe(false)
    await settle()
    expect(isFolded()).toBe(false)
    expect(focused()).toBe($('.link'))
})

describe('Escape with a navbar and an overlay', () => {
    const items = `<template #start><b-navbar-item class="link" href="#">Link</b-navbar-item>
        <b-navbar-item href="#">Second</b-navbar-item></template>`
    const bar = `<b-navbar v-model="open" @update:model-value="changes.push($event)">${items}</b-navbar>`
    const data = () => ({ open: false, show: false, changes: [] as boolean[] })
    const isShown = (selector: string) => !!$(selector)?.checkVisibility()

    beforeEach(() => resize(600))

    const overlays = [
        ['modal', '<b-modal v-model="show"><p class="inside">Hi</p></b-modal>', '.inside'],
        [
            'dialog',
            '<b-dialog v-if="show" v-model="show" :can-cancel="[\'escape\']" message="Hi" />',
            '.dialog .modal-card',
        ],
        ['sidebar', '<b-sidebar v-model="show"><p class="inside">Hi</p></b-sidebar>', '.inside'],
        ['loading', '<b-loading v-model="show" can-cancel />', part('loading')],
        [
            'dropdown',
            `<b-dropdown><template #trigger><button class="opener">Open</button></template>
                <b-dropdown-item class="inside">Item</b-dropdown-item></b-dropdown>`,
            '.inside',
        ],
        [
            'autocomplete, which closes with the keydown',
            `<b-autocomplete class="opener" open-on-focus :data="['a']" />`,
            part('autocomplete.option'),
        ],
        ['datepicker', '<b-datepicker class="opener" />', part('datepicker.table')],
    ]

    describe.each(overlays)('%s', (name, overlay, inside) => {
        const openOverlay = async (state: { show: boolean }) => {
            state.show = true
            await settle()
            const opener = $('button.opener, .opener input')
            opener?.focus()
            if (opener && !isShown(inside)) await userEvent.keyboard('{Enter}')
            await expect.poll(() => isShown(inside)).toBe(true)
            await settle()
        }

        // the click that opens a dropdown outside of the navbar folds the navbar
        const orders = name === 'dropdown' ? ['before'] : ['before', 'after']
        it.each(orders)('closes first if it opened %s the navbar', async (order) => {
            const state = mount(`<div>${bar}${overlay}</div>`, data())
            if (order === 'before') await openOverlay(state)
            state.open = true
            await settle()
            if (order === 'after') await openOverlay(state)

            await userEvent.keyboard('{Escape}')
            await expect.poll(() => isShown(inside)).toBe(false)
            await settle()
            expect(state.open).toBe(true)
            expect(state.changes).toEqual([])

            await userEvent.keyboard('{Escape}')
            await expect.poll(() => state.open).toBe(false)
            expect(state.changes).toEqual([false])
        })
    })

    describe.each([
        ['modal', `<b-modal v-model="show">${bar}</b-modal>`],
        ['sidebar', `<b-sidebar v-model="show">${bar}</b-sidebar>`],
    ])('in a %s', (_, template) => {
        it.each(['open from the start', 'opened later'])('folds first if %s', async (when) => {
            const isFirst = when === 'open from the start'
            const state = mount(template, { ...data(), open: isFirst })
            state.show = true
            await expect.poll(() => isShown(part('navbar.burger'))).toBe(true)
            state.open = true
            await settle()
            $('.link').focus()
            await userEvent.keyboard('{Escape}')
            await expect.poll(() => state.open).toBe(false)
            await settle()
            expect(state.show).toBe(true)
            expect(focused()).toBe($(part('navbar.burger')))

            await userEvent.keyboard('{Escape}')
            await expect.poll(() => state.show).toBe(false)
        })

        it('does not take the key on a wide screen, where nothing folds', async () => {
            await resize(1200)
            const state = mount(template, { ...data(), show: true, open: true })
            await expect.poll(() => isShown('.link')).toBe(true)
            await settle()
            await userEvent.keyboard('{Escape}')
            await expect.poll(() => state.show).toBe(false)
            expect(state.changes).toEqual([])
        })
    })

    it('returns the focus to the item that opened a modal, and then to the burger', async () => {
        const state = mount(
            `<div><b-navbar v-model="open"><template #start><b-navbar-item tag="div">
                <button class="opener" @click.stop="show = true">Log in</button>
            </b-navbar-item></template></b-navbar>
            <b-modal v-model="show"><button class="inside">Inside</button></b-modal></div>`,
            { ...data(), open: true },
        )
        $('.opener').focus()
        await userEvent.keyboard('{Enter}')
        await expect.poll(() => isShown('.inside')).toBe(true)
        await settle()
        await userEvent.keyboard('{Escape}')
        await expect.poll(() => state.show).toBe(false)
        await expect.poll(focused).toBe($('.opener'))
        await settle()
        expect(state.open).toBe(true)

        await userEvent.keyboard('{Escape}')
        await expect.poll(() => state.open).toBe(false)
        await expect.poll(focused).toBe($(part('navbar.burger')))
    })

    it('emits once and moves the focus once with several items', async () => {
        const state = mount(bar, { ...data(), open: true })
        const moves: EventTarget[] = []
        const onFocus = ({ target }: Event) => moves.push(target!)
        $('.link').focus()
        document.addEventListener('focusin', onFocus)
        onTestFinished(() => document.removeEventListener('focusin', onFocus))
        await userEvent.keyboard('{Escape}')
        await settle()
        expect(state.changes).toEqual([false])
        expect(moves).toEqual([$(part('navbar.burger'))])
    })

    it('stays open when Escape ends an IME composition', async () => {
        const state = mount(bar, { ...data(), open: true })
        const send = (type: string, isComposing: boolean) =>
            $('.link').dispatchEvent(
                new KeyboardEvent(type, { key: 'Escape', isComposing, bubbles: true }),
            )
        send('keydown', true)
        send('keyup', false)
        await settle()
        expect(state.open).toBe(true)
        await userEvent.keyboard('{Escape}')
        await expect.poll(() => state.open).toBe(false)
    })
})
