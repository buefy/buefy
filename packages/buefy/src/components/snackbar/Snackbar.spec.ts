import { nextTick, Transition, transformVNodeArgs } from 'vue'
import { shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import BSnackbar from '@components/snackbar/Snackbar.vue'
import { SnackbarProgrammatic } from '@components/snackbar'
import config, { setOptions } from '@utils/config'
import { part } from '../../../test-adapters/parts'

let wrapper: VueWrapper<InstanceType<typeof BSnackbar>>
const realInsertAdjacentElement = HTMLElement.prototype.insertAdjacentElement

describe('BSnackbar', () => {
    HTMLElement.prototype.insertAdjacentElement = vi.fn()
    beforeEach(() => {
        wrapper = shallowMount(BSnackbar, {
            attachTo: document.body,
            props: {
                onAction: vi.fn(),
            },
            global: {
                stubs: {
                    // renders the notice, which is inside a teleport
                    teleport: false,
                },
            },
        })
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BSnackbar')
    })

    it('render correctly', () => {
        // the notice isn't in the wrapper's own HTML, because it's teleported
        const html = wrapper.getComponent(Transition).html()
        // the number depends on how many snackbars were there before
        expect(html.replace(/b-snackbar-\d+/g, 'b-snackbar-1')).toMatchSnapshot()
    })

    describe('accessible name', () => {
        const mountNotice = (options: object) =>
            shallowMount(BSnackbar, {
                attachTo: document.body,
                global: { stubs: { teleport: false } },
                ...options,
            }).vm.$refs.notice as HTMLElement
        const getNaming = (notice: HTMLElement) => {
            const id = notice.getAttribute('aria-labelledby')
            return id && [notice, ...notice.querySelectorAll('*')].filter((el) => el.id === id)
        }

        it('is the message', () => {
            const notice = mountNotice({ props: { message: 'File <b>deleted</b>' } })
            expect(notice.getAttribute('role')).toBe('alertdialog')
            expect(getNaming(notice)).toEqual([notice.querySelector(part('snackbar.text'))])
        })

        it.each([
            ['', {}],
            [' with the id of the app', { id: 'mine' }],
        ])('is the whole snackbar for a slot%s', (_, attrs) => {
            const notice = mountNotice({ slots: { default: 'File deleted' }, attrs })
            expect(getNaming(notice)).toEqual([notice])
        })

        it('is left to an aria-label', () => {
            const notice = mountNotice({ attrs: { 'aria-label': 'Undo' } })
            expect(notice.getAttribute('aria-labelledby')).toBeNull()
        })

        it('is not needed for an alert, which has no button', () => {
            const notice = mountNotice({ props: { message: 'Deleted', actionText: '' } })
            expect(notice.getAttribute('role')).toBe('alert')
            expect(getNaming(notice)).toBeNull()
        })
    })

    it('calls the action listener and close on action', async () => {
        wrapper.vm.close = vi.fn()
        wrapper.vm.action()
        await wrapper.vm.$nextTick()
        expect(wrapper.vm.onAction).toHaveBeenCalled()
        expect(wrapper.vm.close).toHaveBeenCalled()
    })

    // #4722
    describe('the Cancel button', () => {
        beforeEach(async () => {
            await wrapper.setProps({ cancelText: 'Cancel', pauseOnHover: true })
            await wrapper.setData({ isActive: true })
        })
        // the notice is teleported, where `wrapper.find` doesn't look
        const notice = () => wrapper.vm.$refs.notice as HTMLElement
        const hover = () => notice().dispatchEvent(new MouseEvent('mouseenter'))
        const cancel = () =>
            notice().querySelector<HTMLElement>(part('snackbar.action', 'cancel'))!.click()

        it('closes while the mouse is over the notice, once', async () => {
            hover()

            cancel()
            cancel()
            expect(wrapper.vm.isActive).toBe(false)
            expect(wrapper.emitted('close')).toHaveLength(1)
            notice().dispatchEvent(new MouseEvent('mouseleave'))

            expect(wrapper.vm.isActive).toBe(false)
            expect(wrapper.emitted('close')).toHaveLength(1)
            expect(wrapper.vm.onAction).not.toHaveBeenCalled()
        })

        it('passes the click event to close(), for apps that override it', async () => {
            wrapper.vm.close = vi.fn()

            cancel()

            expect(wrapper.vm.close).toHaveBeenCalledWith(expect.any(MouseEvent))
        })

        it('leaves close() alone while the mouse is over the notice', async () => {
            hover()

            wrapper.vm.close()

            expect(wrapper.vm.isActive).toBe(true)
            expect(wrapper.emitted('close')).toBeUndefined()
        })
    })

    describe('programmatically opened', () => {
        const savedNoticeQueue = config.defaultNoticeQueue

        beforeEach(() => {
            transformVNodeArgs(undefined)
            HTMLElement.prototype.insertAdjacentElement = realInsertAdjacentElement
        })

        afterEach(() => {
            HTMLElement.prototype.insertAdjacentElement = vi.fn()
            setOptions(Object.assign(config, { defaultNoticeQueue: savedNoticeQueue }))
            document.querySelectorAll('.notices').forEach((el) => el.remove())
        })

        it('should not dismiss existing snackbar when queue is disabled globally', () => {
            setOptions(Object.assign(config, { defaultNoticeQueue: false }))

            new SnackbarProgrammatic().open({ message: 'first', indefinite: true })
            const parent = document.querySelector('body > .notices.is-bottom')!
            expect(parent.childElementCount).toBe(1)

            new SnackbarProgrammatic().open({ message: 'second', indefinite: true })
            expect(parent.childElementCount).toBe(2)
        })

        it('should dismiss existing snackbar when queue is enabled', () => {
            setOptions(Object.assign(config, { defaultNoticeQueue: true }))

            new SnackbarProgrammatic().open({ message: 'first', indefinite: true })
            const parent = document.querySelector('body > .notices.is-bottom')!
            expect(parent.childElementCount).toBe(1)

            new SnackbarProgrammatic().open({ message: 'second', indefinite: true })
            expect(parent.childElementCount).toBe(1)
        })

        it('explicit queue param should override the global config', () => {
            setOptions(Object.assign(config, { defaultNoticeQueue: false }))

            new SnackbarProgrammatic().open({ message: 'first', indefinite: true })
            const parent = document.querySelector('body > .notices.is-bottom')!
            expect(parent.childElementCount).toBe(1)

            new SnackbarProgrammatic().open({ message: 'second', indefinite: true, queue: true })
            expect(parent.childElementCount).toBe(1)
        })

        // Regression for #4404: a displaced indefinite or hovered notice was only
        // removed from the page, so it never closed and its app never unmounted
        it.each([
            ['an indefinite snackbar', { indefinite: true }],
            ['a hovered pause-on-hover snackbar', { duration: 1000, pauseOnHover: true }],
        ])('closes %s that a queued one replaces', (_, params) => {
            vi.useFakeTimers()
            try {
                const onClose = vi.fn()
                new SnackbarProgrammatic().open({
                    message: 'first',
                    onClose,
                    ...params,
                })
                const parent = document.querySelector('body > .notices.is-bottom')!
                parent.firstElementChild!.dispatchEvent(new MouseEvent('mouseenter'))

                new SnackbarProgrammatic().open({
                    message: 'second',
                    indefinite: true,
                    queue: true,
                })
                expect(parent.childElementCount).toBe(1)
                expect(parent.textContent).toContain('second')
                expect(onClose).toHaveBeenCalledTimes(1)

                vi.advanceTimersByTime(1000)
                expect(onClose).toHaveBeenCalledTimes(1)
            } finally {
                vi.useRealTimers()
            }
        })

        // the nested notice mounts at the end of the current flush; this keeps it the
        // one left on screen however the displacement is ordered
        it('shows only the notice opened from the onClose of a displaced one', async () => {
            vi.useFakeTimers()
            try {
                new SnackbarProgrammatic().open({
                    message: 'first',
                    indefinite: true,
                    onClose: () => {
                        new SnackbarProgrammatic().open({
                            message: 'third',
                            indefinite: true,
                            queue: true,
                        })
                    },
                })
                new SnackbarProgrammatic().open({
                    message: 'second',
                    indefinite: true,
                    queue: true,
                })
                await nextTick()
                const parent = document.querySelector('body > .notices.is-bottom')!
                expect(parent.childElementCount).toBe(1)
                expect(parent.textContent).toContain('third')
            } finally {
                vi.useRealTimers()
            }
        })

        // per-component bundles each carry their own copy of NoticeMixin
        it('closes a notice from another copy of the module it replaces', async () => {
            const onClose = vi.fn()
            new SnackbarProgrammatic().open({ message: 'first', indefinite: true, onClose })
            vi.resetModules()
            const { SnackbarProgrammatic: OtherCopy } = await import('@components/snackbar')
            expect(OtherCopy).not.toBe(SnackbarProgrammatic)

            new OtherCopy().open({ message: 'second', indefinite: true, queue: true })
            expect(onClose).toHaveBeenCalledTimes(1)
        })

        // Regression for #4404: the .notices containers stayed in the page
        it('removes the empty notice containers after the last notice closes', () => {
            vi.useFakeTimers()
            try {
                const first = new SnackbarProgrammatic().open({
                    message: 'first',
                    indefinite: true,
                })
                const second = new SnackbarProgrammatic().open({
                    message: 'second',
                    indefinite: true,
                    position: 'is-top',
                    queue: false,
                })
                expect(document.querySelectorAll('body > .notices')).toHaveLength(2)

                first.close()
                vi.advanceTimersByTime(150)
                expect(document.querySelectorAll('body > .notices')).toHaveLength(2)

                second.close()
                vi.advanceTimersByTime(150)
                expect(document.querySelectorAll('body > .notices')).toHaveLength(0)
            } finally {
                vi.useRealTimers()
            }
        })
    })
})
