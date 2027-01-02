import axe from 'axe-core'
import { page, userEvent } from 'vitest/browser'
import { describe, expect, it, onTestFinished } from 'vitest'

import { mount } from './mount'
import './short-animations.css'
import { anyPart, part } from '../test-adapters/parts'

/*
 * What `render-on-open` must not change on the first opening: where the menu is, how large it is,
 * where the focus goes, and that it fades in. jsdom knows none of these.
 */

const ITEMS = `<template #trigger><button class="open">Open</button></template>
    <b-dropdown-item v-for="i in 8" :key="i" :value="i">Item {{ i }}</b-dropdown-item>`

/** `$` is where the test puts `render-on-open`, or `:render-on-open="false"`. */
const menus: Record<string, string> = {
    'a dropdown': `<b-dropdown $ aria-role="menu">${ITEMS}</b-dropdown>`,
    'a listbox with a value': `<b-dropdown $ aria-role="listbox" :model-value="5">${ITEMS}</b-dropdown>`,
    'a dropdown in the body': `<b-dropdown $ append-to-body aria-role="menu">${ITEMS}</b-dropdown>`,
    'a dropdown above its trigger': `<b-dropdown $ position="is-top-left" aria-role="menu">${ITEMS}</b-dropdown>`,
    'a dropdown that chooses its side': `<div style="height: 650px"></div>
        <b-dropdown $ position="is-auto-right" aria-role="menu">${ITEMS}</b-dropdown>`,
    'a dropdown in the body that chooses its side': `<div style="height: 650px"></div>
        <b-dropdown $ position="is-auto-left" append-to-body aria-role="menu">${ITEMS}</b-dropdown>`,
    'an expanded dropdown in the body': `<b-dropdown $ expanded append-to-body aria-role="menu">${ITEMS}</b-dropdown>`,
    'a scrollable dropdown': `<b-dropdown $ scrollable :max-height="120" aria-role="menu">${ITEMS}</b-dropdown>`,
    'a datepicker': '<b-datepicker $ aria-label="When" :model-value="date" locale="en-US" />',
    'a datepicker in the body':
        '<b-datepicker $ aria-label="When" :model-value="date" locale="en-US" append-to-body />',
    'a datepicker for months':
        '<b-datepicker $ aria-label="When" :model-value="date" type="month" locale="en-US" />',
    'a timepicker': '<b-timepicker $ aria-label="When" :model-value="date" locale="en-US" />',
    'a clockpicker': '<b-clockpicker $ aria-label="When" :model-value="date" locale="en-US" />',
    'a colorpicker': '<b-colorpicker $ model-value="#ff0000" />',
    'a datetimepicker':
        '<b-datetimepicker $ aria-label="When" :model-value="date" locale="en-US" />',
    'a datetimepicker in the body':
        '<b-datetimepicker $ aria-label="When" :model-value="date" locale="en-US" append-to-body />',
    'an autocomplete': `<b-autocomplete $ aria-label="Number" open-on-focus :data="['One', 'Two', 'Three']" />`,
    'an autocomplete in the body': `<b-autocomplete $ aria-label="Number" open-on-focus append-to-body :data="['One', 'Two', 'Three']" />`,
    'an autocomplete at the bottom': `<div style="height: 700px"></div>
        <b-autocomplete $ aria-label="Number" open-on-focus :data="['One', 'Two', 'Three', 'Four', 'Five']" />`,
    'a taginput': `<b-taginput $ aria-label="Numbers" autocomplete open-on-focus :data="['One', 'Two', 'Three']" />`,
}

const withProp = (template: string, isOn: boolean) =>
    template.replace(/\$/g, isOn ? 'render-on-open' : ':render-on-open="false"')

const mountMenu = (name: string, isOn: boolean) =>
    mount(`<main style="padding: 20px 300px">${withProp(menus[name], isOn)}</main>`, {
        date: new Date(2026, 0, 15, 10, 30),
    })

const getMenu = () =>
    document.querySelector<HTMLElement>(anyPart('dropdown.menu', 'autocomplete.menu'))!
const isOpen = () => getMenu().checkVisibility()
const round = ({ x, y, width, height }: DOMRect) => [x, y, width, height].map(Math.round)

/** Where everything in the opened menu is, and where the focus. */
const describeMenu = () => {
    const menu = getMenu()
    const focus = document.activeElement
    return {
        menu: round(menu.getBoundingClientRect()),
        parts: Array.from(menu.querySelectorAll('*'), (el) =>
            [el.tagName, ...round(el.getBoundingClientRect())].join(' '),
        ),
        focus: focus && [
            focus.tagName,
            focus.className,
            focus.textContent?.trim().slice(0, 20),
            menu.contains(focus),
        ],
        scroll: [window.scrollX, window.scrollY],
    }
}

/** Waits until the menu has faded in. */
const settle = async () => {
    await expect.poll(isOpen).toBe(true)
    await expect.poll(() => document.querySelector('[class*="-enter-"]')).toBeNull()
    await new Promise((resolve) => setTimeout(resolve, 50))
}

const opener = () =>
    document.querySelector<HTMLElement>(`.open, input, ${part('dropdown.trigger')} button`)!

/** How much is in the menu. A closed list with `render-on-open` still has its listbox. */
const countContent = () =>
    getMenu().querySelectorAll(`${anyPart('dropdown.content', 'autocomplete.content')} *`).length

/** Opens the menu the given way, in a new app, and tells what the page looks like then. */
const openWith = async (name: string, isOn: boolean, open: () => Promise<void>) => {
    mountMenu(name, isOn)
    const closedContent = countContent()
    await open()
    await settle()
    return { closedContent, ...describeMenu() }
}

const click = () => userEvent.click(opener())
const pressEnter = async () => {
    opener().focus()
    await userEvent.keyboard('{Enter}')
}
const pressArrowUp = async () => {
    opener().focus()
    await userEvent.keyboard('{ArrowUp}')
}

describe.each(Object.keys(menus))('the first opening of %s with render-on-open', (name) => {
    // the fields of the pickers and the lists have their own arrow keys
    const ways: [string, () => Promise<void>][] = [
        ['a click', click],
        ['Enter', pressEnter],
        ...(/dropdown|listbox/.test(name)
            ? [['the arrow up', pressArrowUp] as [string, typeof click]]
            : []),
    ]
    it.each(ways)('is the same as without it after %s', async (_way, open) => {
        const { closedContent: eagerContent, ...eager } = await openWith(name, false, open)
        document.body.replaceChildren()
        window.scrollTo(0, 0)
        const { closedContent: lazyContent, ...lazy } = await openWith(name, true, open)
        expect(lazyContent).toBeLessThan(2)
        expect(eagerContent).toBeGreaterThan(lazyContent)
        expect(lazy).toEqual(eager)
        expect(lazy.parts.length).toBeGreaterThan(3)
    })

    it('fades in with its content', async () => {
        mountMenu(name, true)
        const seen: number[] = []
        const observer = new MutationObserver(() => {
            const isEntering = /-enter-(active|from)/.test(getMenu().className)
            if (isEntering) seen.push(countContent())
        })
        observer.observe(document.body, { attributes: true, subtree: true, childList: true })
        await click()
        await settle()
        observer.disconnect()
        expect(seen.length).toBeGreaterThan(0)
        // all of it is there from the first frame
        expect(countContent()).toBeGreaterThan(2)
        expect(Math.min(...seen)).toBe(countContent())
    })

    it('has no accessibility problems, closed or open', async () => {
        mountMenu(name, true)
        const check = async () => {
            const { violations } = await axe.run(document.body, {
                runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
            })
            return violations
                .filter(({ id }) => id !== 'color-contrast')
                .flatMap(({ id, nodes }) => nodes.map(({ html }) => `${id}: ${html}`))
        }
        expect(await check()).toEqual([])
        await click()
        await settle()
        expect(await check()).toEqual([])
    })
})

// Dropdown and the pickers then show the menu in the middle of the window, above a background
it.each(['a dropdown', 'a datepicker', 'a timepicker', 'a clockpicker', 'a colorpicker'])(
    'opens %s the same way for the first time in a window as narrow as a phone',
    async (name) => {
        onTestFinished(() => page.viewport(1200, 800))
        await page.viewport(400, 800)
        const { closedContent: eagerContent, ...eager } = await openWith(name, false, click)
        expect(
            document
                .querySelector(
                    `${part('dropdown', 'mobileModal')} > ${part('dropdown.background')}`,
                )!
                .checkVisibility(),
        ).toBe(true)
        document.body.replaceChildren()
        const { closedContent: lazyContent, ...lazy } = await openWith(name, true, click)
        expect(lazyContent).toBeLessThan(eagerContent)
        expect(lazy).toEqual(eager)
        expect(document.documentElement.classList.contains('is-clipped-touch')).toBe(true)
    },
)

it('moves the focus into a menu that an own button of the app opens for the first time', async () => {
    mount(
        `<b-dropdown ref="menu" render-on-open aria-role="menu">
            <template #trigger><button class="open">Open</button></template>
            <b-dropdown-item custom><input ref="search" class="search" /></b-dropdown-item>
            <b-dropdown-item value="a">A</b-dropdown-item>
        </b-dropdown>`,
    )
    await pressEnter()
    await expect.poll(() => document.activeElement?.className).toBe('search')
})

it('shows the links of a menu to a search for text only after the first opening', async () => {
    mount(
        `<b-dropdown render-on-open>
            <template #trigger><button class="open">Open</button></template>
            <b-dropdown-item has-link><a href="#about">About us</a></b-dropdown-item>
        </b-dropdown>`,
    )
    expect(document.querySelector('a[href="#about"]')).toBeNull()
    await click()
    await settle()
    expect(document.querySelector('a[href="#about"]')!.checkVisibility()).toBe(true)
    await userEvent.keyboard('{Escape}')
    await expect.poll(isOpen).toBe(false)
    expect(document.querySelector('a[href="#about"]')).not.toBeNull()
})

// the list remembers its elements at the first click on the page, when it has no options yet
it.each([false, true])(
    'treats a click on the title of a group as inside the list (render-on-open: %s)',
    async (isOn) => {
        mount(
            `<p class="outside">Outside</p>
            <b-autocomplete :render-on-open="${isOn}" aria-label="Number" open-on-focus
                group-field="name" group-options="items"
                :data="[{ name: 'Group', items: ['One', 'Two'] }]" />`,
        )
        await userEvent.click(document.querySelector('.outside')!)
        await userEvent.click(document.querySelector('input')!)
        await settle()
        const title = document.querySelector(
            `${part('autocomplete.group')} ${part('autocomplete.group-label')}`,
        )!
        await userEvent.click(title)
        await new Promise((resolve) => setTimeout(resolve, 100))
        expect(isOpen()).toBe(true)
        await userEvent.click(document.querySelector('.outside')!)
        await expect.poll(isOpen).toBe(false)
    },
)
