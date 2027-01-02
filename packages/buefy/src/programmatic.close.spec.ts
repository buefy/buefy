import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, reactive } from 'vue'
import type { ComponentPublicInstance } from 'vue'

import {
    BLoading,
    BModal,
    BSnackbar,
    DialogProgrammatic,
    LoadingProgrammatic,
    ModalProgrammatic,
    NotificationProgrammatic,
    SnackbarProgrammatic,
    ToastProgrammatic,
} from './index'
import { part } from '../test-adapters/parts'

type Open = (options: Record<string, unknown>) => { close: () => void }

const open = {
    dialog: (options) => new DialogProgrammatic().confirm(options) as ReturnType<Open>,
    loading: (options) => new LoadingProgrammatic().open(options),
    modal: (options) => new ModalProgrammatic().open(options),
    notification: (options) => new NotificationProgrammatic().open(options),
    snackbar: (options) => new SnackbarProgrammatic().open(options),
    toast: (options) => new ToastProgrammatic().open(options),
} satisfies Record<string, Open>
type Name = keyof typeof open

const selectors: Record<Name, string> = {
    dialog: part('dialog'),
    loading: part('loading'),
    modal: part('modal'),
    notification: part('notification'),
    snackbar: part('snackbar'),
    toast: part('toast'),
}

const click = (selector: string) => document.querySelector<HTMLElement>(selector)!.click()
const pressEscape = () =>
    document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape', bubbles: true }))
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms)

/** What can close each of them first, apart from the app. */
const otherWays: [Name, string, () => unknown][] = [
    ['dialog', 'Escape', pressEscape],
    ['dialog', 'the cancel button', () => click(part('dialog.button'))],
    ['dialog', 'the confirm button', () => click(`${part('dialog.button')}:last-child`)],
    ['loading', 'Escape', pressEscape],
    ['loading', 'a click', () => click(part('loading.background'))],
    ['modal', 'Escape', pressEscape],
    ['modal', 'the X', () => click(part('modal.close'))],
    ['notification', 'its duration', () => wait(1000)],
    ['notification', 'the X', () => click(part('notification.close'))],
    ['snackbar', 'its duration', () => wait(1000)],
    ['snackbar', 'its button', () => click(part('snackbar.button'))],
    ['toast', 'its duration', () => wait(1000)],
]

describe('closing what was opened from code', () => {
    beforeEach(() => {
        vi.useFakeTimers()
    })

    afterEach(async () => {
        await vi.runAllTimersAsync()
        vi.useRealTimers()
        vi.restoreAllMocks()
        document.body.innerHTML = ''
    })

    const setup = async (name: Name, options: Record<string, unknown> = {}) => {
        const closed = vi.fn()
        const canceled = vi.fn()
        const instance = open[name]({
            [name === 'modal' ? 'content' : 'message']: 'Text',
            canCancel: true,
            duration: 1000,
            // a dialog has no `onClose`
            [name === 'dialog' ? 'onUpdate:modelValue' : 'onClose']: closed,
            onCancel: canceled,
            ...options,
        })
        await wait(20)
        expect(document.querySelectorAll(selectors[name])).toHaveLength(1)
        return { instance, closed, canceled }
    }

    describe.each(Object.keys(open) as Name[])('%s', (name) => {
        it.each([0, 50, 1300])('does nothing the second time, after %i ms', async (delay) => {
            const { instance, closed, canceled } = await setup(name)
            instance.close()
            const calls = canceled.mock.calls.length
            if (delay) await wait(delay)
            instance.close()
            await wait(2000)
            instance.close()
            expect(closed).toHaveBeenCalledTimes(1)
            // loading calls it for every way of closing
            expect(canceled).toHaveBeenCalledTimes(calls)
            expect(document.querySelector(selectors[name])).toBeNull()
        })

        it('closes if it was opened and closed while a page is mounted', async () => {
            // Vue then calls `mounted()` of the opened component after `close()`
            const closed = vi.fn()
            let isUnmounted = () => false
            const page = mount({
                render: () => h('p'),
                mounted() {
                    const instance = open[name]({ message: 'Text', onClose: closed })
                    isUnmounted = () =>
                        (instance as unknown as ComponentPublicInstance).$.isUnmounted
                    instance.close()
                    void nextTick(() => instance.close())
                },
            })
            await wait(2000)
            expect(document.querySelector(selectors[name])).toBeNull()
            expect(closed).toHaveBeenCalledTimes(name === 'dialog' ? 0 : 1)
            expect(isUnmounted()).toBe(true)
            page.unmount()
        })
    })

    describe.each(otherWays)('%s closed by %s', (name, _, close) => {
        it.each([0, 50, 1300])('ignores close() after %i ms', async (delay) => {
            const { instance, closed, canceled } = await setup(name)
            await close()
            await nextTick()
            const calls = canceled.mock.calls.length
            expect(closed).toHaveBeenCalledTimes(1)
            if (delay) await wait(delay)
            instance.close()
            await wait(2000)
            instance.close()
            expect(closed).toHaveBeenCalledTimes(1)
            expect(canceled).toHaveBeenCalledTimes(calls)
        })
    })

    it('calls onClose once if the component in a modal emits close twice', async () => {
        const closed = vi.fn()
        const Form = {
            emits: ['close'],
            template: `<button class="form" @click="$emit('close')" />`,
        }
        open.modal({ component: Form, onClose: closed })
        await wait(20)
        const button = document.querySelector<HTMLElement>('.form')!
        button.click()
        button.click()
        await wait(2000)
        expect(closed).toHaveBeenCalledTimes(1)
    })

    it.each([
        ['modal', 'onClose'],
        ['modal', 'onCancel'],
        ['modal', 'onUpdate:modelValue'],
        ['loading', 'onClose'],
        ['loading', 'onCancel'],
        ['loading', 'onUpdate:modelValue'],
        ['dialog', 'onCancel'],
        ['dialog', 'onUpdate:modelValue'],
        ['notification', 'onClose'],
        ['snackbar', 'onClose'],
        ['toast', 'onClose'],
    ] as const)('closes a %s whose %s calls close()', async (name, option) => {
        for (const byUser of [false, true]) {
            const handler = vi.fn(() => instance.close())
            const { instance } = await setup(name, { [option]: handler })
            if (byUser && name in { dialog: 1, loading: 1, modal: 1 }) pressEscape()
            else instance.close()
            await wait(2000)
            // only loading calls onCancel for close()
            const isCalled = byUser || option !== 'onCancel' || name === 'loading'
            expect(handler).toHaveBeenCalledTimes(isCalled ? 1 : 0)
            expect(document.querySelector(selectors[name])).toBeNull()
        }
    })

    describe('leaves the onClose of a modal to Vue', () => {
        /** Opens a modal from an app with an error handler, and closes it. */
        const closeWith = async (onClose: unknown) => {
            const onError = vi.fn()
            const { app } = mount({ render: () => h('p') }).vm.$.appContext
            app.config.errorHandler = onError
            const options: Record<string, unknown> = { content: 'Text', onClose }
            new ModalProgrammatic(app).open(options).close()
            await wait(2000)
            return onError.mock.calls.map(([error]) => error)
        }
        const error = new Error('from onClose')

        it('which reports an error of an async one', async () => {
            expect(await closeWith(() => Promise.reject(error))).toEqual([error])
        })

        it('which calls every one in an array, even after an error', async () => {
            const second = vi.fn()
            const fail = () => {
                throw error
            }
            expect(await closeWith([fail, second])).toEqual([error])
            expect(second).toHaveBeenCalledTimes(1)
        })
    })

    describe.each(['created', 'mounted'])('a modal whose component emits close in %s()', (hook) => {
        it.each([{ renderOnMounted: true }, { modelValue: true }, {}])(
            'is unmounted without a warning, with %o',
            async (options) => {
                const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
                const closed = vi.fn()
                const Child = {
                    emits: ['close'],
                    [hook](this: ComponentPublicInstance) {
                        this.$emit('close')
                    },
                    render: () => h('p'),
                }
                const instance = open.modal({ component: Child, onClose: closed, ...options })
                await wait(2000)
                expect(closed).toHaveBeenCalledTimes(1)
                expect((instance as unknown as ComponentPublicInstance).$.isUnmounted).toBe(true)
                expect(document.querySelector(part('modal'))).toBeNull()
                expect(warn).not.toHaveBeenCalled()
            },
        )
    })

    it('never shows a dialog that is closed before it is mounted', async () => {
        const input = document.body.appendChild(document.createElement('input'))
        input.focus()
        const page = mount({
            render: () => h('p'),
            mounted() {
                open.dialog({ message: 'Text' }).close()
            },
        })
        for (const ms of [0, 20, 100, 1500]) {
            await wait(ms)
            expect(document.querySelector(part('dialog'))).toBeNull()
            expect(document.activeElement).toBe(input)
        }
        page.unmount()
    })

    it('calls the onClose that a modal was opened with', async () => {
        const handlers = [vi.fn(), vi.fn()]
        const options = { content: 'Text', onClose: handlers[0] }
        const first = new ModalProgrammatic().open(options)
        options.onClose = handlers[1]
        const second = new ModalProgrammatic().open(options)
        first.close()
        expect(handlers.map((handler) => handler.mock.calls.length)).toEqual([1, 0])
        second.close()
        expect(handlers.map((handler) => handler.mock.calls.length)).toEqual([1, 1])
    })

    it('runs the action of a snackbar once for a double click', async () => {
        const onAction = vi.fn()
        const { closed } = await setup('snackbar', { onAction })
        click(part('snackbar.button'))
        click(part('snackbar.button'))
        await wait(50)
        click(part('snackbar.button'))
        expect(onAction).toHaveBeenCalledTimes(1)
        expect(closed).toHaveBeenCalledTimes(1)
    })

    it('closes a snackbar with its action although the mouse is over it', async () => {
        const onAction = vi.fn()
        const { closed } = await setup('snackbar', { onAction, pauseOnHover: true })
        const notice = document.querySelector(part('snackbar'))!
        notice.dispatchEvent(new MouseEvent('mouseenter'))
        click(part('snackbar.button'))
        click(part('snackbar.button'))
        expect(onAction).toHaveBeenCalledTimes(1)
        expect(closed).toHaveBeenCalledTimes(1)
        await wait(2000)
        expect(document.querySelector(part('snackbar'))).toBeNull()
    })

    it('closes a modal again that the app opened again while it was closing', async () => {
        const options = reactive({ modelValue: true })
        const closed = vi.fn()
        const instance = new ModalProgrammatic().open(
            Object.assign(options, { content: 'Text', onClose: closed }),
        )
        await wait(20)
        instance.close()
        options.modelValue = false
        await nextTick()
        options.modelValue = true
        await wait(2000)
        expect(document.querySelector(part('modal'))).not.toBeNull()

        instance.close()
        await wait(2000)
        expect(closed).toHaveBeenCalledTimes(2)
        expect(document.querySelector(part('modal'))).toBeNull()
    })

    it.each(['notification', 'snackbar', 'toast'] as const)(
        'closes a %s later that ignored close() because of the mouse',
        async (name) => {
            const { instance, closed } = await setup(name, { pauseOnHover: true })
            const notice = document.querySelector(selectors[name])!
            notice.dispatchEvent(new MouseEvent('mouseenter'))
            instance.close()
            expect(closed).not.toHaveBeenCalled()
            notice.dispatchEvent(new MouseEvent('mouseleave'))
            expect(closed).toHaveBeenCalledTimes(1)
        },
    )
})

describe('closing in a template', () => {
    it('works each time if the app keeps a modal open', () => {
        const wrapper = mount(BModal, { props: { modelValue: true } })
        wrapper.vm.close()
        wrapper.vm.close()
        expect(wrapper.vm.isActive).toBe(true)
        expect(wrapper.emitted('close')).toHaveLength(2)
        wrapper.unmount()
    })

    it('emits close of a snackbar once if the mouse leaves it after its action', async () => {
        const wrapper = mount(BSnackbar, { props: { message: 'Text', pauseOnHover: true } })
        await nextTick()
        const notice = document.querySelector(part('snackbar'))!
        notice.dispatchEvent(new MouseEvent('mouseenter'))
        click(part('snackbar.button'))
        notice.dispatchEvent(new MouseEvent('mouseleave'))
        expect(wrapper.emitted('close')).toHaveLength(1)
        wrapper.unmount()
    })

    describe.each([
        ['BModal', BModal],
        ['BLoading', BLoading],
    ])('%s with `programmatic`', (_, component) => {
        it('works again each time v-model opens it again', async () => {
            const wrapper = mount(component as typeof BModal, {
                props: { modelValue: true, programmatic: true },
            })
            for (let time = 1; time <= 3; time++) {
                wrapper.vm.close()
                wrapper.vm.close()
                expect(wrapper.emitted('close')).toHaveLength(time)
                expect(wrapper.emitted('update:modelValue')).toHaveLength(time)
                await wrapper.setProps({ modelValue: false })
                await wrapper.setProps({ modelValue: true })
                expect(wrapper.vm.isActive).toBe(true)
            }
            wrapper.unmount()
        })
    })

    it('works for a component that extends BModal with its own close()', async () => {
        const own = vi.fn()
        const Extended = defineComponent({
            extends: BModal,
            methods: {
                close() {
                    own()
                    BModal.methods!.close.call(this)
                },
            },
        })
        const wrapper = mount(Extended, { props: { programmatic: true } })
        wrapper.vm.close()
        wrapper.vm.close()
        expect(own).toHaveBeenCalledTimes(2)
        expect(wrapper.emitted('close')).toHaveLength(1)
        wrapper.unmount()
    })
})
