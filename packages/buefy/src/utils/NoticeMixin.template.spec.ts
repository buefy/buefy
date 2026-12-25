import { createSSRApp, createVNode, nextTick, ref } from 'vue'
import type { Component } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BSnackbar } from '@components/snackbar'
import { BToast } from '@components/toast'

// Regression tests for #4501: a notice used in a template left Vue's place in
// the template when it moved to the `.notices` container
describe.each([
    ['BToast', BToast as Component, '.toast'],
    ['BSnackbar', BSnackbar as Component, '.snackbar'],
])('%s in a template', (_, notice, selector) => {
    let wrapper: VueWrapper | undefined

    const render = (template: string, data: Record<string, unknown> = {}) => {
        wrapper = mount(
            { components: { Notice: notice }, props: Object.keys(data), template },
            { props: data, attachTo: document.body, global: { stubs: { transition: false } } },
        )
        return wrapper
    }
    const shown = () =>
        Array.from(document.querySelectorAll(`.notices > ${selector}`)).map((el) =>
            el.textContent!.replace('OK', '').trim(),
        )

    beforeEach(() => {
        vi.useFakeTimers()
    })

    afterEach(() => {
        wrapper?.unmount()
        wrapper = undefined
        vi.useRealTimers()
        vi.restoreAllMocks()
        document.body.innerHTML = ''
    })

    it('shows again each time v-if turns true', async () => {
        const w = render('<div><Notice v-if="open" indefinite>Hi</Notice></div>', { open: false })
        for (let i = 0; i < 3; i++) {
            await w.setProps({ open: true })
            expect(shown()).toEqual(['Hi'])
            await w.setProps({ open: false })
            expect(shown()).toEqual([])
        }
    })

    it('shows again after closing itself', async () => {
        const open = ref(true)
        wrapper = mount(
            {
                components: { Notice: notice },
                setup: () => ({ open }),
                template:
                    '<div><Notice v-if="open" :duration="1000" @close="open = false">Hi</Notice></div>',
            },
            { attachTo: document.body, global: { stubs: { transition: false } } },
        )
        for (let i = 0; i < 3; i++) {
            expect(shown()).toEqual(['Hi'])
            vi.advanceTimersByTime(1000)
            await nextTick()
            vi.advanceTimersByTime(150)
            expect(shown()).toEqual([])
            expect(document.querySelectorAll('.notices')).toHaveLength(0)
            open.value = true
            await nextTick()
        }
    })

    it('keeps siblings in place', async () => {
        const w = render(
            '<div><i v-if="before" /><Notice v-if="open" indefinite>Hi</Notice><b v-if="after" /></div>',
            { before: false, open: true, after: false },
        )
        const tags = () => Array.from((w.element as Element).children).map((el) => el.tagName)
        await w.setProps({ before: true, after: true })
        expect(tags()).toEqual(['I', 'B'])
        await w.setProps({ before: false, open: false })
        await w.setProps({ before: true, open: true })
        expect(tags()).toEqual(['I', 'B'])
        expect(shown()).toEqual(['Hi'])
    })

    it('puts the newest notice first and closes the ones a queued notice replaces', async () => {
        const w = render(
            `<div>
                <Notice v-if="a" indefinite :queue="false">a</Notice>
                <Notice v-if="b" indefinite :queue="false">b</Notice>
                <Notice v-if="c" indefinite :queue="true">c</Notice>
            </div>`,
            { a: true, b: false, c: false },
        )
        await w.setProps({ b: true })
        expect(shown()).toEqual(['b', 'a'])
        await w.setProps({ c: true })
        expect(shown()).toEqual(['c'])
    })

    // the parent element takes the notice's place in the template with it, but the
    // notice is in the container by then
    it('still closes after the element around it is removed', async () => {
        const w = render('<div><div v-if="open"><Notice :duration="1000">Hi</Notice></div></div>', {
            open: true,
        })
        await w.setProps({ open: false })
        expect(shown()).toEqual(['Hi'])
        vi.advanceTimersByTime(1150)
        expect(shown()).toEqual([])
    })

    it('is still replaced by a queued notice after the element around it is removed', async () => {
        const w = render(
            '<div><div v-if="open"><Notice indefinite>Hi</Notice></div><Notice v-else indefinite queue>new</Notice></div>',
            { open: true },
        )
        await w.setProps({ open: false })
        expect(shown()).toEqual(['new'])
    })

    it('puts attributes, listeners and scoped styles on the notice', () => {
        const onFocus = vi.fn()
        wrapper = mount(
            {
                __scopeId: 'data-v-parent',
                render: () =>
                    createVNode('div', null, [
                        createVNode(notice, {
                            indefinite: true,
                            class: 'mine',
                            style: 'color: red',
                            'data-test': 'x',
                            onFocus,
                        }),
                    ]),
            } as Component,
            { attachTo: document.body, global: { stubs: { transition: false } } },
        )
        const el = document.querySelector(selector) as HTMLElement
        expect(el.classList.contains('mine')).toBe(true)
        expect(el.style.color).toBe('red')
        expect(el.dataset.test).toBe('x')
        expect(el.hasAttribute('data-v-parent')).toBe(true)
        el.dispatchEvent(new Event('focus'))
        expect(onFocus).toHaveBeenCalledTimes(1)
    })

    it('hydrates and can be shown again', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const error = vi.spyOn(console, 'error').mockImplementation(() => {})
        const open = ref(true)
        const App = {
            components: { Notice: notice },
            setup: () => ({ open }),
            template: '<div><Notice v-if="open" indefinite>Hi</Notice><b /></div>',
        }
        const host = document.createElement('div')
        host.innerHTML = await renderToString(createSSRApp(App))
        document.body.appendChild(host)
        const app = createSSRApp(App)
        app.mount(host)
        expect(shown()).toEqual(['Hi'])
        open.value = false
        await nextTick()
        open.value = true
        await nextTick()
        expect(shown()).toEqual(['Hi'])
        expect(warn).not.toHaveBeenCalled()
        expect(error).not.toHaveBeenCalled()
        app.unmount()
    })
})
