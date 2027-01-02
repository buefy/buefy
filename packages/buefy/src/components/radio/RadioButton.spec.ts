import { shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import BRadioButton from '@components/radio/RadioButton.vue'
import { stateClass } from '../../../test-adapters/parts'

let wrapper: VueWrapper<InstanceType<typeof BRadioButton>>

describe('BRadioButton', () => {
    beforeEach(() => {
        wrapper = shallowMount(BRadioButton)
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BRadioButton')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('has an input radio', () => {
        expect(wrapper.find('label input[type=radio]').exists()).toBeTruthy()
    })

    it('emit input event with value when value change', async () => {
        await wrapper.setProps({ modelValue: true })
        expect(wrapper.vm.computedValue).toBeTruthy()
        wrapper.vm.computedValue = false
        const valueEmitted = wrapper.emitted()['update:modelValue'][0]
        expect(valueEmitted).toContainEqual(false)
    })

    it('method focus() gives focus to the input element', async () => {
        ;(wrapper.vm.$refs.input as HTMLInputElement).focus = vi.fn()
        wrapper.vm.focus()
        await wrapper.vm.$nextTick()
        expect((wrapper.vm.$refs.input as HTMLInputElement).focus).toHaveBeenCalled()
    })

    const values: [string, object][] = [
        ['an equal object', { modelValue: { id: 1 }, nativeValue: { id: 1 } }],
        ['another object', { modelValue: { id: 2 }, nativeValue: { id: 1 } }],
        ['a number written as text', { modelValue: '1', nativeValue: 1 }],
    ]
    it.each(values)('looks checked only if the input is checked: %s', (_, props) => {
        const w = shallowMount(BRadioButton, { props })
        const { checked } = w.get('input').element as HTMLInputElement
        expect(w.get('label').classes(stateClass('radio-button', 'checked'))).toBe(checked)
    })

    it.each(values)('is colored only if the input is checked: %s', (_, props) => {
        const w = shallowMount(BRadioButton, { props })
        const { checked } = w.get('input').element as HTMLInputElement
        expect(w.get('label').classes(stateClass('radio-button', 'type:primary'))).toBe(checked)
    })
})
