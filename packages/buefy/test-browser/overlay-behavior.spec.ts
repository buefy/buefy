import { page, userEvent } from 'vitest/browser'
import { describe, expect, it, onTestFinished } from 'vitest'
import { markRaw, nextTick, reactive, ref, toRefs, type ComponentCustomProperties } from 'vue'

import { mount } from './mount'
import './short-animations.css'
import { part } from '../test-adapters/parts'

/*
 * What modals, dialogs, sidebars and loading overlays do today, also where that is a known
 * problem. A change that makes one of these tests fail changes what apps see: update the test
 * only if that is intended.
 */

const find = (selector: string) => document.querySelector<HTMLElement>(selector)
const button = (name: string) => page.getByRole('button', { name, exact: true })

const press = (key: string) => userEvent.keyboard(`{${key}}`)
const shiftTab = () => userEvent.tab({ shift: true })
/** Clicks a corner, because the overlay covers the center. */
const clickCorner = (element: Element) => userEvent.click(element, { position: { x: 5, y: 5 } })
const clickBackground = (selector: string) => clickCorner(find(selector)!)

/** Waits until an overlay is open, also its transition. */
const opened = async (selector: string) => {
    await expect.poll(() => find(selector)?.checkVisibility()).toBe(true)
    await expect.poll(() => find('[class*="-enter-active"]')).toBeNull()
}
const closed = (selector: string) =>
    expect.poll(() => find(selector)?.checkVisibility() ?? false).toBe(false)
const expectFocusOnPage = () => expect.poll(() => document.activeElement).toBe(document.body)

const isClipped = () => getComputedStyle(document.documentElement).overflowY === 'hidden'
const isKept = () => getComputedStyle(document.body).position === 'fixed'

type Buefy = ComponentCustomProperties['$buefy']
type Closable = { close: () => void }

/** Mounts a page with a button, which opens an overlay from code. Returns the opened ones. */
const mountOpener = (open: (buefy: Buefy) => unknown, rest = '') => {
    const overlays: Closable[] = []
    mount(`<button @click="open($buefy)">Open</button>${rest}`, {
        open: (buefy: Buefy) => {
            overlays.push(open(buefy) as Closable)
        },
    })
    // a failed test leaves them open, which would block the next one
    onTestFinished(() => overlays.forEach((overlay) => overlay.close()))
    return overlays
}

describe('Modal', () => {
    const template = `<button @click="state.open = true">Open</button>
        <b-modal v-model="state.open" v-bind="state.props" @cancel="state.canceled.push($event)">
            <div class="box"><button>First</button><button>Last</button></div>
        </b-modal>`
    const mountModal = (props = {}, open = false) =>
        mount(template, { open, props, canceled: [] as string[] })

    it.each([
        ['escape', () => press('Escape')],
        ['outside', () => clickBackground(part('modal.background'))],
        ['x', () => button('close').click()],
    ])('closes with %s', async (method, close) => {
        const state = mountModal()
        await button('Open').click()
        await opened(part('modal'))
        await close()
        await closed(part('modal'))
        expect(state.open).toBe(false)
        expect(state.canceled).toEqual([method])
    })

    it('closes from code', async () => {
        const state = mountModal()
        await button('Open').click()
        await opened(part('modal'))
        state.open = false
        await closed(part('modal'))
        expect(state.canceled).toEqual([])
    })

    it('stays open if it can not be canceled', async () => {
        const state = mountModal({ canCancel: false })
        await button('Open').click()
        await opened(part('modal'))
        await press('Escape')
        await clickBackground(part('modal.background'))
        expect(state.open).toBe(true)
        expect(find(part('modal.close'))).toBeNull()
    })

    it('takes the focus, and returns it to the button', async () => {
        mountModal()
        await button('Open').click()
        await expect.poll(() => document.activeElement).toBe(find(part('modal')))
        await opened(part('modal'))
        await press('Escape')
        await closed(part('modal'))
        await expect.element(button('Open')).toHaveFocus()
    })

    it('leaves the focus alone if it is open from the start, or with auto-focus off', async () => {
        mountModal({}, true)
        await opened(part('modal'))
        expect(document.activeElement).toBe(document.body)
        await press('Escape')
        await closed(part('modal'))

        const state = mountModal({ autoFocus: false })
        state.open = true
        await opened(part('modal'))
        expect(document.activeElement).toBe(document.body)
    })

    it('keeps the focus inside in both directions', async () => {
        mountModal({ canCancel: ['escape'] })
        await button('Open').click()
        await opened(part('modal'))
        await userEvent.tab()
        await expect.element(button('First')).toHaveFocus()
        await shiftTab()
        await expect.element(button('Last')).toHaveFocus()
        await userEvent.tab()
        await expect.element(button('First')).toHaveFocus()
    })

    it('keeps the focus inside with Shift+Tab right after it opened', async () => {
        mountModal({ canCancel: ['escape'] })
        await button('Open').click()
        await opened(part('modal'))
        expect(document.activeElement).toBe(find(part('modal')))
        await shiftTab()
        await expect.element(button('Last')).toHaveFocus()
    })

    it('keeps the focus inside while it opens, when the X is hidden', async () => {
        const style = document.createElement('style')
        // long enough to press keys during the transition
        style.textContent = `${part('modal')} { transition-duration: 2s !important }`
        document.head.append(style)
        onTestFinished(() => style.remove())
        mountModal()
        await button('Open').click()
        await expect.poll(() => document.activeElement).toBe(find(part('modal')))
        await shiftTab()
        await expect.element(button('Last')).toHaveFocus()
        await userEvent.tab()
        await expect.element(button('First')).toHaveFocus()
        expect(find(part('modal.close'))!.checkVisibility()).toBe(false)
    })

    it('keeps the focus if it contains nothing else that can take it', async () => {
        mount(
            `<button @click="open = true">Open</button>
            <b-modal v-model="open" :can-cancel="['escape']">Text</b-modal><button>After</button>`,
            { open: false },
        )
        await button('Open').click()
        await opened(part('modal'))
        await userEvent.tab()
        expect(document.activeElement).toBe(find(part('modal')))
        await shiftTab()
        expect(document.activeElement).toBe(find(part('modal')))
    })

    describe('with content that is not a field or a button', () => {
        const mountContent = async (content: string) => {
            mount(
                `<button @click="open = true">Open</button>
                <b-modal v-model="open" :can-cancel="['escape']">${content}</b-modal>`,
                { open: false },
            )
            await button('Open').click()
            await opened(part('modal'))
        }
        const focus = (selector: string) => find(selector)!.focus()
        const getFocused = () => document.activeElement

        const defineTwoFields = () => {
            if (customElements.get('two-fields')) return
            customElements.define(
                'two-fields',
                class extends HTMLElement {
                    constructor() {
                        super()
                        this.attachShadow({ mode: 'open' }).innerHTML = '<input><input>'
                    }
                },
            )
        }

        it('goes backwards through custom elements', async () => {
            defineTwoFields()
            await mountContent(
                '<div v-html="`<two-fields id=a></two-fields><two-fields id=b></two-fields>`" /><button>Save</button>',
            )
            find('#b')!.shadowRoot!.querySelectorAll('input')[1].focus()
            await shiftTab()
            await expect.poll(getFocused).toBe(find('#b'))
            await shiftTab()
            await expect.poll(getFocused).toBe(find('#a'))
        })

        it('goes into a custom element if there is nothing else', async () => {
            defineTwoFields()
            await mountContent('<div v-html="`<two-fields id=a></two-fields>`" />')
            await userEvent.tab()
            await expect.poll(getFocused).toBe(find('#a'))
        })

        it('stops at each summary', async () => {
            await mountContent(`<details><summary id="a">A</summary>Text</details>
                <details><summary id="b">B</summary>Text</details>`)
            await userEvent.tab()
            await expect.poll(getFocused).toBe(find('#a'))
            await shiftTab()
            await expect.poll(getFocused).toBe(find('#b'))
            await shiftTab()
            await expect.poll(getFocused).toBe(find('#a'))
        })

        it('skips a disabled fieldset at the end', async () => {
            await mountContent(`<button id="a">A</button><button id="b">B</button>
                <fieldset disabled><button>C</button></fieldset>`)
            await shiftTab()
            await expect.poll(getFocused).toBe(find('#b'))
            await userEvent.tab()
            await expect.poll(getFocused).toBe(find('#a'))
        })

        it('goes to long text, to scroll it with the keyboard', async () => {
            await mountContent(
                '<div style="height: 100px; overflow: auto"><p style="height: 500px">Text</p></div>',
            )
            const event = new KeyboardEvent('keydown', {
                key: 'Tab',
                bubbles: true,
                cancelable: true,
            })
            expect(find(part('modal'))!.dispatchEvent(event)).toBe(true)
        })

        it('stays inside with Shift+Tab from a title', async () => {
            await mountContent('<h1 id="title" tabindex="-1">Title</h1><button id="a">A</button>')
            focus('#title')
            await shiftTab()
            await expect.poll(getFocused).toBe(find('#a'))
        })
    })

    it('lets the focus out without a trap', async () => {
        mountModal({ canCancel: ['escape'], trapFocus: false })
        await button('Open').click()
        await opened(part('modal'))
        await shiftTab()
        await expect.element(button('Open')).toHaveFocus()
        await userEvent.tab()
        await expect.element(button('First')).toHaveFocus()
        await shiftTab()
        await expect.element(button('Open')).toHaveFocus()
    })

    it('opens from code in the body, and is removed after closing', async () => {
        const canceled: string[] = []
        const modals = mountOpener(({ modal }) =>
            modal.open({ content: 'Text', onCancel: (method) => canceled.push(method) }),
        )
        await button('Open').click()
        await opened(part('modal'))
        expect(find(part('modal'))!.parentElement).toBe(document.body)
        expect(document.activeElement).toBe(find(part('modal')))
        await press('Escape')
        await expect.poll(() => find(part('modal'))).toBeNull()
        await expect.element(button('Open')).toHaveFocus()
        expect(canceled).toEqual(['escape'])

        await button('Open').click()
        await opened(part('modal'))
        modals[1].close()
        await expect.poll(() => find(part('modal'))).toBeNull()
        expect(canceled).toEqual(['escape'])
    })
})

describe('Dialog', () => {
    /** Opens a dialog from code, and returns what it called. */
    const openDialog = async (
        props: Parameters<Buefy['dialog']['confirm']>[0] = {},
        kind: 'alert' | 'confirm' | 'prompt' = 'confirm',
    ) => {
        const calls: string[] = []
        const dialogs = mountOpener(({ dialog }) =>
            dialog[kind]({
                message: 'Sure?',
                onConfirm: () => calls.push('confirm'),
                onCancel: (method) => calls.push(method),
                ...props,
            }),
        )
        await button('Open').click()
        await opened(part('dialog'))
        return { calls, close: () => dialogs[0].close() }
    }
    const removed = () => expect.poll(() => find(part('dialog'))).toBeNull()

    it.each([
        ['escape', () => press('Escape')],
        ['outside', () => clickBackground(part('dialog.background'))],
        ['button', () => button('Cancel').click()],
        ['confirm', () => button('OK').click()],
    ])('closes with %s', async (call, close) => {
        const { calls } = await openDialog()
        expect(find(part('dialog'))!.parentElement).toBe(document.body)
        await close()
        await removed()
        expect(calls).toEqual([call])
    })

    it('closes from code', async () => {
        const { calls, close } = await openDialog()
        close()
        await removed()
        expect(calls).toEqual([])
    })

    it('stays open as an alert, until it is confirmed', async () => {
        const { calls } = await openDialog({}, 'alert')
        await press('Escape')
        await clickBackground(part('dialog.background'))
        expect(calls).toEqual([])
        await button('OK').click()
        await removed()
        expect(calls).toEqual(['confirm'])
    })

    it.each([
        ['background', () => clickBackground(part('dialog.background'))],
        ['text', () => page.getByText('Sure?').click()],
    ])('keeps the focus inside with a click on the %s', async (_name, click) => {
        await openDialog({ canCancel: ['button'] })
        await expect.element(button('OK')).toHaveFocus()
        await click()
        expect(document.activeElement).toBe(find(part('dialog')))
        await shiftTab()
        await expect.element(button('OK')).toHaveFocus()
        await click()
        await userEvent.tab()
        await expect.element(button('Cancel')).toHaveFocus()
        await button('OK').click()
        await removed()
    })

    it('lets the focus out without a trap', async () => {
        await openDialog({ trapFocus: false }, 'alert')
        await clickBackground(part('dialog.background'))
        await expectFocusOnPage()
        ;(button('OK').element() as HTMLElement).focus()
        await shiftTab()
        await expect.element(button('Open')).toHaveFocus()
        await button('OK').click()
        await removed()
    })

    it('focuses the confirm button, and returns the focus', async () => {
        await openDialog()
        await expect.element(button('OK')).toHaveFocus()
        await press('Escape')
        await removed()
        await expect.element(button('Open')).toHaveFocus()
    })

    it('can focus the cancel button', async () => {
        await openDialog({ focusOn: 'cancel' })
        await expect.element(button('Cancel')).toHaveFocus()
        await press('Escape')
        await removed()
    })

    it('focuses the field of a prompt', async () => {
        await openDialog({}, 'prompt')
        await expect.element(page.getByRole('textbox')).toHaveFocus()
        await press('Escape')
        await removed()
    })

    it('keeps the focus inside in both directions', async () => {
        await openDialog()
        await userEvent.tab()
        await expect.element(button('Cancel')).toHaveFocus()
        await shiftTab()
        await expect.element(button('OK')).toHaveFocus()
        await press('Escape')
        await removed()
    })
})

describe('Sidebar', () => {
    const template = `<button @click="state.open = true">Open</button>
        <b-sidebar v-model="state.open" v-bind="state.props" @cancel="state.canceled.push($event)">
            <button>First</button><button>Last</button>
        </b-sidebar>
        <p style="margin: 300px 0 0 600px">Outside</p>`
    const mountSidebar = async (props = {}) => {
        const state = mount(template, { open: false, props, canceled: [] as string[] })
        await button('Open').click()
        await opened(part('sidebar.content'))
        return state
    }

    it.each([
        ['Escape', 'escape', {}, () => press('Escape')],
        ['a click outside', 'outside', {}, () => page.getByText('Outside').click()],
        [
            'a click on the overlay',
            'outside',
            { overlay: true, right: true },
            () => clickBackground(part('sidebar.background')),
        ],
        // it has no method of its own
        [
            'the close button',
            'outside',
            { fullwidth: true, fullheight: true },
            () => button('Close').click(),
        ],
    ])('closes with %s', async (_name, method, props, close) => {
        const state = await mountSidebar(props)
        expect(find('.b-sidebar')!.parentElement).toBe(document.body)
        await close()
        await closed(part('sidebar.content'))
        expect(state.open).toBe(false)
        expect(state.canceled).toEqual([method])
    })

    it('closes from code', async () => {
        const state = await mountSidebar()
        state.open = false
        await closed(part('sidebar.content'))
        expect(state.canceled).toEqual([])
    })

    it.each([{ canCancel: false }, { position: 'static' }])('stays open with %o', async (props) => {
        const state = await mountSidebar(props)
        await press('Escape')
        await page.getByText('Outside').click()
        expect(state.open).toBe(true)
        expect(state.canceled).toEqual([])
    })

    it('does not take or keep the focus, but returns it', async () => {
        const state = mount(template, { open: false, props: { overlay: true }, canceled: [] })
        const trigger = button('Open')
        ;(trigger.element() as HTMLElement).focus()
        await press('Enter')
        await opened(part('sidebar.content'))
        expect(state.open).toBe(true)
        await expect.element(trigger).toHaveFocus()
        // it is at the end of the page
        await userEvent.tab()
        await expect.element(button('First')).toHaveFocus()
        await shiftTab()
        await expect.element(trigger).toHaveFocus()
        await userEvent.tab()
        await press('Escape')
        await closed(part('sidebar.content'))
        await expect.element(trigger).toHaveFocus()
    })
})

describe('Loading', () => {
    const template = `<input aria-label="Name">
        <b-loading v-model="state.open" :can-cancel="state.canCancel" />`

    it.each([
        ['Escape', () => press('Escape')],
        ['a click', () => clickBackground(part('loading.background'))],
    ])('closes with %s only if it can be canceled', async (_name, close) => {
        const state = mount(template, { open: true, canCancel: false })
        await opened(part('loading'))
        await close()
        expect(state.open).toBe(true)
        state.canCancel = true
        await nextTick()
        await close()
        expect(state.open).toBe(false)
        await closed(part('loading'))
    })

    it('does not take or keep the focus, or lock the page', async () => {
        const state = mount(template, { open: false, canCancel: false })
        const name = page.getByLabelText('Name')
        await name.click()
        state.open = true
        await opened(part('loading'))
        await expect.element(name).toHaveFocus()
        // the page can still be used with the keyboard
        await userEvent.keyboard('Ada')
        await expect.element(name).toHaveValue('Ada')
        expect(isClipped()).toBe(false)
        expect(isKept()).toBe(false)
        state.open = false
        await closed(part('loading'))
        await expect.element(name).toHaveFocus()
    })

    it('opens from code in the body or a container, and is removed after closing', async () => {
        let canceled = 0
        const loadings = mountOpener(({ loading }) => {
            loading.open({ canCancel: true, onCancel: () => canceled++ })
            return loading.open({ container: find('#container')! })
        }, '<div id="container" style="position: relative; height: 100px"></div>')
        await button('Open').click()
        await opened(`body > ${part('loading')}`)
        await opened(`#container > ${part('loading')}`)
        await press('Escape')
        await expect.poll(() => find(`body > ${part('loading')}`)).toBeNull()
        expect(canceled).toBe(1)
        expect(find(`#container > ${part('loading')}`)).not.toBeNull()
        loadings[0].close()
        await expect.poll(() => find(part('loading'))).toBeNull()
    })
})

describe('scroll lock', () => {
    const cases = [
        [
            'a modal',
            part('modal'),
            '<b-modal v-model="state.open" :scroll="state.scroll">Text</b-modal>',
        ],
        [
            'a dialog',
            part('dialog'),
            '<b-dialog v-if="state.open" v-model="state.open" :scroll="state.scroll" message="Text" />',
        ],
        [
            'a sidebar with an overlay',
            part('sidebar.content'),
            '<b-sidebar v-model="state.open" :scroll="state.scroll" overlay>Text</b-sidebar>',
        ],
    ]
    const mountTall = (template: string, data: { open: boolean; scroll: string }) => {
        const state = mount(`${template}<div style="height: 3000px"></div>`, data)
        window.scrollTo(0, 500)
        expect(window.scrollY).toBe(500)
        return state
    }

    it.each(cases)('clips the page while %s is open', async (_name, selector, template) => {
        const state = mountTall(template, { open: false, scroll: 'clip' })
        expect(isClipped()).toBe(false)
        state.open = true
        await opened(selector)
        expect(isClipped()).toBe(true)
        expect(isKept()).toBe(false)
        await press('Escape')
        await closed(selector)
        expect(isClipped()).toBe(false)
        expect(window.scrollY).toBe(500)
    })

    it.each(cases)(
        'keeps the page in place while %s is open',
        async (_name, selector, template) => {
            const state = mountTall(template, { open: false, scroll: 'keep' })
            state.open = true
            await opened(selector)
            expect(isKept()).toBe(true)
            expect(isClipped()).toBe(false)
            expect(document.body.getBoundingClientRect().top).toBe(-500)
            await press('Escape')
            await closed(selector)
            expect(isKept()).toBe(false)
            expect(window.scrollY).toBe(500)
        },
    )

    it('does not lock the page for a sidebar without an overlay', async () => {
        const state = mountTall('<b-sidebar v-model="state.open">Text</b-sidebar>', {
            open: false,
            scroll: '',
        })
        state.open = true
        await opened(part('sidebar.content'))
        expect(isClipped()).toBe(false)
        expect(isKept()).toBe(false)
    })
})

describe('two overlays', () => {
    const modalAndMore = (other: string, open = { first: true, second: true }) =>
        mount(
            `<b-modal v-model="first" custom-class="is-first">Below</b-modal>
            ${other}`,
            open,
        )
    const second = '<b-modal v-model="second" custom-class="is-second">Above</b-modal>'

    it.each([
        ['modals', '.is-second', second],
        [
            'a modal and a sidebar',
            part('sidebar.content'),
            '<b-sidebar v-model="second" overlay>Above</b-sidebar>',
        ],
        ['a modal and a loading', part('loading'), '<b-loading v-model="second" can-cancel />'],
    ])('closes one with each Escape: %s', async (_name, selector, template) => {
        const state = modalAndMore(template)
        await opened('.is-first')
        await opened(selector)
        await press('Escape')
        expect(state).toEqual({ first: true, second: false })
        await closed(selector)
        await press('Escape')
        expect(state).toEqual({ first: false, second: false })
        await closed('.is-first')
    })

    // Vue updates the page between two listeners of a real key press, but not of a simulated one.
    // The modal that was opened first is the second one to get the key press here.
    it('closes only the one that was opened last, if it comes first on the page', async () => {
        const state = modalAndMore(second, { first: false, second: true })
        await opened('.is-second')
        state.first = true
        await opened('.is-first')
        await press('Escape')
        await closed('.is-first')
        expect(state).toEqual({ first: false, second: true })
        await press('Escape')
        expect(state).toEqual({ first: false, second: false })
        await closed('.is-second')
    })

    it('keeps a modal below a dialog that can not be canceled', async () => {
        const state = mount(
            `<b-modal v-model="open"><button @click="$buefy.dialog.alert('Sure?')">Ask</button></b-modal>`,
            { open: true },
        )
        await button('Ask').click()
        await opened(part('dialog'))
        await press('Escape')
        expect(state.open).toBe(true)
        expect(find(part('dialog'))).not.toBeNull()
        await button('OK').click()
        await expect.poll(() => find(part('dialog'))).toBeNull()
        expect(isClipped()).toBe(true)
        await press('Escape')
        expect(state.open).toBe(false)
        await expect.poll(() => find(part('modal'))).toBeNull()
        expect(isClipped()).toBe(false)
    })

    // jsdom has no checkVisibility()
    it('closes a modal while a loading waits in a tab that is not shown', async () => {
        const state = mount(
            `<b-tabs v-model="tab">
                <b-tab-item label="One">One</b-tab-item>
                <b-tab-item label="Two"><b-loading v-model="busy" /></b-tab-item>
            </b-tabs>
            <b-modal v-model="open">Above</b-modal>`,
            { tab: 0, busy: false, open: true },
        )
        await opened(part('modal'))
        state.busy = true
        await nextTick()
        expect(find(part('loading'))!.checkVisibility()).toBe(false)
        await press('Escape')
        expect(state.open).toBe(false)
        await closed(part('modal'))

        // it counts as soon as the tab is shown
        state.tab = 1
        await opened(part('loading'))
        state.open = true
        await opened(part('modal'))
        state.busy = false
        await nextTick()
        state.busy = true
        await opened(part('loading'))
        await press('Escape')
        expect(state.open).toBe(true)
    })

    it('closes a modal while a loading starts on a page that keep-alive hides', async () => {
        const busy = ref(false)
        const page = markRaw({
            template: '<div><b-loading v-if="busy" model-value /></div>',
            setup: () => ({ busy }),
        })
        const state = mount(
            `<keep-alive><component :is="show ? page : 'p'" /></keep-alive>
            <b-modal v-model="open">Above</b-modal>`,
            { show: true, open: true, page },
        )
        await opened(part('modal'))
        state.show = false
        await nextTick()
        busy.value = true // Vue doesn't tell the new loading that its page is hidden
        await nextTick()
        await press('Escape')
        expect(state.open).toBe(false)
        await closed(part('modal'))
    })

    it('closes a modal while another one is open inside of a closed one', async () => {
        const state = mount(
            `<b-modal v-model="open" custom-class="is-first">Below</b-modal>
            <b-modal v-model="outer" :destroy-on-hide="false" custom-class="is-outer">
                <b-modal model-value :can-cancel="false" custom-class="is-inner">Inner</b-modal>
            </b-modal>`,
            { open: true, outer: false },
        )
        await opened('.is-first')
        state.outer = true
        await opened('.is-inner')
        await press('Escape')
        expect(state).toEqual({ open: true, outer: true })
        state.outer = false
        await closed('.is-outer')
        await press('Escape')
        expect(state.open).toBe(false)
    })

    it('counts a modal while it opens, and not while it closes', async () => {
        const style = document.createElement('style')
        // long enough to press a key during the transition
        style.textContent = '.is-second { transition-duration: 500ms !important }'
        document.head.append(style)
        onTestFinished(() => style.remove())
        const state = modalAndMore(second, { first: true, second: false })
        await opened('.is-first')
        state.second = true
        await expect.poll(() => find('.is-second[class*="-enter-active"]')).not.toBeNull()
        await press('Escape')
        expect(state).toEqual({ first: true, second: false })
        await expect.poll(() => find('.is-second[class*="-leave-active"]')).not.toBeNull()
        await press('Escape')
        expect(state).toEqual({ first: false, second: false })
        await closed('.is-first')
    })

    it('closes only the modal on top with a click outside, and then unlocks the page', async () => {
        const state = modalAndMore(second)
        await opened('.is-second')
        expect(isClipped()).toBe(true)
        await clickBackground(`.is-second ${part('modal.background')}`)
        await closed('.is-second')
        expect(state).toEqual({ first: true, second: false })
        expect(isClipped()).toBe(true)
        await clickBackground(`.is-first ${part('modal.background')}`)
        await closed('.is-first')
        expect(isClipped()).toBe(false)
    })

    const sidebarAnd = (above: string) =>
        mount(
            `<b-sidebar v-model="first">Below</b-sidebar>${above}
            <p style="margin: 300px 0 0 600px">Outside</p>`,
            { first: true, second: false },
        )

    it.each([
        ['its content', '', () => page.getByText('Above').click(), true],
        ['its background', '', () => clickBackground(part('modal.background')), false],
        ['its X', '', () => button('close').click(), false],
        // the modal is gone before the click reaches the document
        ['its X, without a transition', 'animation=""', () => button('close').click(), false],
    ])(
        'keeps a sidebar below a modal open with a click on %s',
        async (_name, attrs, click, open) => {
            const state = sidebarAnd(
                `<b-modal v-model="second" ${attrs}><div class="box">Above</div></b-modal>`,
            )
            await opened(part('sidebar.content'))
            state.second = true
            await opened(part('modal'))
            await click()
            expect(state).toEqual({ first: true, second: open })
            state.second = false
            await closed(part('modal'))
            await page.getByText('Outside').click()
            expect(state.first).toBe(false)
        },
    )

    it('keeps a sidebar below a dialog from code open', async () => {
        const state = mount(
            `<b-sidebar v-model="open">
                <button @click="$buefy.dialog.confirm({ message: 'Sure?' })">Ask</button>
            </b-sidebar>`,
            { open: true },
        )
        await opened(part('sidebar.content'))
        await button('Ask').click()
        await opened(part('dialog'))
        await button('OK').click()
        await expect.poll(() => find(part('dialog'))).toBeNull()
        expect(state.open).toBe(true)
        await expect.element(button('Ask')).toHaveFocus()
    })

    it.each(['', 'append-to-body'])(
        'keeps a sidebar below a modal open with a click in its menu: %s',
        async (attrs) => {
            const state = sidebarAnd(
                `<b-modal v-model="second">
                    <b-dropdown ${attrs}>
                        <template #trigger><button>Menu</button></template>
                        <b-dropdown-item id="item">Item</b-dropdown-item>
                    </b-dropdown>
                </b-modal>`,
            )
            await opened(part('sidebar.content'))
            state.second = true
            await opened(part('modal'))
            await button('Menu').click()
            await opened('#item')
            await userEvent.click(find('#item')!)
            await closed('#item')
            expect(state).toEqual({ first: true, second: true })
        },
    )

    it('keeps a sidebar below another sidebar open', async () => {
        const state = sidebarAnd('<b-sidebar v-model="second" right>Above</b-sidebar>')
        await opened(part('sidebar.content'))
        state.second = true
        await expect.element(page.getByText('Above')).toBeVisible()
        await expect.poll(() => find('[class*="-enter-active"]')).toBeNull()
        await page.getByText('Above').click()
        expect(state).toEqual({ first: true, second: true })
        // the first one is not above the second
        await page.getByText('Below').click()
        expect(state).toEqual({ first: true, second: false })
    })

    // both are part of the page, and not above it
    it.each([
        [
            'a static sidebar',
            '<div style="margin-left: 600px"><b-sidebar v-model="second" position="static">Part</b-sidebar></div>',
        ],
        [
            'a loading in a part of the page',
            `<div style="position: relative; margin-left: 600px; height: 100px">
                <b-loading v-model="second" :is-full-page="false">Part</b-loading>
            </div>`,
        ],
    ])('closes a sidebar with a click on %s that opened later', async (_name, template) => {
        const state = sidebarAnd(template)
        await opened(part('sidebar.content', 'position:fixed'))
        state.second = true
        await expect.element(page.getByText('Part')).toBeVisible()
        await expect.poll(() => find('[class*="-enter-active"]')).toBeNull()
        await page.getByText('Part').click()
        expect(state).toEqual({ first: false, second: true })
    })

    it('closes a sidebar with a click in a modal that opened before it', async () => {
        const state = mount(
            `<b-modal v-model="first"><div class="box">Below</div></b-modal>
            <b-sidebar v-model="second">Above</b-sidebar>`,
            { first: true, second: false },
        )
        await opened(part('modal'))
        state.second = true
        await opened(part('sidebar.content'))
        await page.getByText('Below').click()
        expect(state).toEqual({ first: true, second: false })
    })

    it('opens a modal from code in a modal, and returns the focus to the first', async () => {
        const state = mount(
            `<b-modal v-model="open" custom-class="is-first">
                <button @click="$buefy.modal.open({ content: 'Above', customClass: 'is-second' })">More</button>
            </b-modal>`,
            { open: true },
        )
        await button('More').click()
        await opened('.is-second')
        expect(document.activeElement).toBe(find('.is-second'))
        await clickBackground(`.is-second ${part('modal.background')}`)
        await expect.poll(() => find('.is-second')).toBeNull()
        await expect.element(button('More')).toHaveFocus()
        expect(state.open).toBe(true)
        expect(isClipped()).toBe(true)
    })
})

describe('a page in keep-alive', () => {
    it.each([
        ['modal', part('modal'), '<b-modal v-model="state.open">Text</b-modal>'],
        [
            'sidebar',
            part('sidebar.content'),
            '<b-sidebar v-model="state.open" overlay>Text</b-sidebar>',
        ],
    ])('hides its %s and unlocks the page, until it returns', async (_name, selector, template) => {
        const state = mount(
            `<keep-alive><component :is="state.show ? state.page : 'p'" /></keep-alive>`,
            { show: true, open: true, page: null as unknown },
        )
        const { open } = toRefs(state)
        state.page = markRaw({ template, setup: () => ({ state: reactive({ open }) }) })
        await opened(selector)
        expect(isClipped()).toBe(true)

        state.show = false
        await expect.poll(() => find(selector)).toBeNull()
        expect(isClipped()).toBe(false)
        await press('Escape')
        expect(state.open).toBe(true)

        state.show = true
        await opened(selector)
        expect(isClipped()).toBe(true)
        await press('Escape')
        await closed(selector)
        expect(isClipped()).toBe(false)
    })
})
