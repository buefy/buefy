import { flushPromises, mount, shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import BDialog from '@components/dialog/Dialog.vue'
import config, { setOptions } from '@utils/config'

let wrapper: VueWrapper<InstanceType<typeof BDialog>>

describe('BDialog', () => {
    HTMLElement.prototype.focus = vi.fn()
    beforeEach(() => {
        wrapper = shallowMount(BDialog, {
            attachTo: document.body,
        })
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BDialog')
    })

    it('gives focus to the input element if it contains one', async () => {
        await wrapper.setProps({ hasInput: true })
        expect((wrapper.vm.$refs.input as HTMLInputElement).focus).toHaveBeenCalled()
    })

    it('manage default config props values', () => {
        setOptions(
            Object.assign(config, {
                defaultDialogConfirmText: 'foo',
                defaultDialogCancelText: 'bar',
            }),
        )
        wrapper = shallowMount(BDialog)

        expect(wrapper.vm.confirmText).toEqual(config.defaultDialogConfirmText)
        expect(wrapper.vm.cancelText).toEqual(config.defaultDialogCancelText)
    })

    it('manage props validator', () => {
        const ariaRole = wrapper.vm.$options.props.ariaRole

        expect(ariaRole.type).toBe(String)
        expect(ariaRole.validator && ariaRole.validator('d')).toBeFalsy()
        expect(ariaRole.validator && ariaRole.validator('dialog')).toBeTruthy()
        expect(ariaRole.validator && ariaRole.validator('alertdialog')).toBeTruthy()
    })

    // #4688: the prop was accepted, but did nothing
    it('has the accessible name from ariaLabel', async () => {
        const dialog = () => wrapper.get('.dialog')
        expect(dialog().attributes('aria-label')).toBeUndefined()

        await wrapper.setProps({ ariaLabel: 'Delete file' })
        expect(dialog().attributes('aria-label')).toBe('Delete file')
    })

    it('manage icons', async () => {
        await wrapper.setProps({ type: 'is-info' })
        expect(wrapper.vm.iconByType).toBe('information')

        await wrapper.setProps({ type: 'is-success' })
        expect(wrapper.vm.iconByType).toBe('check-circle')

        await wrapper.setProps({ type: 'is-warning' })
        expect(wrapper.vm.iconByType).toBe('alert')

        await wrapper.setProps({ type: 'is-danger' })
        expect(wrapper.vm.iconByType).toBe('alert-circle')

        await wrapper.setProps({ type: 'is-primary' })
        expect(wrapper.vm.iconByType).toBeNull()
    })

    describe('accessible name', () => {
        const ariaRole = 'dialog'
        const getName = () => {
            const id = wrapper.get('.dialog').attributes('aria-labelledby')
            return id && document.getElementById(id)?.textContent?.trim()
        }

        it('is the title', async () => {
            await wrapper.setProps({ ariaRole, title: 'Delete file', message: 'It is gone then.' })
            expect(getName()).toBe('Delete file')
            expect(wrapper.findAll('[id]')).toHaveLength(1)
        })

        it('is the message without a title', async () => {
            await wrapper.setProps({ ariaRole, message: 'Delete the <b>file</b>?' })
            expect(getName()).toBe('Delete the file?')
        })

        it('is the content of the slot without a title', async () => {
            wrapper = shallowMount(BDialog, {
                attachTo: document.body,
                props: { ariaRole },
                slots: { default: 'Delete it?' },
            })
            await nextTick()
            expect(getName()).toBe('Delete it?')
        })

        it('is left to an aria-label', async () => {
            await wrapper.setProps({ ariaRole, title: 'Delete file', ariaLabel: 'Delete' })
            expect(wrapper.get('.dialog').attributes('aria-labelledby')).toBeUndefined()
        })

        it('is not there without a role', async () => {
            await wrapper.setProps({ title: 'Delete file' })
            expect(wrapper.get('.dialog').attributes('aria-labelledby')).toBeUndefined()
            expect(wrapper.find('[id]').exists()).toBe(false)
        })

        it('is another one for each dialog', async () => {
            const other = shallowMount(BDialog, {
                attachTo: document.body,
                props: { ariaRole, title: 'B' },
            })
            await wrapper.setProps({ ariaRole, title: 'A' })
            expect(getName()).toBe('A')
            other.unmount()
        })
    })

    it('close on confirm', async () => {
        await wrapper.setProps({ confirmCallback: vi.fn() })
        wrapper.vm.confirm()
        expect(wrapper.vm.isActive).toBeFalsy()
        expect(wrapper.vm.confirmCallback).toHaveBeenCalled()
        expect(wrapper.emitted<string[]>().confirm[0][0]).toEqual('')
    })

    it('ignores Enter in the prompt while it is loading', async () => {
        const confirmCallback = vi.fn((_value, { startLoading }) => startLoading())
        wrapper = mount(BDialog, {
            attachTo: document.body,
            props: {
                hasInput: true,
                inputAttrs: { value: 'Ada' },
                closeOnConfirm: false,
                confirmCallback,
            },
        })
        await nextTick()
        const input = wrapper.find('input')
        await input.trigger('keydown', { key: 'Enter' })
        await input.trigger('keydown', { key: 'Enter' })
        expect(confirmCallback).toHaveBeenCalledTimes(1)

        // an app can still confirm it
        wrapper.vm.confirm()
        expect(confirmCallback).toHaveBeenCalledTimes(2)

        wrapper.vm.cancelLoading()
        await input.trigger('keydown', { key: 'Enter' })
        expect(confirmCallback).toHaveBeenCalledTimes(3)
        wrapper.unmount()
    })

    it('async confirm and keep Loading state', async () => {
        await wrapper.setProps({
            confirmCallback: vi.fn((confirmValue, { startLoading }) => {
                startLoading()
                expect(wrapper.vm.isLoading).toBeTruthy()
            }),
            closeOnConfirm: false,
        })
        expect(wrapper.vm.isLoading).toBeFalsy()
        wrapper.vm.confirm()
        expect(wrapper.vm.isLoading).toBeTruthy()
        expect(wrapper.vm.confirmCallback).toHaveBeenCalled()
    })

    it('async confirm and close Loading state', async () => {
        await wrapper.setProps({
            confirmCallback: vi.fn((confirmValue, { startLoading, cancelLoading }) => {
                startLoading()
                expect(wrapper.vm.isLoading).toBeTruthy()
                cancelLoading()
            }),
            closeOnConfirm: false,
        })
        expect(wrapper.vm.isLoading).toBeFalsy()
        wrapper.vm.confirm()
        expect(wrapper.vm.isLoading).toBeFalsy()
        expect(wrapper.vm.confirmCallback).toHaveBeenCalled()
    })

    it('closeOnConfirm prop equals false', async () => {
        await wrapper.setProps({ confirmCallback: vi.fn(), closeOnConfirm: false })
        wrapper.vm.confirm()
        expect(wrapper.vm.isActive).toBeTruthy()
        expect(wrapper.vm.confirmCallback).toHaveBeenCalled()
        expect(wrapper.emitted<string[]>().confirm[0][0]).toEqual('')
    })
})

describe('BDialog lifecycle (#4416)', () => {
    it('does not throw when closed right after opening', async () => {
        // the focus callback runs in $nextTick, so a throw there is an unhandled
        // rejection rather than something Vue's errorHandler sees
        const onRejection = vi.fn()
        process.on('unhandledRejection', onRejection)
        try {
            const dialog = shallowMount(BDialog)
            // before the focus callback runs on the next tick
            dialog.vm.close()
            await flushPromises()
            await new Promise((resolve) => setTimeout(resolve))

            expect(onRejection).not.toHaveBeenCalled()
            dialog.unmount()
        } finally {
            process.off('unhandledRejection', onRejection)
        }
    })

    it('emits update:modelValue when closed', () => {
        const dialog = shallowMount(BDialog)
        dialog.vm.close()

        expect(dialog.emitted('update:modelValue')).toEqual([[false]])
        dialog.unmount()
    })

    it('emits after-enter and after-leave', async () => {
        const dialog = mount(BDialog, {
            attachTo: document.body,
            global: { stubs: { transition: false } },
        })
        await vi.waitFor(() => expect(dialog.emitted('after-enter')).toHaveLength(1))

        dialog.vm.close()
        await vi.waitFor(() => expect(dialog.emitted('after-leave')).toHaveLength(1))
        dialog.unmount()
    })
})

// #4059: a light variant such as `is-danger is-light` lost its icon
describe('BDialog icon by type', () => {
    it.each([
        ['is-danger', 'alert-circle'],
        ['is-danger is-light', 'alert-circle'],
        ['is-primary', null],
    ])('picks the icon for type %s', async (type, icon) => {
        const dialog = shallowMount(BDialog, { props: { type, hasIcon: true } })
        expect(dialog.vm.iconByType).toBe(icon)
        await flushPromises()
        dialog.unmount()
    })
})

describe('BDialog in a template (#4533)', () => {
    const dialogs = () => document.querySelectorAll('.dialog')
    const mountIn = (template: string) =>
        mount(
            { components: { BDialog }, props: { show: Boolean }, template },
            { props: { show: true }, attachTo: document.body },
        )

    beforeEach(() => {
        document.body.replaceChildren()
    })

    it.each([
        ['its parent', '<div v-if="show"><b-dialog message="Sure?" /></div>'],
        ['the dialog', '<div><b-dialog v-if="show" message="Sure?" /></div>'],
    ])('disappears when %s is removed', async (_, template) => {
        const wrapper = mountIn(template)
        await nextTick()
        expect(dialogs()).toHaveLength(1)
        await wrapper.setProps({ show: false })
        expect(dialogs()).toHaveLength(0)
        wrapper.unmount()
    })

    it('leaves nothing behind when it is removed right after rendering', async () => {
        const wrapper = mountIn('<div v-if="show"><b-dialog message="Sure?" /></div>')
        wrapper.unmount()
        await flushPromises()
        expect(document.body.innerHTML).toBe('')
    })

    it.each([
        ['its own button', () => document.querySelector<HTMLElement>('.dialog .button')!.click()],
        ['v-model', (wrapper: VueWrapper) => wrapper.setProps({ show: false })],
    ])('opens again after %s closed it', async (_, close) => {
        const wrapper = mount(
            {
                components: { BDialog },
                props: { show: Boolean },
                emits: ['update:show'],
                template: `<b-dialog
                    :model-value="show"
                    @update:model-value="$emit('update:show', $event)"
                    message="Sure?" />`,
            },
            {
                props: {
                    show: true,
                    'onUpdate:show': (show: boolean): unknown => wrapper.setProps({ show }),
                },
                attachTo: document.body,
            },
        )
        await flushPromises()
        for (let i = 0; i < 2; i++) {
            await close(wrapper)
            // longer than the transition
            await new Promise((resolve) => setTimeout(resolve, 200))
            expect(dialogs()).toHaveLength(0)
            await wrapper.setProps({ show: true })
            expect(dialogs()).toHaveLength(1)
        }
        wrapper.unmount()
        expect(dialogs()).toHaveLength(0)
    })

    it.each([
        ['stays closed with false', { modelValue: false }, 0],
        ['opens with true', { modelValue: true }, 1],
        // apps show it with `v-if`
        ['opens without a value', {}, 1],
        ['opens with undefined', { modelValue: undefined }, 1],
    ])('%s when it is rendered', async (_name, props, count) => {
        const dialog = mount(BDialog, { props, attachTo: document.body })
        await flushPromises()
        expect(dialogs()).toHaveLength(count)
        expect(dialog.emitted()).toEqual({})

        await dialog.setProps({ modelValue: false })
        await dialog.setProps({ modelValue: true })
        expect(dialogs()).toHaveLength(1)
        dialog.unmount()
        expect(dialogs()).toHaveLength(0)
    })

    it('starts again when it reopens', async () => {
        const dialog = mount(BDialog, {
            props: { modelValue: true, hasInput: true, inputAttrs: { value: 'old' } },
            attachTo: document.body,
        })
        await flushPromises()
        const input = document.querySelector<HTMLInputElement>('.dialog input')!
        input.value = ''
        input.dispatchEvent(new Event('input'))
        dialog.vm.confirm()
        dialog.vm.startLoading()
        await nextTick()
        expect(document.querySelector('.dialog .help')!.textContent!.trim()).not.toBe('')

        await dialog.setProps({ modelValue: false })
        await dialog.setProps({ modelValue: true })
        expect(document.querySelector<HTMLInputElement>('.dialog input')!.value).toBe('old')
        expect(document.querySelector('.dialog .help')!.textContent!.trim()).toBe('')
        expect(document.querySelector('.dialog .is-loading')).toBeNull()
        dialog.unmount()
    })
})
