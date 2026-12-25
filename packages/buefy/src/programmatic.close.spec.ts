import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick, reactive } from 'vue'

import {
    BModal,
    DialogProgrammatic,
    LoadingProgrammatic,
    ModalProgrammatic,
    NotificationProgrammatic,
    SnackbarProgrammatic,
    ToastProgrammatic,
} from './index'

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
    dialog: '.dialog',
    loading: '.loading-overlay',
    modal: '.modal',
    notification: '.notification',
    snackbar: '.snackbar',
    toast: '.toast',
}

const click = (selector: string) => document.querySelector<HTMLElement>(selector)!.click()
const pressEscape = () =>
    document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape', bubbles: true }))
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms)

/** What can close each of them first, apart from the app. */
const otherWays: [Name, string, () => unknown][] = [
    ['dialog', 'Escape', pressEscape],
    ['dialog', 'the cancel button', () => click('.modal-card-foot button')],
    ['dialog', 'the confirm button', () => click('.modal-card-foot button:last-child')],
    ['loading', 'Escape', pressEscape],
    ['loading', 'a click', () => click('.loading-background')],
    ['modal', 'Escape', pressEscape],
    ['modal', 'the X', () => click('.modal-close')],
    ['notification', 'its duration', () => wait(1000)],
    ['notification', 'the X', () => click('.notification .delete')],
    ['snackbar', 'its duration', () => wait(1000)],
    ['snackbar', 'its button', () => click('.snackbar button')],
    ['toast', 'its duration', () => wait(1000)],
]

describe('closing what was opened from code', () => {
    beforeEach(() => {
        vi.useFakeTimers()
    })

    afterEach(async () => {
        await vi.runAllTimersAsync()
        vi.useRealTimers()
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
            const page = mount({
                render: () => h('p'),
                mounted() {
                    const instance = open[name]({ message: 'Text', onClose: closed })
                    // `BModal` opens in `mounted()`, so it can only be closed after it
                    if (name === 'modal') void nextTick(() => instance.close())
                    else instance.close()
                },
            })
            await wait(2000)
            expect(document.querySelector(selectors[name])).toBeNull()
            expect(closed).toHaveBeenCalledTimes(name === 'dialog' ? 0 : 1)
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

    it('calls every onClose of a modal, because Vue accepts an array', async () => {
        const handlers = [vi.fn(), vi.fn()]
        const { instance } = await setup('modal', { onClose: handlers })
        instance.close()
        handlers.forEach((handler) => expect(handler).toHaveBeenCalledTimes(1))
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
        expect(document.querySelector('.modal')).not.toBeNull()

        instance.close()
        await wait(2000)
        expect(closed).toHaveBeenCalledTimes(2)
        expect(document.querySelector('.modal')).toBeNull()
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

describe('closing a modal in a template', () => {
    it('works each time if the app keeps it open', () => {
        const wrapper = mount(BModal, { props: { modelValue: true } })
        wrapper.vm.close()
        wrapper.vm.close()
        expect(wrapper.vm.isActive).toBe(true)
        expect(wrapper.emitted('close')).toHaveLength(2)
        wrapper.unmount()
    })
})
