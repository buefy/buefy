import { shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import BSelect from '@components/select/Select.vue'
import { part } from '../../../test-adapters/parts'

let wrapper: VueWrapper<InstanceType<typeof BSelect>>

describe('BSelect', () => {
    beforeEach(() => {
        wrapper = shallowMount(BSelect)
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BSelect')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('has a select element', () => {
        expect(wrapper.find('select').exists()).toBeTruthy()
    })

    it('emit input event with value when value change', async () => {
        await wrapper.setProps({ modelValue: true })
        expect(wrapper.vm.computedValue).toBeTruthy()
        wrapper.vm.computedValue = false
        const valueEmitted = wrapper.emitted()['update:modelValue'][0]
        expect(valueEmitted).toContainEqual(false)
    })

    describe('with fallthrough attributes', () => {
        const attrs = {
            class: 'fallthrough-class',
            style: 'font-size: 2rem;',
            id: 'fallthrough-id',
        }

        it('should apply class, style, and id to the root <div> element if compatFallthrough is true (default)', () => {
            const wrapper = shallowMount(BSelect, { attrs })

            const root = wrapper.find(`div${part('select.control')}`)
            expect(root.classes(attrs.class)).toBe(true)
            expect(root.attributes('style')).toBe(attrs.style)
            expect(root.attributes('id')).toBe(attrs.id)

            const select = wrapper.find({ ref: 'select' })
            expect(select.classes(attrs.class)).toBe(false)
            expect(select.attributes('style')).toBeUndefined()
            expect(select.attributes('id')).toBeUndefined()
        })

        it('should apply class, style, and id to the underlying <select> element if compatFallthrough is false', () => {
            const wrapper = shallowMount(BSelect, {
                attrs,
                props: {
                    compatFallthrough: false,
                },
            })

            const root = wrapper.find(`div${part('select.control')}`)
            expect(root.classes(attrs.class)).toBe(false)
            expect(root.attributes('style')).toBeUndefined()
            expect(root.attributes('id')).toBeUndefined()

            const select = wrapper.find({ ref: 'select' })
            expect(select.classes(attrs.class)).toBe(true)
            expect(select.attributes('style')).toBe(attrs.style)
            expect(select.attributes('id')).toBe(attrs.id)
        })
    })
})

// #4120: the placeholder option had no value attribute, so its value fell back
// to its text and a required select counted the placeholder as a choice
describe('BSelect required with a placeholder', () => {
    it('is invalid until an option is chosen', async () => {
        const wrapper = shallowMount(BSelect, {
            props: { modelValue: null, placeholder: 'Pick one', required: true },
            slots: { default: '<option value="a">A</option>' },
        })
        const select = wrapper.find('select').element as HTMLSelectElement
        expect(select.value).toBe('')
        expect(select.checkValidity()).toBe(false)

        await wrapper.setProps({ modelValue: 'a' })
        expect(select.checkValidity()).toBe(true)

        await wrapper.setProps({ modelValue: null })
        expect(select.value).toBe('')
        expect(select.checkValidity()).toBe(false)
    })

    it('is invalid with `multiple` too, and leaves the placeholder out of the value', async () => {
        // Vue says that `null` isn't an array
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        onTestFinished(() => warn.mockRestore())
        const wrapper = shallowMount(BSelect, {
            props: { modelValue: null, placeholder: 'Pick one', required: true, multiple: true },
            slots: { default: '<option value="a">A</option>' },
        })
        const select = wrapper.find('select').element as HTMLSelectElement
        expect(select.selectedOptions).toHaveLength(0)
        expect(select.checkValidity()).toBe(false)

        select.options[1].selected = true
        await wrapper.find('select').trigger('change')
        expect(wrapper.emitted('update:modelValue')).toEqual([[['a']]])
    })
})
