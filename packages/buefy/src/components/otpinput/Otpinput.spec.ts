import { defineComponent, h } from 'vue'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import BOtpinput from './Otpinput.vue'
import BField from '../field/Field.vue'
import { part, stateClass } from '../../../test-adapters/parts'

enableAutoUnmount(afterEach)

const cellsOf = (wrapper: VueWrapper) =>
    wrapper
        .findAll('.b-otpinput-cell')
        .map((cell) => cell.text())
        .join('')

describe('BOtpinput', () => {
    it('renders correctly', () => {
        expect(mount(BOtpinput).html()).toMatchSnapshot()
    })

    it('resolves the kebab-case component tag used in documentation', () => {
        const Host = defineComponent({
            components: { BOtpinput },
            template: '<b-otpinput model-value="123456" />',
        })
        const wrapper = mount(Host)

        expect(wrapper.findComponent(BOtpinput).exists()).toBe(true)
        expect(wrapper.find('.b-otpinput-cell').text()).toBe('1')
    })

    it('renders one accessible input with OTP autofill and mode attributes', () => {
        const wrapper = mount(BOtpinput, {
            attrs: {
                autocomplete: 'off',
                inputmode: 'email',
                pattern: '.*',
            },
        })
        const input = wrapper.get('input')

        expect(wrapper.findAll('input')).toHaveLength(1)
        expect(input.attributes('autocomplete')).toBe('off')
        expect(input.attributes('inputmode')).toBe('email')
        expect(input.attributes('pattern')).toBe('.*')
        expect(input.attributes('maxlength')).toBeUndefined()
        expect(wrapper.findAll('.b-otpinput-cell')).toHaveLength(6)
    })

    it('applies size and rounded styles to the OTP cells', () => {
        const wrapper = mount(BOtpinput, {
            props: { rounded: true, size: 'is-large', expanded: true, loading: true },
        })

        expect(wrapper.find(part('otpinput.cell', 'rounded')).exists()).toBe(true)
        expect(wrapper.find(part('otpinput.cell', 'size:large')).exists()).toBe(true)
        expect(wrapper.classes()).toContain(stateClass('otpinput', 'expanded'))
        expect(wrapper.classes()).toContain(stateClass('otpinput', 'loading'))
        expect(wrapper.get('input').attributes('autocorrect')).toBe('off')
    })

    it('filters rejected characters without losing subsequent input or requiring v-model', async () => {
        const wrapper = mount(BOtpinput, { props: { length: 6 } })
        const input = wrapper.get('input')

        input.element.value = '12345a'
        await input.trigger('input')

        expect(input.element.value).toBe('12345')
        expect(wrapper.findAll('.b-otpinput-cell').map((cell) => cell.text())).toEqual([
            '1',
            '2',
            '3',
            '4',
            '5',
            '',
        ])

        input.element.value = '123456'
        await input.trigger('input')

        expect(input.element.value).toBe('123456')
        expect(wrapper.emitted('complete')).toEqual([['123456']])

        input.element.value = ''
        await input.trigger('input')

        expect(input.element.value).toBe('')
        expect(wrapper.findAll('.b-otpinput-cell').every((cell) => cell.text() === '')).toBe(true)
    })

    it('does not alter text while an input method editor is composing', async () => {
        const wrapper = mount(BOtpinput, { props: { mode: 'alphanumeric' } })
        const input = wrapper.get('input')

        input.element.value = 'にほん'
        input.element.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }))
        await wrapper.vm.$nextTick()

        expect(input.element.value).toBe('にほん')
        expect(wrapper.emitted('update:modelValue')).toBeUndefined()

        input.element.value = 'Nihon'
        await input.trigger('compositionend')

        expect(input.element.value).toBe('Nihon')
        expect(wrapper.emitted('update:modelValue')).toEqual([['Nihon']])
    })

    it('filters pasted separators before limiting the code length', async () => {
        const wrapper = mount(BOtpinput)
        const input = wrapper.get('input')

        input.element.value = '123-456'
        await input.trigger('input')

        expect(input.element.value).toBe('123456')
        expect(wrapper.emitted('update:modelValue')).toEqual([['123456']])
        expect(wrapper.emitted('complete')).toEqual([['123456']])
    })

    it('accepts alphanumeric codes and normalizes full-width characters', async () => {
        const wrapper = mount(BOtpinput, {
            props: { length: 4, mode: 'alphanumeric' },
        })
        const input = wrapper.get('input')

        expect(input.attributes('inputmode')).toBe('text')
        expect(input.attributes('pattern')).toBe('[0-9A-Za-z]{4}')

        input.element.value = 'Ａb2-'
        await input.trigger('input')

        expect(input.element.value).toBe('Ab2')
        expect(wrapper.emitted('update:modelValue')).toEqual([['Ab2']])
    })

    it('treats null as an empty code', async () => {
        const wrapper = mount(BOtpinput, {
            props: { modelValue: null },
        })

        expect(wrapper.findAll('.b-otpinput-cell').every((cell) => cell.text() === '')).toBe(true)
        await wrapper.get('input').setValue('1')
        expect(wrapper.find('.b-otpinput-cell').text()).toBe('1')
    })

    it('shows focus on the last cell after the caret reaches the end', async () => {
        const wrapper = mount(BOtpinput, {
            props: { modelValue: '123456' },
        })
        const input = wrapper.get('input')
        input.element.setSelectionRange(6, 6)
        await input.trigger('focus')

        const lastCell = wrapper.findAll('.b-otpinput-cell')[5]
        expect(lastCell.classes()).toContain(stateClass('otpinput.cell', 'focused'))
        expect(lastCell.classes()).toContain(stateClass('otpinput.cell', 'caretAfter'))
    })

    it('forwards label ids to the native input', () => {
        const wrapper = mount(BField, {
            props: {
                label: 'Verification code',
                labelFor: 'verification-code',
            },
            slots: {
                default: () => h(BOtpinput, { id: 'verification-code' }),
            },
        })

        expect(wrapper.get('input').attributes('id')).toBe('verification-code')
    })

    it('uses the supplied validation message for invalid values', async () => {
        const wrapper = mount(BField, {
            props: { label: 'Verification code' },
            slots: {
                default: () =>
                    h(BOtpinput, {
                        modelValue: '12',
                        length: 6,
                        validationMessage: 'Enter the full code',
                    }),
            },
        })

        await wrapper.get('input').trigger('blur')
        await wrapper.vm.$nextTick()

        expect(wrapper.text()).toContain('Enter the full code')
    })

    it('normalizes the value when the configured length is reduced', async () => {
        const wrapper = mount(BOtpinput, {
            props: { modelValue: '123456' },
        })

        await wrapper.setProps({ length: 4 })

        expect(wrapper.emitted('update:modelValue')).toEqual([['1234']])
        expect(wrapper.findAll('.b-otpinput-cell').map((cell) => cell.text())).toEqual([
            '1',
            '2',
            '3',
            '4',
        ])
    })

    it('emits a code that ends as it was composed', async () => {
        const wrapper = mount(BOtpinput, { props: { mode: 'alphanumeric', length: 4 } })
        const input = wrapper.get('input')

        input.element.value = 'abcd'
        input.element.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }))
        await wrapper.vm.$nextTick()
        expect(wrapper.emitted('update:modelValue')).toBeUndefined()

        await input.trigger('compositionend')
        expect(wrapper.emitted('update:modelValue')).toEqual([['abcd']])
        expect(wrapper.emitted('complete')).toEqual([['abcd']])
    })

    describe('complete', () => {
        const mountHost = (template: string, onComplete: (code: string) => void) =>
            mount(
                {
                    components: { BOtpinput },
                    data: () => ({ code: '' }),
                    methods: { onComplete },
                    template,
                },
                { attachTo: document.body },
            )

        it('lets its listener clear a code that came all at once', async () => {
            const codes: string[] = []
            const wrapper = mountHost(
                `<b-otpinput v-model="code" @complete="onComplete($event); code = ''" />`,
                (code) => codes.push(code),
            )
            const input = wrapper.get('input')

            for (const code of ['123456', '654321']) {
                await input.setValue(code)
                await flushPromises()
                expect(wrapper.vm.code).toBe('')
                expect(input.element.value).toBe('')
                expect(cellsOf(wrapper)).toBe('')
            }
            expect(codes).toEqual(['123456', '654321'])
        })

        it('still comes, once, if the full code removes the input', async () => {
            const onComplete = vi.fn()
            const wrapper = mountHost(
                `<div><b-otpinput v-if="code.length < 6" v-model="code" @complete="onComplete" /></div>`,
                onComplete,
            )
            await wrapper.get('input').setValue('123456')
            await flushPromises()

            expect(wrapper.find('input').exists()).toBe(false)
            expect(onComplete.mock.calls).toEqual([['123456']])
        })

        it('tells what was entered, also if the app changes it', async () => {
            const onComplete = vi.fn()
            const wrapper = mountHost(
                `<b-otpinput mode="alphanumeric" :length="4" :model-value="code"
                    @update:model-value="code = $event.toUpperCase()" @complete="onComplete" />`,
                onComplete,
            )
            await wrapper.get('input').setValue('abcd')
            await flushPromises()

            expect(cellsOf(wrapper)).toBe('ABCD')
            expect(onComplete.mock.calls).toEqual([['abcd']])
        })
    })

    describe('with an error in its field', () => {
        const mountInvalid = async (data: { code: string; length?: number; mode?: string }) => {
            const wrapper = mount(
                {
                    components: { BField, BOtpinput },
                    data: () => ({ length: 6, mode: 'numeric', ...data }),
                    template: `<b-field label="Code"><b-otpinput
                        v-model="code" :length="length" :mode="mode" validation-message="Wrong" /></b-field>`,
                },
                { attachTo: document.body },
            )
            const input = wrapper.get('input')
            await input.trigger('blur')
            await flushPromises()
            const state = () => [
                input.attributes('aria-invalid'),
                wrapper.findAll(part('field.message')).map((help) => help.text()),
            ]
            expect(state()).toEqual(['true', ['Wrong']])
            return { wrapper, state }
        }

        it('removes it when the app sets a full code', async () => {
            const { wrapper, state } = await mountInvalid({ code: '12' })
            await wrapper.setData({ code: '123' })
            await flushPromises()
            expect(state()).toEqual(['true', ['Wrong']])

            await wrapper.setData({ code: '123456' })
            await flushPromises()
            expect(state()).toEqual([undefined, []])
        })

        it('removes it when the length fits the code', async () => {
            const { wrapper, state } = await mountInvalid({ code: '1234' })
            await wrapper.setData({ length: 4 })
            await flushPromises()
            expect(state()).toEqual([undefined, []])
        })

        it('removes it when the mode empties the input', async () => {
            const { wrapper, state } = await mountInvalid({ code: 'ab', mode: 'alphanumeric' })
            await wrapper.setData({ mode: 'numeric' })
            await flushPromises()
            expect(wrapper.vm.code).toBe('')
            expect(state()).toEqual([undefined, []])
        })
    })

    it('shows no error for a code of the app before the user leaves the input', async () => {
        const wrapper = mount(BField, {
            slots: { default: () => h(BOtpinput, { modelValue: '12' }) },
        })
        await wrapper.findComponent(BOtpinput).setValue('123')
        await flushPromises()
        expect(wrapper.find(part('field.message')).exists()).toBe(false)
    })

    describe('in a form that is reset', () => {
        const later = () => new Promise((resolve) => setTimeout(resolve))
        const mountForm = (template: string, data = {}) => {
            const wrapper = mount(
                {
                    components: { BOtpinput },
                    data: () => ({ code: '123', emitted: [] as string[], ...data }),
                    template: `<div>${template}</div>`,
                },
                { attachTo: document.body },
            )
            const form = wrapper.get('form').element
            const reset = async () => {
                form.reset()
                await later()
            }
            const state = () => [
                wrapper.vm.code,
                wrapper.get<HTMLInputElement>('input.b-otpinput-native').element.value,
                cellsOf(wrapper),
            ]
            return { wrapper, form, reset, state }
        }
        const otpinput = `<b-otpinput v-model="code" name="code" @update:model-value="emitted.push($event)" />`

        it('clears the boxes and the model', async () => {
            const { wrapper, form, reset, state } = mountForm(`<form>${otpinput}</form>`)
            expect(new FormData(form).get('code')).toBe('123')
            await reset()
            expect(state()).toEqual(['', '', ''])
            expect(wrapper.vm.emitted).toEqual([''])

            // nothing is left to clear
            await reset()
            expect(wrapper.vm.emitted).toEqual([''])
        })

        it('clears them if the app stops the event', async () => {
            const { reset, state } = mountForm(`<form @reset.stop>${otpinput}</form>`)
            await reset()
            expect(state()).toEqual(['', '', ''])
        })

        it('clears the boxes without `v-model`', async () => {
            const { wrapper, reset } = mountForm(`<form><b-otpinput /></form>`)
            await wrapper.get('input').setValue('123')
            await reset()
            expect(cellsOf(wrapper)).toBe('')
        })

        it('keeps the code if a later listener prevents the reset', async () => {
            const { wrapper, form, reset, state } = mountForm(`<form>${otpinput}</form>`)
            const prevent = (event: Event) => event.preventDefault()
            window.addEventListener('reset', prevent)
            await reset()
            window.removeEventListener('reset', prevent)
            expect(form.elements).toHaveLength(1)
            expect(state()).toEqual(['123', '123', '123'])
            expect(wrapper.vm.emitted).toEqual([])
        })

        it('keeps a code that the app sets for the reset', async () => {
            const { wrapper, reset, state } = mountForm(
                `<form @reset.stop="code = '42'">${otpinput}</form>`,
            )
            await reset()
            expect(state()).toEqual(['42', '42', '42'])
            expect(wrapper.vm.emitted).toEqual([])
        })

        it('drops unfinished text if the app sets a code for the reset', async () => {
            const { wrapper, reset, state } = mountForm(
                `<form @reset="code = '42'">${otpinput}</form>`,
            )
            const input = wrapper.get('input')
            input.element.value = '1239'
            input.element.dispatchEvent(new InputEvent('input', { isComposing: true }))
            await reset()
            expect(state()).toEqual(['42', '42', '42'])
        })

        it('clears a code that is in the `value` attribute, from a server or Vue 3.5', async () => {
            const { wrapper, reset, state } = mountForm(`<form>${otpinput}</form>`)
            wrapper.get('input').element.defaultValue = '123'
            await reset()
            expect(state()).toEqual(['', '', ''])
            expect(wrapper.vm.emitted).toEqual([''])
        })

        it('follows the `form` attribute, and ignores other forms', async () => {
            const { wrapper, reset, state } = mountForm(
                `<form id="a"></form><form id="b"><b-otpinput v-model="code" :form="form" /></form>`,
                { form: undefined },
            )
            await reset()
            expect(state()).toEqual(['123', '123', '123'])

            await wrapper.setData({ form: 'a' })
            await reset()
            expect(state()).toEqual(['', '', ''])
        })

        it('stops listening when it is unmounted', () => {
            const add = vi.spyOn(document, 'addEventListener')
            const remove = vi.spyOn(document, 'removeEventListener')
            const { wrapper } = mountForm(`<form>${otpinput}</form>`)
            const resets = (spy: typeof add | typeof remove) =>
                spy.mock.calls.filter(([type]) => type === 'reset')
            expect(resets(add)).toHaveLength(1)
            wrapper.unmount()
            expect(resets(remove)).toEqual(resets(add))
            vi.restoreAllMocks()
        })
    })

    describe('the arrow keys', () => {
        const press = async (
            key: string,
            range: [number, number],
            init: KeyboardEventInit = {},
        ) => {
            const wrapper = mount(BOtpinput, {
                props: { modelValue: '123456' },
                attachTo: document.body,
            })
            const { element } = wrapper.get('input')
            element.focus()
            element.setSelectionRange(...range)
            const event = new KeyboardEvent('keydown', { key, cancelable: true, ...init })
            element.dispatchEvent(event)
            return {
                range: [element.selectionStart, element.selectionEnd],
                prevented: event.defaultPrevented,
            }
        }

        it.each([
            ['ArrowLeft', [1, 4], 1],
            ['ArrowRight', [1, 4], 4],
            ['ArrowLeft', [0, 6], 0],
            ['ArrowRight', [0, 6], 6],
            ['ArrowLeft', [2, 2], 1],
            ['ArrowRight', [2, 2], 3],
        ] as [string, [number, number], number][])(
            '%s goes from %j to %i',
            async (key, range, to) => {
                expect(await press(key, range)).toEqual({ range: [to, to], prevented: true })
            },
        )

        it('are left to an input method while it composes', async () => {
            expect(await press('ArrowLeft', [2, 2], { isComposing: true })).toEqual({
                range: [2, 2],
                prevented: false,
            })
        })
    })
})
