import axe from 'axe-core'
import { userEvent } from 'vitest/browser'
import { describe, expect, it, onTestFinished } from 'vitest'

import { mount } from './mount'
import './no-animations.css'

/* What jsdom lacks: scrolling, menus in the body, and the keys of the browser itself. */

const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!
const isOpen = () => $('.dropdown-menu').checkVisibility()
const focused = () => document.activeElement?.textContent?.trim()
const press = (key: string) => userEvent.keyboard(key === 'Space' ? '[Space]' : `{${key}}`)
/** Longer than it takes to open or to scroll. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 200))

/** Makes the page higher than the window, so that the arrow keys would scroll it. */
const makePageScroll = () => {
    const filler = document.createElement('div')
    filler.style.height = '5000px'
    document.body.append(filler)
    onTestFinished(() => {
        filler.remove()
        window.scrollTo(0, 0)
    })
}

const items = (count: number) =>
    Array.from(
        { length: count },
        (_, i) => `<b-dropdown-item value="${i + 1}">Item ${i + 1}</b-dropdown-item>`,
    ).join('')

const mountMenu = (attributes = '', content = items(3)) =>
    mount(
        `<div><b-dropdown v-model="value" ${attributes}>
            <template #trigger><button class="open">Open</button></template>${content}
        </b-dropdown></div>`,
        { value: null as string | null },
    )
const openWithMouse = async () => {
    await userEvent.click($('.open'))
    await expect.poll(isOpen).toBe(true)
    await settle()
}

describe('in the menu', () => {
    it('the arrow keys move the focus and do not scroll the page', async () => {
        mountMenu()
        makePageScroll()
        await openWithMouse()
        await userEvent.tab()
        expect(focused()).toBe('Item 1')
        for (const [key, text] of [
            ['ArrowDown', 'Item 2'],
            ['End', 'Item 3'],
            ['ArrowDown', 'Item 3'],
            ['ArrowUp', 'Item 2'],
            ['Home', 'Item 1'],
            ['ArrowUp', 'Item 1'],
        ]) {
            await press(key)
            expect(focused()).toBe(text)
        }
        await settle()
        expect(window.scrollY).toBe(0)
    })

    it('a menu that scrolls shows the item with the focus', async () => {
        mountMenu('scrollable max-height="100"', items(20))
        await openWithMouse()
        await userEvent.tab()
        const isShown = () => {
            const item = document.activeElement!.getBoundingClientRect()
            const box = $('.dropdown-content').getBoundingClientRect()
            return item.top >= box.top - 1 && item.bottom <= box.bottom + 1
        }
        await press('End')
        expect(focused()).toBe('Item 20')
        await expect.poll(isShown).toBe(true)
        await press('Home')
        expect(focused()).toBe('Item 1')
        await expect.poll(isShown).toBe(true)
    })
})

it.each([
    ['menu', 'menuitem'],
    ['listbox', 'option'],
    ['list', 'listitem'],
    ['', ''],
])('axe finds nothing in an open menu with the role "%s"', async (role, itemRole) => {
    mount(
        `<main><b-dropdown aria-role="${role || undefined}" :model-value="1">
            <template #trigger><button class="open">Open</button></template>
            <b-dropdown-item aria-role="${itemRole}" :value="1">One</b-dropdown-item>
            <b-dropdown-item aria-role="${itemRole}" disabled>Two</b-dropdown-item>
        </b-dropdown></main>`.replace('aria-role="undefined"', ''),
    )
    await openWithMouse()
    const { violations } = await axe.run(document.body, {
        // a listbox has no name, with or without these keys
        rules: { 'aria-input-field-name': { enabled: false } },
        runOnly: { type: 'tag', values: ['cat.aria', 'cat.structure', 'cat.keyboard'] },
    })
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([])
})
