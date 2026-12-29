import { page, userEvent } from 'vitest/browser'
import { describe, expect, it } from 'vitest'
import { markRaw, nextTick } from 'vue'

import { mount } from './mount'
import './short-animations.css'

const find = (selector: string) => document.querySelector<HTMLElement>(selector)
const button = (name: string) => page.getByRole('button', { name, exact: true })
const press = (key: string) => userEvent.keyboard(`{${key}}`)

const opened = async (selector: string) => {
    await expect.poll(() => find(selector)?.checkVisibility()).toBe(true)
    await expect.poll(() => find('[class*="-enter-active"]')).toBeNull()
}
// longer than the transition, because a dialog also cleans up after it
const removed = async () => {
    await expect.poll(() => find('.dialog')).toBeNull()
    await new Promise((resolve) => setTimeout(resolve, 200))
}
const isClipped = () => getComputedStyle(document.documentElement).overflowY === 'hidden'

it.each(['v-model="open"', ':model-value="open" @close="open = false"'])(
    'keeps a dialog closed at first with %s, and opens it later',
    async (attrs) => {
        const state = mount(
            `<button @click="open = true">Open</button><b-dialog ${attrs} message="Sure?" />`,
            { open: false },
        )
        await new Promise((resolve) => setTimeout(resolve, 200))
        expect(find('.dialog')).toBeNull()
        expect(isClipped()).toBe(false)
        for (let i = 0; i < 2; i++) {
            await button('Open').click()
            await opened('.dialog')
            expect(find('.dialog')!.parentElement).toBe(document.body)
            expect(isClipped()).toBe(true)
            await expect.element(button('OK')).toHaveFocus()
            await press('Escape')
            await removed()
            expect(state.open).toBe(false)
            expect(isClipped()).toBe(false)
            await expect.element(button('Open')).toHaveFocus()
        }
    },
)

describe('a dialog with v-model opens again', () => {
    /** Mounts a page with a dialog, which is open at first, and closes it. */
    const mountClosed = async (attrs = '', rest = '') => {
        const state = mount(
            `<button @click="open = true">Open</button>
            <b-dialog v-model="open" message="Sure?" ${attrs} />${rest}`,
            { open: true },
        )
        await opened('.dialog')
        await press('Escape')
        await removed()
        expect(state.open).toBe(false)
        return state
    }

    it.each([
        ['Escape', '', () => press('Escape')],
        ['the cancel button', '', () => button('Cancel').click()],
        ['the confirm button', '', () => button('OK').click()],
        ['Escape and no transition', 'animation=""', () => press('Escape')],
        [
            'a click outside',
            '',
            () => userEvent.click(find('.modal-background')!, { position: { x: 5, y: 5 } }),
        ],
    ])('after %s, with focus and scroll lock', async (_name, attrs, close) => {
        const state = await mountClosed(attrs)
        for (let i = 0; i < 2; i++) {
            expect(isClipped()).toBe(false)
            await button('Open').click()
            await opened('.dialog')
            expect(find('.dialog')!.parentElement).toBe(document.body)
            expect(isClipped()).toBe(true)
            await expect.element(button('OK')).toHaveFocus()
            await close()
            await removed()
            expect(state.open).toBe(false)
            await expect.element(button('Open')).toHaveFocus()
        }
    })

    it('after the app closed it', async () => {
        const state = await mountClosed()
        state.open = true
        await opened('.dialog')
        state.open = false
        await removed()
        state.open = true
        await opened('.dialog')
        expect(isClipped()).toBe(true)
    })

    it('while it is still closing, and stays open', async () => {
        const state = await mountClosed()
        state.open = true
        await opened('.dialog')
        state.open = false
        await nextTick()
        state.open = true
        await new Promise((resolve) => setTimeout(resolve, 300))
        expect(document.querySelectorAll('.dialog')).toHaveLength(1)
        await expect.element(button('OK')).toHaveFocus()
    })

    it('in its container', async () => {
        const state = await mountClosed(
            'container="#box"',
            '<div id="box" style="position: relative; height: 400px"></div>',
        )
        state.open = true
        await opened('.dialog')
        expect(find('.dialog')!.parentElement).toBe(find('#box'))
    })

    it('above a modal that opened since, and closes first', async () => {
        const state = await mountClosed(
            '',
            '<b-button @click="$buefy.modal.open({ content: `Below` })">Modal</b-button>',
        )
        await button('Modal').click()
        await opened('.modal:not(.dialog)')
        state.open = true
        await opened('.dialog')
        const { x, y, width, height } = find('.dialog .button')!.getBoundingClientRect()
        const top = document.elementFromPoint(x + width / 2, y + height / 2)!
        expect(top.closest('.dialog')).not.toBeNull()
        await press('Escape')
        await removed()
        expect(find('.modal')).not.toBeNull()
        await press('Escape')
        await expect.poll(() => find('.modal')).toBeNull()
    })

    it('on a page of keep-alive, once the page returns', async () => {
        const state = mount(
            `<keep-alive><component :is="kept ? page : 'hr'" :open="open" /></keep-alive>`,
            {
                open: true,
                kept: true,
                page: markRaw({
                    props: { open: Boolean },
                    template: '<div><b-dialog :model-value="open" message="Sure?" /></div>',
                }),
            },
        )
        await opened('.dialog')
        state.open = false
        await removed()
        state.kept = false
        await nextTick()
        state.open = true
        await new Promise((resolve) => setTimeout(resolve, 100))
        expect(find('.dialog')).toBeNull()
        expect(isClipped()).toBe(false)
        state.kept = true
        await opened('body > .dialog')
        expect(isClipped()).toBe(true)
    })
})

it('leaves nothing on the page when a closed dialog is removed', async () => {
    const state = mount('<div v-if="shown"><b-dialog v-model="open" message="Sure?" /></div>', {
        shown: true,
        open: true,
    })
    await opened('.dialog')
    const count = document.body.childNodes.length
    await press('Escape')
    await removed()
    state.shown = false
    await nextTick()
    expect(document.body.childNodes).toHaveLength(count - 1)
})
