import { page, userEvent } from 'vitest/browser'
import { beforeEach, describe, expect, it, onTestFinished } from 'vitest'

import { mount } from './mount'

/* Escape folds the menu that the burger opens, and the focus must not go with it. */

const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!
const focused = () => document.activeElement
const settle = () => new Promise((resolve) => setTimeout(resolve, 100))
const isFolded = () => !$('.navbar-menu').checkVisibility()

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
        expect(focused()).toBe($('.navbar-burger'))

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
        expect(focused()).toBe($('.navbar-burger'))
        // the dropdown is as it was when the menu opens again
        expect($('.has-dropdown').classList.contains('is-active')).toBe(true)
    })

    it('leaves the focus where it is outside of the menu', async () => {
        mount(
            navbar(
                '',
                '<template #brand><b-navbar-item class="logo" href="#">Logo</b-navbar-item></template>',
            ),
        )
        for (const selector of ['.outside', '.logo']) {
            await userEvent.click($('.navbar-burger'))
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
            $('.navbar').parentElement!.remove()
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
        await expect.poll(() => state.open).toBe(false)
        await settle()
        expect(focused()).toBe($('.navbar-burger'))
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
        expect($('.navbar-brand').contains(focused())).toBe(false)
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
