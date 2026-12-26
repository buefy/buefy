import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import BOtpinput from './Otpinput.vue'
import BField from '../field/Field.vue'
import BInput from '../input/Input.vue'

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

    it('renders one input with OTP autofill and digit-only attributes', () => {
        const wrapper = mount(BOtpinput)
        const input = wrapper.get('input')

        expect(wrapper.findAll('input')).toHaveLength(1)
        expect(input.attributes('autocomplete')).toBe('one-time-code')
        expect(input.attributes('inputmode')).toBe('numeric')
        expect(input.attributes('maxlength')).toBe('6')
        expect(input.attributes('pattern')).toBe('[0-9]{6}')
        expect(wrapper.findAll('.b-otpinput-cell')).toHaveLength(6)
        expect(wrapper.find('.counter').exists()).toBe(false)
    })

    it('applies size and rounded styles to the OTP cells', async () => {
        const wrapper = mount(BOtpinput, {
            props: { rounded: true, size: 'is-large' },
        })

        expect(wrapper.find('.b-otpinput-cell').classes()).toContain('input')
        expect(wrapper.find('.b-otpinput-cell').classes()).toContain('is-rounded')
        expect(wrapper.find('.b-otpinput-cell').classes()).toContain('is-large')
        expect(wrapper.get('input').classes()).toContain('is-large')
        expect(wrapper.props()).not.toHaveProperty('autocomplete')
    })

    it('keeps leading zeroes, filters non-digits, and completes at the configured length', async () => {
        const wrapper = mount(BOtpinput, {
            props: { modelValue: '', length: 4 },
        })
        const input = wrapper.get('input')

        input.element.value = '0a12'
        await input.trigger('input')

        expect(wrapper.emitted('update:modelValue')).toEqual([['012']])
        expect(wrapper.emitted('complete')).toBeUndefined()

        await wrapper.setProps({ modelValue: '012' })
        input.element.value = '0012'
        await input.trigger('input')

        expect(wrapper.emitted('update:modelValue')).toEqual([['012'], ['0012']])
        expect(wrapper.emitted('complete')).toEqual([['0012']])
        await wrapper.setProps({ modelValue: '0012' })
        expect(wrapper.findAll('.b-otpinput-cell').map((cell) => cell.text())).toEqual([
            '0',
            '0',
            '1',
            '2',
        ])
    })

    it('accepts text codes when type is text', async () => {
        const wrapper = mount(BOtpinput, {
            props: { modelValue: '', length: 4, type: 'text' },
        })
        const input = wrapper.get('input')

        expect(input.attributes('inputmode')).toBe('text')
        expect(input.attributes('pattern')).toBeUndefined()

        input.element.value = 'aB2-'
        await input.trigger('input')

        expect(wrapper.emitted('update:modelValue')).toEqual([['aB2-']])
        expect(wrapper.emitted('complete')).toEqual([['aB2-']])

        await wrapper.setProps({ modelValue: 'aB2-' })
        expect(wrapper.findAll('.b-otpinput-cell').map((cell) => cell.text())).toEqual([
            'a',
            'B',
            '2',
            '-',
        ])
    })

    it('forwards label ids to the native input through BInput', async () => {
        const wrapper = mount(BField, {
            props: {
                label: 'Verification code',
                labelFor: 'verification-code',
            },
            slots: {
                default: () => h(BOtpinput, { id: 'verification-code' }),
            },
        })

        expect(wrapper.findComponent(BInput).find('input').attributes('id')).toBe(
            'verification-code',
        )
    })

    it('truncates the model when the configured length is reduced', async () => {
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
})
