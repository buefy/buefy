import { mount, shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { markRaw, nextTick, reactive, toRefs } from 'vue'

import BDatepicker from '@components/datepicker/Datepicker.vue'
import BDialog from '@components/dialog/Dialog.vue'
import { DialogProgrammatic } from '@components/dialog'
import BDropdown from '@components/dropdown/Dropdown.vue'
import BLoading from '@components/loading/Loading.vue'
import { LoadingProgrammatic } from '@components/loading'
import BModal from '@components/modal/Modal.vue'
import { ModalProgrammatic } from '@components/modal'
import BSidebar from '@components/sidebar/Sidebar.vue'
import BClockpicker from '@components/clockpicker/Clockpicker.vue'
import BTimepicker from '@components/timepicker/Timepicker.vue'

const pressEscape = async () => {
    document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape' }))
    await nextTick()
}

describe('Escape with more than one overlay', () => {
    const wrappers: VueWrapper[] = []

    /** Mounts a page. Its data can be changed from the test. */
    const mountPage = <T extends object>(template: string, data: T, components = {}) => {
        const state = reactive(data) as T
        const wrapper = mount(
            {
                components: { BDialog, BLoading, BModal, BSidebar, ...components },
                template: `<div>${template}</div>`,
                setup: () => ({ state, ...toRefs(state) }),
            },
            { attachTo: document.body, global: { stubs: { transition: false } } },
        )
        wrappers.push(wrapper)
        return state
    }

    beforeEach(() => {
        vi.useFakeTimers()
    })

    afterEach(() => {
        wrappers.splice(0).forEach((wrapper) => wrapper.unmount())
        vi.runAllTimers() // transitions
        vi.useRealTimers()
        document.body.innerHTML = ''
    })

    const kinds = {
        modal: (name: string) => `<b-modal v-model="${name}" />`,
        dialog: (name: string) =>
            `<b-dialog v-if="${name}" v-model="${name}" :can-cancel="['escape']" message="Sure?" />`,
        sidebar: (name: string) => `<b-sidebar v-model="${name}" />`,
        loading: (name: string) => `<b-loading v-model="${name}" can-cancel />`,
    }
    type Kind = keyof typeof kinds
    const names = Object.keys(kinds) as Kind[]
    const pairs = names.flatMap((below) => names.map((above) => [below, above] as const))

    it.each(pairs)('closes the one opened last: a %s, then a %s', async (below, above) => {
        // on both sides, because the order on the page also decides who gets the key press first
        for (const template of [
            kinds[below]('first') + kinds[above]('second'),
            kinds[above]('second') + kinds[below]('first'),
        ]) {
            const state = mountPage(template, { first: false, second: false })
            state.first = true
            await nextTick()
            state.second = true
            await nextTick()

            await pressEscape()
            expect(state).toEqual({ first: true, second: false })
            await pressEscape()
            expect(state).toEqual({ first: false, second: false })
        }
    })

    it.each([
        ['has no way to close', BDropdown, ':can-close="null"'],
        [
            'throws',
            {
                extends: BDropdown,
                computed: {
                    cancelOptions() {
                        throw new Error('extended by an app')
                    },
                },
            },
            '',
        ],
    ])('closes the modal below an open dropdown that %s', async (_name, component, attributes) => {
        const state = mountPage(
            `<b-modal v-model="open"><b-dropdown ref="menu" ${attributes} /></b-modal>`,
            { open: true, menu: null as { isActive: boolean } | null },
            { BDropdown: component },
        )
        // of the dropdown that throws
        const log = vi.spyOn(console, 'error').mockImplementation(() => {})
        const ignore = (event: ErrorEvent) => event.preventDefault()
        window.addEventListener('error', ignore)
        state.menu!.isActive = true
        await nextTick()
        await pressEscape()
        window.removeEventListener('error', ignore)
        log.mockRestore()
        expect(state.open).toBe(false)
    })

    it.each([
        ['modal', '<b-modal v-model="second" :can-cancel="false" />'],
        ['modal that only closes with X', `<b-modal v-model="second" :can-cancel="['x']" />`],
        ['dialog', '<b-dialog v-if="second" :can-cancel="false" message="Sure?" />'],
        ['loading', '<b-loading v-model="second" />'],
    ])('keeps a modal below a %s that can not be canceled', async (_name, template) => {
        const state = mountPage(kinds.modal('first') + template, { first: true, second: false })
        state.second = true
        await nextTick()
        await pressEscape()
        expect(state).toEqual({ first: true, second: true })

        state.second = false
        await nextTick()
        await pressEscape()
        expect(state.first).toBe(false)
    })

    it.each([
        ['static sidebar', '<b-sidebar v-model="second" position="static" overlay />'],
        ['absolute sidebar', '<b-sidebar v-model="second" position="absolute" />'],
        ['permanent sidebar', '<b-sidebar v-model="second" :can-cancel="false" />'],
        ['sidebar with an overlay', '<b-sidebar v-model="second" overlay :can-cancel="false" />'],
        [
            'sidebar that only closes with a click',
            `<b-sidebar v-model="second" overlay :can-cancel="['outside']" />`,
        ],
        ['sidebar without can-cancel', '<b-sidebar v-model="second" :can-cancel="null" />'],
        ['loading in a container', '<b-loading v-model="second" :is-full-page="false" />'],
    ])('closes a modal below a %s, which stays open', async (_name, template) => {
        const state = mountPage(kinds.modal('first') + template, { first: true, second: false })
        state.second = true
        await nextTick()
        await pressEscape()
        expect(state).toEqual({ first: false, second: true })
    })

    it('uses the props at the time of the key press', async () => {
        const state = mountPage(
            '<b-modal v-model="first" /><b-loading v-model="second" :can-cancel="canCancel" />',
            { first: true, second: true, canCancel: false },
        )
        await pressEscape()
        expect(state).toMatchObject({ first: true, second: true })
        state.canCancel = true
        await nextTick()
        await pressEscape()
        expect(state).toMatchObject({ first: true, second: false })
    })

    it('handles closing in any order, and opening again', async () => {
        const state = mountPage(kinds.modal('a') + kinds.modal('b') + kinds.modal('c'), {
            a: true,
            b: true,
            c: true,
        })
        // opened again, so it is the last one now
        state.a = false
        await nextTick()
        state.a = true
        await nextTick()
        // closed below others
        state.b = false
        await nextTick()

        await pressEscape()
        expect(state).toEqual({ a: false, b: false, c: true })
        await pressEscape()
        expect(state.c).toBe(false)
    })

    it('stays with an overlay that the app keeps open', async () => {
        const state = mountPage(
            '<b-modal v-model="first" /><b-modal :model-value="true" @cancel="canceled++" />',
            { first: true, canceled: 0 },
        )
        await pressEscape()
        await pressEscape()
        expect(state).toEqual({ first: true, canceled: 2 })
    })

    it('closes an inner modal first if both are open from the start', async () => {
        const state = mountPage(
            '<b-modal v-model="outer"><b-modal v-model="inner" /></b-modal><b-modal />',
            { outer: true, inner: true },
        )
        await pressEscape()
        expect(state).toEqual({ outer: true, inner: false })
    })

    it('forgets an overlay that is removed while it is open', async () => {
        const state = mountPage(
            '<b-modal v-model="first" /><b-modal v-if="show" model-value :can-cancel="false" />',
            { first: true, show: true },
        )
        await pressEscape()
        expect(state.first).toBe(true)
        state.show = false
        await nextTick()
        await pressEscape()
        expect(state.first).toBe(false)
    })

    // Vue 3.4 then runs beforeUnmount() before mounted() (#4402)
    it.each([
        ['modal', '<b-modal programmatic :can-cancel="false"'],
        ['dialog', '<b-dialog :can-cancel="false" message="Sure?"'],
        ['loading', '<b-loading programmatic'],
    ])('forgets a %s that is removed while it is rendered', async (_name, tag) => {
        const state = mountPage(
            `<b-modal v-model="first" />${tag} v-if="show" @vue:before-mount="show = false" />`,
            { first: true, show: false },
        )
        state.show = true
        await nextTick()
        expect(state.show).toBe(false)
        await pressEscape()
        expect(state.first).toBe(false)
    })

    it('ignores a page that keep-alive hides, and keeps its place in the order', async () => {
        const inner = reactive({ a: true, b: true })
        const page = markRaw({
            components: { BLoading, BModal },
            template: '<div><b-modal v-model="inner.a" /><b-loading v-model="inner.b" /></div>',
            setup: () => ({ inner }),
        })
        const state = mountPage(
            `<b-modal v-model="below" />
            <keep-alive><component :is="show ? page : 'p'" /></keep-alive>
            <b-sidebar v-model="above" />`,
            { below: true, above: false, show: true, page },
        )
        await pressEscape()
        expect(state).toMatchObject({ below: true })

        state.show = false
        await nextTick()
        state.above = true
        await nextTick()
        state.show = true
        await nextTick()
        // opened after the page was hidden
        await pressEscape()
        expect(state).toMatchObject({ below: true, above: false })
        // the loading is still above the modal of its page
        await pressEscape()
        expect(state).toMatchObject({ below: true })

        state.show = false
        await nextTick()
        await pressEscape()
        expect(state).toMatchObject({ below: false })
        expect(inner).toEqual({ a: true, b: true })
    })

    it('includes overlays opened from code, in the order of the calls', async () => {
        const state = mountPage(kinds.modal('first'), { first: true })
        const closed: string[] = []
        // each has its own Vue app
        new DialogProgrammatic().confirm({ message: '1', onCancel: () => closed.push('dialog') })
        new LoadingProgrammatic().open({ canCancel: true, onCancel: () => closed.push('loading') })
        new ModalProgrammatic().open({ content: '3', onCancel: () => closed.push('modal') })
        await nextTick()

        await pressEscape()
        expect(closed).toEqual(['modal'])
        await pressEscape()
        expect(closed).toEqual(['modal', 'loading'])
        await pressEscape()
        expect(closed).toEqual(['modal', 'loading', 'dialog'])
        expect(state.first).toBe(true)
        await pressEscape()
        expect(state.first).toBe(false)
    })

    it('keeps the order of overlays opened in the same tick', async () => {
        const state = mountPage(kinds.modal('first'), { first: false })
        const canceled = vi.fn()
        new ModalProgrammatic().open({ content: 'Text', onCancel: canceled })
        state.first = true // created before the other one, but opened after it
        await nextTick()
        await pressEscape()
        expect(state.first).toBe(false)
        expect(canceled).not.toHaveBeenCalled()
        await pressEscape()
        expect(canceled).toHaveBeenCalledOnce()
    })

    it('leaves a loading in a container out if it was opened from code', async () => {
        const state = mountPage(`${kinds.modal('first')}<div id="box"></div>`, { first: true })
        const loading = new LoadingProgrammatic().open({
            container: document.querySelector<HTMLElement>('#box')!,
        })
        await nextTick()
        await pressEscape()
        expect(state.first).toBe(false)
        loading.close()
    })

    it('keeps open what the app opens when one is canceled', async () => {
        const state = mountPage(
            '<b-modal v-model="first" @cancel="ask" /><b-modal v-model="second" />',
            {
                first: true,
                second: false,
                ask: () => {
                    state.second = true
                },
            },
        ) as { first: boolean; second: boolean }
        await pressEscape()
        expect(state).toMatchObject({ first: false, second: true })
    })

    it('works with two copies of the library', async () => {
        // like the bundles of two components, which both include their own copy
        vi.resetModules()
        const { default: OtherModal } = await import('@components/modal/Modal.vue')
        expect(OtherModal).not.toBe(BModal)
        const state = mountPage(
            '<b-modal v-model="a" /><other-modal v-model="b" /><b-modal v-model="c" />',
            { a: true, b: true, c: true },
            { OtherModal },
        )
        await pressEscape()
        expect(state).toEqual({ a: true, b: true, c: false })
        await pressEscape()
        expect(state).toEqual({ a: true, b: false, c: false })
    })

    it('works for components that extend one, with their own keyPress and cancel', async () => {
        const calls: string[] = []
        const Extended = {
            extends: BModal,
            methods: {
                keyPress(event: KeyboardEvent) {
                    calls.push(event.key)
                    BModal.methods!.keyPress.call(this, event)
                },
                cancel(method: 'escape' | 'x' | 'outside') {
                    calls.push(method)
                    BModal.methods!.cancel.call(this, method)
                },
            },
        }
        const state = mountPage(
            '<extended v-model="first" /><b-modal v-model="second" />',
            { first: true, second: true },
            { Extended },
        )
        await pressEscape()
        expect(state).toEqual({ first: true, second: false })
        expect(calls).toEqual(['Escape'])
        await pressEscape()
        expect(state.first).toBe(false)
        expect(calls).toEqual(['Escape', 'Escape', 'escape'])
    })
})

describe('Escape with a picker (#4709)', () => {
    const pickers = [
        ['BDatepicker', BDatepicker, 'togglePicker'],
        ['BTimepicker', BTimepicker, 'toggle'],
        ['BClockpicker', BClockpicker, 'toggle'],
    ] as const

    // tests of apps do this
    it.each(pickers)('ignores keys in %s with a stubbed dropdown', (_name, picker) => {
        const errors = vi.fn()
        window.addEventListener('error', errors)
        const wrapper = shallowMount(picker as typeof BDatepicker)
        for (const key of ['a', 'Escape']) {
            document.dispatchEvent(new KeyboardEvent('keyup', { key }))
        }
        wrapper.unmount()
        window.removeEventListener('error', errors)
        expect(errors).not.toHaveBeenCalled()
    })

    it.each(pickers)(
        'calls the method of %s that apps can override',
        async (_n, picker, method) => {
            const close = vi.fn()
            const extended = { extends: picker, methods: { [method]: close } }
            const wrapper = mount(extended as unknown as typeof BDatepicker, {
                attachTo: document.body,
            })
            const dropdown = wrapper.findComponent({ name: 'BDropdown' })
            dropdown.vm.isActive = true
            await nextTick()
            // meant for the modal above the picker
            const modal = mount(BModal, { props: { modelValue: true }, attachTo: document.body })
            await pressEscape()
            expect(close).not.toHaveBeenCalled()
            modal.unmount()

            await pressEscape()
            expect(close).toHaveBeenCalledExactlyOnceWith(false)
            // as before, also if the method does nothing
            expect(dropdown.vm.isActive).toBe(false)
            wrapper.unmount()
        },
    )
})

describe('clicks outside of a sidebar', () => {
    afterEach(() => {
        vi.unstubAllGlobals()
        vi.restoreAllMocks()
    })

    it('stops listening when the sidebar is removed', () => {
        const added = vi.spyOn(window, 'addEventListener')
        const removed = vi.spyOn(window, 'removeEventListener')
        const wrapper = mount(BSidebar)
        const listener = added.mock.calls.find(([type]) => type === 'click')
        expect(listener).toBeDefined()
        wrapper.unmount()
        expect(removed).toHaveBeenCalledWith(...listener!)
    })

    it('does nothing when the sidebar is removed after the window is gone', () => {
        const wrapper = mount(BSidebar)
        vi.stubGlobal('window', undefined)
        expect(() => wrapper.unmount()).not.toThrow()
    })
})
