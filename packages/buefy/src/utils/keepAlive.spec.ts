import { KeepAlive, h, nextTick, reactive } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BAutocomplete from '@components/autocomplete/Autocomplete.vue'
import BDialog from '@components/dialog/Dialog.vue'
import BDropdown from '@components/dropdown/Dropdown.vue'
import BLoading from '@components/loading/Loading.vue'
import BModal from '@components/modal/Modal.vue'
import BSidebar from '@components/sidebar/Sidebar.vue'
import BTaginput from '@components/taginput/Taginput.vue'
import { part } from '../../test-adapters/parts'

// <keep-alive> hides a page without unmounting it, for example when the route changes
describe('Overlays on a page inside of <keep-alive>', () => {
    const state = reactive({ isShown: true, isOpen: true })
    const closed = vi.fn()
    let wrapper: VueWrapper

    const mountPage = async (render: () => ReturnType<typeof h>) => {
        const Page = { render: () => h('div', [render()]) }
        wrapper = mount(
            { render: () => h(KeepAlive, () => (state.isShown ? h(Page) : h('p'))) },
            { attachTo: document.body, global: { stubs: { transition: false } } },
        )
        await nextTick()
    }
    const show = async (isShown: boolean) => {
        state.isShown = isShown
        await nextTick()
    }
    const pressEscape = () => document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape' }))
    const isLocked = () => document.documentElement.classList.contains('is-clipped')
    const isOnPage = (selector: string) => !!document.querySelector(selector)

    beforeEach(() => {
        vi.useFakeTimers()
        Object.assign(state, { isShown: true, isOpen: true })
        closed.mockClear()
    })

    afterEach(() => {
        wrapper.unmount()
        vi.runAllTimers() // transitions
        vi.useRealTimers()
    })

    const modal = () => h(BModal, { modelValue: state.isOpen, onClose: closed })
    const dialog = () => h(BDialog, { message: 'Sure?', onClose: closed })
    const sidebar = () =>
        h(BSidebar, { modelValue: state.isOpen, overlay: true, onClose: closed }, () => 'Menu')

    it.each([
        ['BModal', modal, part('modal')],
        ['BDialog', dialog, part('dialog')],
        ['BSidebar', sidebar, '.b-sidebar'],
    ])('hides and shows an open %s with the page', async (_name, render, selector) => {
        await mountPage(render)
        expect([isOnPage(selector), isLocked()]).toEqual([true, true])

        await show(false)
        expect([isOnPage(selector), isLocked()]).toEqual([false, false])
        pressEscape()
        expect(closed).not.toHaveBeenCalled()

        await show(true)
        expect([isOnPage(selector), isLocked()]).toEqual([true, true])
        pressEscape()
        expect(closed).toHaveBeenCalledTimes(1)

        wrapper.unmount()
        vi.runAllTimers()
        expect([document.body.innerHTML, isLocked()]).toEqual(['', false])
    })

    it.each([
        ['BModal', modal],
        ['BSidebar', sidebar],
    ])('locks the page when %s was opened while hidden', async (_name, render) => {
        state.isOpen = false
        await mountPage(render)
        await show(false)
        state.isOpen = true
        await nextTick()
        expect(isLocked()).toBe(false)
        await show(true)
        expect(isLocked()).toBe(true)
        await show(false)
        state.isOpen = false
        await nextTick()
        await show(true)
        expect(isLocked()).toBe(false)
    })

    it.each([
        ['BModal', modal],
        ['BDialog', dialog],
        ['BSidebar', sidebar],
    ])('removes %s when the app is unmounted while the page is hidden', async (_name, render) => {
        await mountPage(render)
        await show(false)
        wrapper.unmount()
        expect(isLocked()).toBe(false)
        expect(document.body.innerHTML).toBe('')
    })

    it.each([
        ['BModal', modal],
        ['BDialog', dialog],
        ['BSidebar', sidebar],
    ])('leaves nothing behind when %s is removed while the page returns', async (_name, render) => {
        await mountPage(() => (state.isOpen ? render() : h('p')))
        await show(false)
        state.isOpen = false
        await show(true)
        vi.runAllTimers()
        expect(isLocked()).toBe(false)
        expect(document.body.querySelector(`${part('modal')}, .b-sidebar`)).toBeNull()
    })

    describe('BLoading', () => {
        // Vue ignores events of a removed component, but not calls of this prop
        const loading = () => h(BLoading, { modelValue: true, canCancel: true, onCancel: closed })

        it('only closes with Escape while its page is shown', async () => {
            await mountPage(loading)
            await show(false)
            pressEscape()
            expect(closed).not.toHaveBeenCalled()

            await show(true)
            pressEscape()
            expect(closed).toHaveBeenCalledTimes(1)
        })

        it('leaves no listener behind when it is removed while the page returns', async () => {
            await mountPage(() => (state.isOpen ? loading() : h('p')))
            await show(false)
            state.isOpen = false
            await show(true)
            pressEscape()
            expect(closed).not.toHaveBeenCalled()
        })
    })

    it('keeps a sidebar open after the click that opens its page', async () => {
        state.isOpen = false
        await mountPage(sidebar)
        state.isOpen = true
        await nextTick()
        vi.runAllTimers() // transition
        await show(false)
        await show(true)
        // the click arrives at the document after Vue has shown the page
        document.body.click()
        expect(closed).not.toHaveBeenCalled()
        vi.runAllTimers()
        document.body.click()
        expect(closed).toHaveBeenCalledTimes(1)
    })

    it('closes a dropdown', async () => {
        const changed = vi.fn()
        await mountPage(() => h(BDropdown, { appendToBody: true, onActiveChange: changed }))
        await wrapper.get(part('dropdown.trigger')).trigger('click')
        vi.runAllTimers()
        await nextTick()
        expect(changed).toHaveBeenLastCalledWith(true)
        await show(false)
        expect(changed).toHaveBeenLastCalledWith(false)
    })

    it.each([
        ['BAutocomplete', false, BAutocomplete],
        ['BAutocomplete', true, BAutocomplete],
        ['BTaginput', false, BTaginput],
        ['BTaginput', true, BTaginput],
    ])('closes the list of %s, with append-to-body %s', async (_name, appendToBody, component) => {
        const props = { data: ['Vue'], openOnFocus: true, autocomplete: true, appendToBody }
        await mountPage(() => h(component as typeof BTaginput, props))
        const list = document.querySelector<HTMLElement>(part('autocomplete.menu'))!
        await wrapper.get('input').trigger('focus')
        await nextTick()
        expect(list.style.display).toBe('')

        await show(false)
        vi.runAllTimers()
        await nextTick()
        expect(list.style.display).toBe('none')
        await show(true)
        vi.runAllTimers()
        await nextTick()
        expect(list.style.display).toBe('none')
    })

    it('keeps a dropdown closed when the click on it also hides the page', async () => {
        const changed = vi.fn()
        await mountPage(() => h(BDropdown, { onActiveChange: changed }))
        void wrapper.get(part('dropdown.trigger')).trigger('click')
        await show(false)
        vi.runAllTimers()
        await nextTick()
        expect(changed).not.toHaveBeenCalled()
    })
})
