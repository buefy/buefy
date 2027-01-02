import { page, server, userEvent } from 'vitest/browser'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { markRaw, nextTick, ref, type ComponentCustomProperties } from 'vue'

import { DialogProgrammatic } from '../src'
import { mount } from './mount'
import './short-animations.css'
import { anyPart, part } from '../test-adapters/parts'

const find = (selector: string) => document.querySelector<HTMLElement>(selector)
const button = (name: string) => page.getByRole('button', { name, exact: true })
const press = (key: string) => userEvent.keyboard(`{${key}}`)

const opened = async (selector: string) => {
    await expect.poll(() => find(selector)?.checkVisibility()).toBe(true)
    await expect.poll(() => find('[class*="-enter-active"]')).toBeNull()
}
const closed = async (selector: string) => {
    await expect.poll(() => find(selector)?.checkVisibility() ?? false).toBe(false)
    await expect.poll(() => find('[class*="-leave-active"]')).toBeNull()
}
const expectFocusOnPage = () => expect.poll(() => document.activeElement).toBe(document.body)

describe('the focus after an overlay closes', () => {
    it.each([
        ['destroyed', ''],
        ['hidden', ':destroy-on-hide="false"'],
        ['closed without a transition', 'animation=""'],
    ])('returns if the modal is %s', async (_name, attrs) => {
        const state = mount(
            `<button @click="open = true">Open</button>
            <b-modal v-model="open" ${attrs}><button @click="open = false">Done</button></b-modal>`,
            { open: false },
        )
        for (let i = 0; i < 2; i++) {
            await button('Open').click()
            await opened(part('modal'))
            await button('Done').click()
            await closed(part('modal'))
            expect(state.open).toBe(false)
            await expect.element(button('Open')).toHaveFocus()
        }
    })

    it.each([
        ['modal', part('modal'), '<b-modal v-if="open" model-value><button>In</button></b-modal>'],
        ['dialog', part('dialog'), '<b-dialog v-if="open" message="Text" />'],
        [
            'sidebar',
            part('sidebar.content'),
            '<b-sidebar v-if="open" model-value><button>In</button></b-sidebar>',
        ],
    ])('returns if the app removes an open %s', async (_name, selector, template) => {
        const state = mount(`<button @click="open = true">Open</button>${template}`, {
            open: false,
        })
        await button('Open').click()
        await opened(selector)
        find(`${selector} button`)!.focus()
        expect(document.activeElement).not.toBe(button('Open').element())
        state.open = false
        await closed(selector)
        await expect.element(button('Open')).toHaveFocus()
    })

    it('returns while the modal is still opening', async () => {
        const state = mount(
            `<button @click="open = true">Open</button><b-modal v-model="open">Text</b-modal>`,
            { open: false },
        )
        await button('Open').click()
        await expect.poll(() => document.activeElement).toBe(find(part('modal')))
        state.open = false
        await closed(part('modal'))
        await expect.element(button('Open')).toHaveFocus()
    })

    it.each([
        ['in the close handler', (focus: () => void) => focus()],
        ['after an update', (focus: () => void) => void nextTick(focus)],
        ['later', (focus: () => void) => void setTimeout(focus, 50)],
    ])('stays where the app moves it %s', async (_name, when) => {
        mount(
            `<button @click="open = true">Open</button><input aria-label="Name">
            <b-modal v-model="open" @close="onClose">Text</b-modal>`,
            { open: false, onClose: () => when(() => find('input')!.focus()) },
        )
        await button('Open').click()
        await opened(part('modal'))
        await press('Escape')
        await closed(part('modal'))
        await expect.element(page.getByLabelText('Name')).toHaveFocus()
    })

    it('stays where the app moves it when a modal from code closes', async () => {
        mount(
            `<button @click="$buefy.modal.open({ content: 'Text', onClose })">Open</button>
            <input aria-label="Name">`,
            { onClose: () => find('input')!.focus() },
        )
        await button('Open').click()
        await opened(part('modal'))
        await press('Escape')
        await closed(part('modal'))
        await expect.element(page.getByLabelText('Name')).toHaveFocus()
    })

    it.each([
        ['removed', { exists: false }],
        ['disabled', { disabled: true }],
        ['hidden', { shown: false }],
    ])('stays on the page if the button is %s', async (_name, change) => {
        const state = mount(
            `<button v-if="exists" v-show="shown" :disabled="disabled" @click="open = true">Open</button>
            <b-modal v-model="open">Text</b-modal>`,
            { open: false, exists: true, shown: true, disabled: false },
        )
        await button('Open').click()
        await opened(part('modal'))
        Object.assign(state, change)
        await press('Escape')
        await closed(part('modal'))
        expect(state.open).toBe(false)
        await expectFocusOnPage()
    })

    it('returns to a button that is disabled while the modal is open', async () => {
        mount(
            `<button :disabled="open" @click="open = true">Open</button>
            <b-modal v-model="open">Text</b-modal>`,
            { open: false },
        )
        await button('Open').click()
        await opened(part('modal'))
        await press('Escape')
        await closed(part('modal'))
        await expect.element(button('Open')).toHaveFocus()
    })

    it('stays on the page if the modal closes while keep-alive hides its page', async () => {
        const open = ref(false)
        const state = mount(
            `<button @click="toggle">Open</button>
            <keep-alive><component :is="show ? page : 'p'" /></keep-alive>`,
            {
                show: true,
                toggle: () => (open.value = true),
                page: markRaw({
                    template: '<div><b-modal v-model="open">Text</b-modal></div>',
                    setup: () => ({ open }),
                }),
            },
        )
        await button('Open').click()
        await opened(part('modal'))
        state.show = false
        await closed(part('modal'))
        expect(document.activeElement).toBe(document.body)
        open.value = false
        await nextTick()
        expect(document.activeElement).toBe(document.body)
    })

    it('returns into a custom element', async () => {
        const host = document.createElement('div')
        const inner = document.createElement('button')
        host.attachShadow({ mode: 'open' }).append(inner)
        const state = mount(
            `<div id="place"></div><b-modal v-model="open"><button>In</button></b-modal>`,
            { open: false },
        )
        find('#place')!.append(host)
        inner.focus()
        state.open = true
        await opened(part('modal'))
        expect(host.shadowRoot!.activeElement).toBeNull()
        await press('Escape')
        await closed(part('modal'))
        expect(host.shadowRoot!.activeElement).toBe(inner)
    })

    it('does not scroll the page', async () => {
        const state = mount(
            `<button @click="open = true">Open</button><div style="height: 5000px"></div>
            <b-modal v-model="open">Text</b-modal>`,
            { open: false },
        )
        await button('Open').click()
        await opened(part('modal'))
        window.scrollTo(0, 2000)
        state.open = false
        await closed(part('modal'))
        await expect.element(button('Open')).toHaveFocus()
        expect(window.scrollY).toBe(2000)
    })

    describe('if a field opens it when it gets the focus', () => {
        const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
        const modal = '<b-modal v-model="open">Text</b-modal>'

        it.each([
            ['at once, after a click', 'click', undefined, 1],
            ['after an update, after a click', 'click', () => nextTick(), 1],
            // these can't be told apart from a button until the modal opens again
            ['later, after a click', 'click', () => wait(20), 2],
            ['at once, from code', 'code', undefined, 2],
            ['later, from code', 'code', () => wait(20), 2],
        ])('does not open it forever: %s', async (_name, how, delay, times) => {
            const state = mount(
                `<button @click="focus">Go</button><input aria-label="Name" @focus="onFocus">${modal}`,
                {
                    open: false,
                    opened: 0,
                    focus: () => find('input')!.focus(),
                    onFocus: async () => {
                        if (delay) await delay()
                        state.opened++
                        state.open = true
                    },
                },
            )
            await (how === 'click' ? page.getByLabelText('Name') : button('Go')).click()
            for (let i = 0; i < times; i++) {
                await opened(part('modal'))
                await press('Escape')
                await wait(150) // it can open again
            }
            await closed(part('modal'))
            expect(state.opened).toBe(times)
        })

        it('does not open dialogs from code forever', async () => {
            const state = mount(
                `<button @click="focus">Go</button>
                <input @focus="later(() => { opened++; $buefy.dialog.confirm({ message: 'Sure?' }) })">`,
                {
                    opened: 0,
                    focus: () => find('input')!.focus(),
                    later: (open: () => void) => void setTimeout(open, 20),
                },
            )
            await button('Go').click()
            await opened(part('dialog'))
            for (let i = 0; i < 5 && find(part('dialog')); i++) {
                await press('Escape')
                await wait(300)
            }
            expect(find(part('dialog'))).toBeNull()
            expect(state.opened).toBeLessThanOrEqual(3)
        })
    })

    it('returns after a message that follows a dialog', async () => {
        mount(
            `<button @click="$buefy.dialog.confirm({ message: 'Sure?', onConfirm })">Delete</button>
            {{ use($buefy) }}`,
            (() => {
                let alert: () => void
                return {
                    use: (buefy: { dialog: { alert: (text: string) => unknown } }) => {
                        alert = () => buefy.dialog.alert('Deleted')
                    },
                    onConfirm: () => setTimeout(() => alert(), 300),
                }
            })(),
        )
        await button('Delete').click()
        await opened(part('dialog'))
        await press('Enter')
        await expect.element(page.getByText('Deleted')).toBeVisible()
        await opened(part('dialog'))
        await expect.element(button('OK')).toHaveFocus()
        await press('Enter')
        await expect.poll(() => find(part('dialog'))).toBeNull()
        await expect.element(button('Delete')).toHaveFocus()
    })

    // The tests can't send a real key press in which Ctrl comes up before Enter
    it.each([
        ['Enter is up', () => new KeyboardEvent('keyup', { key: 'Enter' })],
        ['the window loses the focus', () => new Event('blur')],
    ])('ignores Enter from Ctrl+Enter until %s', async (_name, createEnd) => {
        mount(`<button @click="open = true">Open</button><b-modal v-model="open">Text</b-modal>`, {
            open: false,
        })
        await button('Open').click()
        await opened(part('modal'))
        await button('close').click()
        await closed(part('modal'))
        await expect.element(button('Open')).toHaveFocus()
        const isIgnored = () => {
            const event = new KeyboardEvent('keydown', {
                key: 'Enter',
                repeat: true,
                bubbles: true,
                cancelable: true,
            })
            return !button('Open').element().dispatchEvent(event)
        }
        window.dispatchEvent(new KeyboardEvent('keyup', { key: 'Control' }))
        expect(isIgnored()).toBe(true)
        window.dispatchEvent(new KeyboardEvent('keyup', { key: 'a' }))
        expect(isIgnored()).toBe(true)
        window.dispatchEvent(createEnd())
        expect(isIgnored()).toBe(false)
    })

    // the browser sends the rest of the key press to the button, which has the focus by then
    it('does not open a prompt again with the Enter that confirmed it', async () => {
        const state = mount(
            `<button @click="opened++; $buefy.dialog.prompt({ onConfirm: (value) => values.push(value) })">Open</button>`,
            { opened: 0, values: [] as string[] },
        )
        await button('Open').click()
        await opened(part('dialog'))
        await userEvent.keyboard('Ada{Enter>3/}')
        await closed(part('dialog'))
        await expect.element(button('Open')).toHaveFocus()
        expect(state).toEqual({ opened: 1, values: ['Ada'] })
        // and the next one works again
        await press('Enter')
        await opened(part('dialog'))
        expect(state.opened).toBe(2)
        await press('Escape')
        await closed(part('dialog'))
    })
})

describe('the focus after a sidebar closes', () => {
    const mountSidebar = async (attrs = '', open = false) => {
        const state = mount(
            `<button @click="open = true">Open</button>
            <b-sidebar v-model="open" ${attrs}><button @click="open = false">Done</button></b-sidebar>
            <p style="margin: 300px 0 0 600px">Outside <input aria-label="Name"></p>`,
            { open },
        )
        if (!open) await button('Open').click()
        await opened(part('sidebar.content'))
        return state
    }

    it('returns after a click on its overlay', async () => {
        await mountSidebar('overlay')
        ;(button('Done').element() as HTMLElement).focus()
        await page.getByText('Outside').click({ force: true })
        await closed(part('sidebar.content'))
        await expect.element(button('Open')).toHaveFocus()
    })

    it('stays where the user clicks if there is no overlay', async () => {
        await mountSidebar()
        ;(button('Done').element() as HTMLElement).focus()
        await page.getByText('Outside').click({ position: { x: 2, y: 2 } })
        await closed(part('sidebar.content'))
        await expectFocusOnPage()

        await button('Open').click()
        await opened(part('sidebar.content'))
        await page.getByLabelText('Name').click()
        await closed(part('sidebar.content'))
        await expect.element(page.getByLabelText('Name')).toHaveFocus()
    })

    it('stays in a field on the page if a static sidebar closes', async () => {
        const state = await mountSidebar('position="static"')
        await page.getByLabelText('Name').click()
        state.open = false
        await closed(part('sidebar.content'))
        await expect.element(page.getByLabelText('Name')).toHaveFocus()
    })

    it('stays on the page if the sidebar was open from the start', async () => {
        const state = await mountSidebar('position="static"', true)
        expect(document.activeElement).toBe(document.body)
        await button('Done').click()
        await closed(part('sidebar.content'))
        expect(state.open).toBe(false)
        await expectFocusOnPage()
    })
})

describe('the focus with two overlays', () => {
    const mountTwo = async (attrs = '') => {
        const state = mount(
            `<button @click="first = true">Open</button>
            <b-modal v-model="first" custom-class="is-first" ${attrs}>
                <button :disabled="busy" @click="second = true">More</button>
            </b-modal>
            <b-modal v-model="second" custom-class="is-second">Above</b-modal>`,
            { first: false, second: false, busy: false },
        )
        await button('Open').click()
        await opened('.is-first')
        await button('More').click()
        await opened('.is-second')
        return state
    }

    it('returns one step at a time', async () => {
        await mountTwo()
        await press('Escape')
        await closed('.is-second')
        await expect.element(button('More')).toHaveFocus()
        await press('Escape')
        await closed('.is-first')
        await expect.element(button('Open')).toHaveFocus()
    })

    it.each(['', ':destroy-on-hide="false"'])(
        'returns to the page if the first one closes first: %s',
        async (attrs) => {
            const state = await mountTwo(attrs)
            state.first = false
            await closed('.is-first')
            expect(document.activeElement).toBe(find('.is-second'))
            state.second = false
            await closed('.is-second')
            await expect.element(button('Open')).toHaveFocus()
        },
    )

    it('returns to the page if both close at once', async () => {
        const state = await mountTwo()
        Object.assign(state, { first: false, second: false })
        await closed('.is-first')
        await closed('.is-second')
        await expect.element(button('Open')).toHaveFocus()
    })

    it('goes to the second one if the first closes while nothing has the focus', async () => {
        const state = await mountTwo()
        find('.is-second')!.blur()
        expect(document.activeElement).toBe(document.body)
        state.first = false
        await closed('.is-first')
        expect(document.activeElement).toBe(find('.is-second'))
        await press('Escape')
        await closed('.is-second')
        await expect.element(button('Open')).toHaveFocus()
    })

    it('stays in the first one if its button is disabled', async () => {
        const state = await mountTwo()
        state.busy = true
        await nextTick()
        state.second = false
        await closed('.is-second')
        expect(document.activeElement).toBe(find('.is-first'))
    })

    it('returns to the page after a dialog that replaces a modal', async () => {
        mount(
            `<button @click="open = true">Open</button>
            <b-modal v-model="open">
                <button @click="open = false; $buefy.dialog.alert('Saved')">Save</button>
            </b-modal>`,
            { open: false },
        )
        await button('Open').click()
        await opened(part('modal'))
        await button('Save').click()
        await opened(part('dialog'))
        await expect.element(button('OK')).toHaveFocus()
        await button('OK').click()
        await closed(part('dialog'))
        await expect.element(button('Open')).toHaveFocus()
    })
})

describe('the focus with two overlays that open at once', () => {
    it('goes from one dialog to the other', async () => {
        const state = mount(
            `<button @click="opened++; $buefy.dialog.alert('A'); $buefy.dialog.alert('B')">Both</button>`,
            { opened: 0 },
        )
        await button('Both').click()
        await expect.poll(() => document.querySelectorAll(part('dialog')).length).toBe(2)
        await opened(part('dialog'))
        const second = document.querySelectorAll(part('dialog'))[1]
        await expect.poll(() => second.contains(document.activeElement)).toBe(true)
        await press('Enter')
        await expect.poll(() => document.querySelectorAll(part('dialog')).length).toBe(1)
        // the button that it focuses when it opens
        await expect.element(button('OK')).toHaveFocus()
        await press('Enter')
        await expect.poll(() => find(part('dialog'))).toBeNull()
        await expect.element(button('Both')).toHaveFocus()
        expect(state.opened).toBe(1)
    })

    const mountBoth = async (below: string, selector: string) => {
        const state = mount(
            `<button @click="first = second = true">Both</button>${below}
            <b-modal v-model="second" custom-class="is-second">Above</b-modal>`,
            { first: false, second: false },
        )
        await button('Both').click()
        await opened(selector)
        await opened('.is-second')
        state.second = false
        await closed('.is-second')
        return state
    }

    it('goes from one modal to the other', async () => {
        const state = await mountBoth(
            '<b-modal v-model="first" custom-class="is-first">Below</b-modal>',
            '.is-first',
        )
        expect(document.activeElement).toBe(find('.is-first'))
        state.first = false
        await closed('.is-first')
        await expect.element(button('Both')).toHaveFocus()
    })

    // the user can go behind these
    it.each([
        ['a static sidebar', '<b-sidebar v-model="first" position="static">Below</b-sidebar>'],
        ['a sidebar with an overlay', '<b-sidebar v-model="first" overlay>Below</b-sidebar>'],
        [
            'a modal without a trap',
            '<b-modal v-model="first" :trap-focus="false" custom-class="is-first">Below</b-modal>',
        ],
    ])('returns to the page above %s', async (_name, below) => {
        await mountBoth(below, `.is-first, ${part('sidebar.content')}`)
        await expect.element(button('Both')).toHaveFocus()
    })

    it('returns to the page next to a modal in a container', async () => {
        mount(
            `<button @click="$buefy.modal.open({ content: 'Below', container: '#main' })">Below</button>
            <button @click="open = true">Open</button>
            <div id="main" style="position: relative; height: 300px"></div>
            <b-modal v-model="open" custom-class="is-second">Above</b-modal>`,
            { open: false },
        )
        await button('Below').click()
        await opened(`#main ${part('modal')}`)
        await button('Open').click()
        await opened('.is-second')
        await press('Escape')
        await closed('.is-second')
        await expect.element(button('Open')).toHaveFocus()
        await press('Escape')
        await closed(`#main ${part('modal')}`)
    })
})

describe('the focus above an open modal', () => {
    it.each([
        ['a sidebar', '<b-sidebar v-model="more" overlay>', '</b-sidebar>'],
        ['a popup of the app', '<teleport to="body"><div v-if="more">', '</div></teleport>'],
    ])('returns to a button in %s', async (_name, start, end) => {
        mount(
            `<button @click="open = true">Open</button>
            <b-modal v-model="open"><button @click="more = true">More</button></b-modal>
            ${start}
                <button id="ask" style="position: relative; z-index: 50"
                    @click="$buefy.dialog.confirm({ message: 'Sure?' })">Ask</button>
            ${end}`,
            { open: false, more: false },
        )
        await button('Open').click()
        await opened(part('modal'))
        await button('More').click()
        await opened('#ask')
        // a modal can cover it
        find('#ask')!.focus()
        await press('Enter')
        await opened(part('dialog'))
        await press('Escape')
        await expect.poll(() => find(part('dialog'))).toBeNull()
        expect(document.activeElement).toBe(find('#ask'))
    })
})

describe('the focus after a menu item opened something', () => {
    const cases = ['', 'append-to-body'].flatMap((attrs) =>
        (['mouse', 'keyboard'] as const).flatMap((how) =>
            (['code', 'v-model'] as const).map((kind) => [attrs, how, kind] as const),
        ),
    )
    const click = {
        code: "$buefy.dialog.confirm({ message: 'Sure?' })",
        'v-model': 'open = true',
    }

    it.each(cases)('returns to the trigger: %s %s %s', async (attrs, how, kind) => {
        const state = mount(
            `<b-dropdown ${attrs}>
                <template #trigger><button>Menu</button></template>
                <b-dropdown-item id="item" @click="opened++; ${click[kind]}">Delete</b-dropdown-item>
            </b-dropdown>
            <b-modal v-model="open"><button>In</button></b-modal>`,
            { open: false, opened: 0 },
        )
        await button('Menu').click()
        await opened('#item')
        if (how === 'mouse') await userEvent.click(find('#item')!)
        else {
            find('#item')!.focus()
            await press('Enter')
        }
        const selector = kind === 'code' ? part('dialog') : part('modal')
        await opened(selector)
        await press('Escape')
        await closed(selector)
        await expect.element(button('Menu')).toHaveFocus()
        expect(find('#item')!.checkVisibility()).toBe(false)
        expect(state.opened).toBe(1)
    })

    it('returns to the item if the menu is still open', async () => {
        mount(
            `<b-dropdown :close-on-click="false" :can-close="false">
                <template #trigger><button>Menu</button></template>
                <b-dropdown-item id="item" @click="open = true">Edit</b-dropdown-item>
            </b-dropdown>
            <b-modal v-model="open">Text</b-modal>`,
            { open: false },
        )
        await button('Menu').click()
        await opened('#item')
        await userEvent.click(find('#item')!)
        await opened(part('modal'))
        await press('Escape')
        await closed(part('modal'))
        expect(document.activeElement).toBe(find('#item'))
    })

    it.each(['focus', 'contextmenu'])('stays on the page if %s opens the menu', async (trigger) => {
        mount(
            `<b-dropdown :triggers="['${trigger}']">
                <template #trigger><button>Menu</button></template>
                <b-dropdown-item id="item" @click="open = true">Edit</b-dropdown-item>
            </b-dropdown>
            <b-modal v-model="open">Text</b-modal>`,
            { open: false },
        )
        if (trigger === 'focus') await button('Menu').click()
        // nothing in the trigger has the focus
        else {
            const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
            button('Menu').element().dispatchEvent(event)
        }
        await opened('#item')
        await userEvent.click(find('#item')!)
        await opened(part('modal'))
        await press('Escape')
        await closed(part('modal'))
        await expectFocusOnPage()
        expect(find('#item')!.checkVisibility()).toBe(false)
    })

    describe.each([`['contextmenu']`, `['contextmenu', 'click']`])(
        'returns to what had the focus when a context menu opened, with %s',
        (triggers) => {
            it.each(cases)('%s %s %s', async (attrs, how, kind) => {
                mount(
                    `<b-dropdown :triggers="${triggers}" ${attrs}>
                        <template #trigger><a href="#">First</a><button>Row</button></template>
                        <b-dropdown-item id="item" @click="${click[kind]}">Delete</b-dropdown-item>
                    </b-dropdown>
                    <b-modal v-model="open"><button>In</button></b-modal>`,
                    { open: false },
                )
                button('Row').element().focus()
                if (how === 'mouse') await button('Row').click({ button: 'right' })
                else await userEvent.keyboard('{Shift>}{F10}{/Shift}')
                // Playwright's Firefox and WebKit don't ask for the menu. A real Firefox does, with
                // this event. Safari may not have such a key.
                if (how === 'keyboard' && server.browser !== 'chromium') {
                    const init = { bubbles: true, cancelable: true, button: 0, detail: 1 }
                    button('Row').element().dispatchEvent(new MouseEvent('contextmenu', init))
                }
                await opened('#item')
                if (how === 'mouse') await userEvent.click(find('#item')!)
                else {
                    await vi.waitUntil(() => document.activeElement === find('#item'))
                    await press('Enter')
                }
                const selector = kind === 'code' ? part('dialog') : part('modal')
                await opened(selector)
                await press('Escape')
                await closed(selector)
                await expect.element(button('Row')).toHaveFocus()
            })
        },
    )

    it('returns from a dialog to the trigger in a modal, and then to the page', async () => {
        mount(
            `<button @click="open = true">Open</button>
            <b-modal v-model="open">
                <b-dropdown append-to-body>
                    <template #trigger><button>Menu</button></template>
                    <b-dropdown-item id="ask" @click="$buefy.dialog.alert('Hi')">Ask</b-dropdown-item>
                    <b-dropdown-item id="close" @click="open = false">Close</b-dropdown-item>
                </b-dropdown>
            </b-modal>`,
            { open: false },
        )
        await button('Open').click()
        await opened(part('modal'))
        await button('Menu').click()
        await opened('#ask')
        await userEvent.click(find('#ask')!)
        await opened(part('dialog'))
        await press('Enter')
        await closed(part('dialog'))
        await expect.element(button('Menu')).toHaveFocus()
        await button('Menu').click()
        await opened('#close')
        await userEvent.click(find('#close')!)
        await closed(part('modal'))
        await expect.element(button('Open')).toHaveFocus()
    })
})

describe('the focus under a loading', () => {
    const mountDelete = (loading = '', onConfirm = 'busy = true') =>
        mount(
            `<button @click="opened++; $buefy.dialog.confirm({ message: 'Sure?', onConfirm: () => { ${onConfirm} } })">
                Delete
            </button>
            <div style="position: relative"><b-loading v-model="busy" ${loading} /></div>`,
            { busy: false, opened: 0 },
        )

    it('returns once the loading is gone', async () => {
        const state = mountDelete()
        await button('Delete').click()
        await opened(part('dialog'))
        await press('Enter')
        await opened(part('loading'))
        await closed(part('dialog'))
        await expectFocusOnPage()
        await press('Enter')
        expect(state.opened).toBe(1)
        state.busy = false
        await closed(part('loading'))
        await expect.element(button('Delete')).toHaveFocus()
    })

    it('returns after a message that opens before the loading is gone', async () => {
        const state = mountDelete()
        await button('Delete').click()
        await opened(part('dialog'))
        await press('Enter')
        await opened(part('loading'))
        await closed(part('dialog'))
        const message = mount(`<b-modal v-model="open">Deleted</b-modal>`, { open: false })
        message.open = true
        await opened(part('modal'))
        state.busy = false
        await closed(part('loading'))
        expect(document.activeElement).toBe(find(part('modal')))
        message.open = false
        await closed(part('modal'))
        await expect.element(button('Delete')).toHaveFocus()
    })

    it('returns at once if the loading covers only a part of the page', async () => {
        const state = mountDelete(':is-full-page="false"')
        await button('Delete').click()
        await opened(part('dialog'))
        await press('Enter')
        await closed(part('dialog'))
        expect(state.busy).toBe(true)
        await expect.element(button('Delete')).toHaveFocus()
    })

    it('returns after a message that opens when the loading closes', async () => {
        mount(
            `{{ use($buefy) }}<button @click="ask">Delete</button>`,
            (() => {
                let buefy: ComponentCustomProperties['$buefy']
                const onConfirm = () => {
                    const loading = buefy.loading.open({})
                    setTimeout(() => {
                        loading.close()
                        buefy.dialog.alert('Deleted')
                    }, 300)
                }
                return {
                    use: (value: typeof buefy) => {
                        buefy = value
                    },
                    ask: () => buefy.dialog.confirm({ message: 'Sure?', onConfirm }),
                }
            })(),
        )
        await button('Delete').click()
        await opened(part('dialog'))
        await press('Enter')
        await expect.element(page.getByText('Deleted')).toBeVisible()
        await expect.element(button('OK')).toHaveFocus()
        await press('Enter')
        await expect.poll(() => find(part('dialog'))).toBeNull()
        await expect.element(button('Delete')).toHaveFocus()
    })

    it('forgets the button if keep-alive hides the page of the loading', async () => {
        const busy = ref(false)
        const state = mount(
            `<button @click="$buefy.dialog.confirm({ message: 'Sure?', onConfirm })">Delete</button>
            <keep-alive><component :is="show ? page : 'p'" /></keep-alive>
            <b-modal v-model="open">Later</b-modal>`,
            {
                show: true,
                open: false,
                onConfirm: () => (busy.value = true),
                page: markRaw({
                    template: '<div><b-loading v-model="busy" /></div>',
                    setup: () => ({ busy }),
                }),
            },
        )
        await button('Delete').click()
        await opened(part('dialog'))
        await press('Enter')
        await opened(part('loading'))
        await closed(part('dialog'))
        state.show = false
        await expect.poll(() => find(part('loading'))).toBeNull()
        await expectFocusOnPage()
        state.open = true
        await opened(part('modal'))
        await press('Escape')
        await closed(part('modal'))
        await expectFocusOnPage()
    })
})

describe('what opens with the focus stays closed when a dialog returns it', () => {
    const wait = () => new Promise((resolve) => setTimeout(resolve, 150))
    const field = 'v-model="value" open-on-focus @focus="focused++"'
    const button = '<button @click="ask">Trigger</button>'
    const menu = anyPart('dropdown.menu', 'autocomplete.menu')
    const dropdown = (triggers: string, trigger: string) =>
        `<b-dropdown :triggers="${triggers}"><template #trigger>${trigger}</template>
            <b-dropdown-item>Item</b-dropdown-item></b-dropdown>`

    const cases = [
        ['autocomplete', `<b-autocomplete ${field} :data="['a', 'b']" />`, 'input', menu],
        [
            'taginput',
            `<b-taginput open-on-focus autocomplete :data="['a', 'b']" @focus="focused++" />`,
            'input',
            menu,
        ],
        ['datepicker', `<b-datepicker ${field} />`, 'input', menu],
        ['timepicker', `<b-timepicker ${field} />`, 'input', menu],
        ['clockpicker', `<b-clockpicker ${field} />`, 'input', menu],
        ['datetimepicker', `<b-datetimepicker ${field} />`, 'input', menu],
        ['colorpicker', '<b-colorpicker open-on-focus />', `${part('colorpicker')} button`, menu],
        ['dropdown', dropdown(`['focus']`, button), 'button', menu],
        ['dropdown that a click opens too', dropdown(`['focus', 'click']`, button), 'button', menu],
        [
            'dropdown without a button',
            dropdown(`['focus', 'click']`, 'Trigger'),
            part('dropdown.trigger'),
            menu,
        ],
        [
            'tooltip',
            `<b-tooltip label="Text" :triggers="['focus']">${button}</b-tooltip>`,
            'button',
            part('tooltip.content'),
        ],
    ] as const

    it.each(cases)('%s', async (name, template, target, content) => {
        const state = mount(`${template}<input id="other" />`, {
            value: undefined as unknown,
            focused: 0,
            ask: () => {},
        })
        const isOpen = () => find(content)!.checkVisibility()
        const element = find(target)!
        element.focus()
        await expect.poll(isOpen).toBe(true)
        if (name === 'tooltip') element.blur()
        else await press('Escape')
        await expect.poll(isOpen).toBe(false)
        element.focus()
        await wait()
        await press('Escape')

        new DialogProgrammatic().confirm({ message: 'Sure?' })
        await opened(part('dialog'))
        const before = state.focused
        await press('Escape')
        await closed(part('dialog'))
        expect(document.activeElement).toBe(element)
        await wait()
        expect(isOpen()).toBe(false)
        const hasFocusEvent = template.includes('focused++')
        expect(state.focused - before).toBe(hasFocusEvent ? 1 : 0)

        // it has the focus already
        await userEvent.click(element)
        await wait()
        expect(isOpen()).toBe(true)

        // the next focus is a real one
        await press('Escape')
        find('#other')!.focus()
        await expect.poll(isOpen).toBe(false)
        element.focus()
        await expect.poll(isOpen).toBe(true)
    })

    const rows = [
        ['tooltip', `<b-tooltip label="Text" :triggers="['focus']">${button}</b-tooltip>`],
        [
            'tooltip in the body',
            `<b-tooltip append-to-body label="Text" :triggers="['focus']">
            ${button}</b-tooltip>`,
        ],
        ['dropdown', dropdown(`['focus']`, '<button>Trigger</button>')],
        ['autocomplete', `<b-autocomplete open-on-focus :data="['a', 'b']" />`],
    ].map(([name, template]) => [name, template] as const)

    it.each(rows)('also if the next click opens a dialog again: %s', async (_name, template) => {
        const ask = () => new DialogProgrammatic().confirm({ message: 'Sure?' })
        mount(
            `<div style="padding: 200px 100px"><div class="row" @click="askInRow">${template}</div></div>`,
            { ask: () => {}, askInRow: ask },
        )
        const element = find('.row :is(button, input)')!
        const isOpen = () =>
            find(
                anyPart('tooltip.content', 'dropdown.menu', 'autocomplete.menu'),
            )!.checkVisibility()
        element.focus()
        await expect.poll(isOpen).toBe(true)
        await press('Escape')
        ask()
        for (let i = 0; i < 2; i++) {
            await opened(part('dialog'))
            await wait()
            expect(isOpen()).toBe(false)
            expect(document.activeElement!.closest(part('dialog'))).not.toBeNull()
            await press('Escape')
            await closed(part('dialog'))
            await expect.poll(() => document.activeElement).toBe(element)
            await wait()
            expect(isOpen()).toBe(false)
            if (i === 0) await userEvent.click(element)
        }
    })

    it('without an error if the next click removes it', async () => {
        const errors: string[] = []
        const onError = (event: ErrorEvent) => {
            errors.push(event.message)
            event.preventDefault()
        }
        window.addEventListener('error', onError)
        onTestFinished(() => window.removeEventListener('error', onError))
        const state = mount(
            `<b-tooltip v-if="shown" position="is-auto" label="Text" :triggers="['focus']">
                <button @click="shown = false">Trigger</button></b-tooltip>`,
            { shown: true },
        )
        find('button')!.focus()
        new DialogProgrammatic().confirm({ message: 'Sure?' })
        await opened(part('dialog'))
        await press('Escape')
        await closed(part('dialog'))
        await expect.element(page.getByRole('button', { name: 'Trigger' })).toHaveFocus()
        await userEvent.click(find('button')!)
        await wait()
        expect(state.shown).toBe(false)
        expect(errors).toEqual([])
    })

    it('after an item of the list opened it', async () => {
        mount(
            `<b-autocomplete :data="['alpha', 'beta']" open-on-focus
                @select="$event && $buefy.dialog.confirm({ message: 'Sure?' })" />`,
        )
        await userEvent.click(find('input')!)
        await opened(menu)
        await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}')
        await opened(part('dialog'))
        await press('Escape')
        await closed(part('dialog'))
        await expect.poll(() => document.activeElement).toBe(find('input'))
        await wait()
        expect(find(menu)!.checkVisibility()).toBe(false)
    })
})

it('keeps Tab in a menu with a trap that is the last thing in a modal with one', async () => {
    mount(`<b-modal :model-value="true" trap-focus :can-cancel="false">
        <button id="other">Other</button>
        <b-dropdown trap-focus>
            <template #trigger><button id="trigger">Menu</button></template>
            <b-dropdown-item custom :focusable="false">
                <button id="one">1</button><button id="two">2</button>
            </b-dropdown-item>
        </b-dropdown></b-modal>`)
    await opened('#trigger')
    await userEvent.click(find('#trigger')!)
    await opened('#two')
    find('#one')!.focus()
    for (const [keys, id] of [
        ['{Tab}', 'two'],
        ['{Tab}', 'one'],
        ['{Shift>}{Tab}{/Shift}', 'two'],
    ]) {
        await userEvent.keyboard(keys)
        expect(document.activeElement?.id).toBe(id)
    }
})

it('does not add up listeners while nobody presses anything', async () => {
    const active: unknown[][] = []
    const { addEventListener: add, removeEventListener: remove } = window
    const same = (args: unknown[]) =>
        active.findIndex(([type, listener]) => type === args[0] && listener === args[1])
    vi.spyOn(window, 'addEventListener').mockImplementation((...args: unknown[]) => {
        if (same(args) < 0) active.push(args)
        Reflect.apply(add, window, args)
    })
    vi.spyOn(window, 'removeEventListener').mockImplementation((...args: unknown[]) => {
        const index = same(args)
        if (index >= 0) active.splice(index, 1)
        Reflect.apply(remove, window, args)
    })
    onTestFinished(() => {
        vi.restoreAllMocks()
    })
    const presses = () => active.filter(([type]) => type === 'keypress').length

    const state = mount(
        `<b-modal :model-value="true"><button>Below</button></b-modal>
        <b-modal v-model="open"><button>Above</button></b-modal>`,
        { open: false },
    )
    await opened(part('modal'))
    const isIn = (text: string) =>
        document.activeElement?.closest(part('modal'))?.textContent.includes(text)
    for (let i = 0; i < 4; i++) {
        state.open = true
        await vi.waitUntil(() => isIn('Above'))
        state.open = false
        await vi.waitUntil(() => isIn('Below'))
        expect(presses()).toBe(1)
    }
    await press('Shift')
    expect(presses()).toBe(0)
})
