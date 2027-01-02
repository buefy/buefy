import { defineComponent, h } from 'vue'
import type { Component } from 'vue'
import { mount, shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import BAutocomplete from '@components/autocomplete/Autocomplete.vue'
import BClockpicker from '@components/clockpicker/Clockpicker.vue'
import BColorpicker from '@components/colorpicker/Colorpicker.vue'
import BDatepicker from '@components/datepicker/Datepicker.vue'
import BDatetimepicker from '@components/datetimepicker/Datetimepicker.vue'
import BField from '@components/field/Field.vue'
import BInput from '@components/input/Input.vue'
import BNumberinput from '@components/numberinput/Numberinput.vue'
import BTaginput from '@components/taginput/Taginput.vue'
import BTimepicker from '@components/timepicker/Timepicker.vue'
import config from '@utils/config'
import FormElementMixin, { useFormElementMixin } from '@utils/FormElementMixin'
import { isMobile } from '@utils/helpers'
import { part } from '../../test-adapters/parts'

describe('FormElementMixin', () => {
    HTMLElement.prototype.insertAdjacentElement = vi.fn()

    // eslint-disable-next-line vue/one-component-per-file
    const component = defineComponent({
        mixins: [FormElementMixin],
        template: '<div class="b-component"></div>',
    })
    let wrapper: VueWrapper<InstanceType<typeof component>>

    beforeEach(() => {
        wrapper = shallowMount(component, {
            attachTo: document.body,
        })
    })

    it('is valid as default', () => {
        expect(wrapper.vm.isValid).toBeTruthy()
    })

    it('should set isFocused and emit focus event on onFocus', async () => {
        wrapper.vm.onFocus(new FocusEvent('focus'))
        await wrapper.vm.$nextTick()
        expect(wrapper.vm.isFocused).toBeTruthy()
        expect(wrapper.emitted().focus).toBeTruthy()
    })

    it('should reset isFocused and emit blur event on onBlur', async () => {
        wrapper.vm.checkHtml5Validity = vi.fn()
        wrapper.vm.onBlur(new FocusEvent('blur'))
        await wrapper.vm.$nextTick()
        expect(wrapper.vm.isFocused).toBeFalsy()
        expect(wrapper.emitted().blur).toBeTruthy()
        expect(wrapper.vm.checkHtml5Validity).toHaveBeenCalled()
    })

    it('should match icon size to field size for is-small and is-medium', async () => {
        await wrapper.setProps({ size: 'is-small' })
        expect(wrapper.vm.iconSize).toBe('is-small')

        await wrapper.setProps({ size: 'is-medium' })
        expect(wrapper.vm.iconSize).toBe('is-medium')
    })

    describe('focus()', () => {
        // eslint-disable-next-line vue/one-component-per-file
        const swapping = defineComponent({
            mixins: [FormElementMixin],
            data: () => ({ _elementRef: 'input', tag: 'input' }),
            template: '<component :is="tag" v-if="tag" ref="input" />',
        })

        // https://github.com/buefy/buefy/issues/4651
        it('focuses the element that replaces the current one', async () => {
            const wrapper = shallowMount(swapping, { attachTo: document.body })
            wrapper.vm.tag = 'textarea'
            wrapper.vm.focus()
            await wrapper.vm.$nextTick()
            expect(document.activeElement).toBe(wrapper.find('textarea').element)
            wrapper.unmount()
        })

        it('does nothing if the element is removed meanwhile', async () => {
            const wrapper = shallowMount(swapping, { attachTo: document.body })
            wrapper.vm.tag = ''
            wrapper.vm.focus()
            await wrapper.vm.$nextTick()
            expect(document.activeElement).toBe(document.body)

            wrapper.vm.focus()
            wrapper.unmount()
            await expect(wrapper.vm.$nextTick()).resolves.toBeUndefined()
        })
    })

    // https://github.com/buefy/buefy/issues/4187
    it('narrows getElement() to the given type parameter instead of the full element union', () => {
        // eslint-disable-next-line vue/one-component-per-file
        const narrowedComponent = defineComponent({
            mixins: [useFormElementMixin<HTMLInputElement>()],
            template: '<div class="b-component"></div>',
        })
        const narrowedWrapper = shallowMount(narrowedComponent, {
            attachTo: document.body,
        })

        // Type-only assertion: if `useFormElementMixin` stopped narrowing the
        // return type of `getElement()`, this would fail to type-check because
        // the full ConstraintValidationElement union isn't assignable to
        // `HTMLInputElement | undefined`.
        const element: HTMLInputElement | undefined = narrowedWrapper.vm.getElement()
        expect(element).toBeUndefined()
    })

    describe('status-icon', () => {
        const mountInField = (host: Component, props = {}) =>
            mount(BField, {
                props: { type: 'is-danger' },
                slots: { default: () => h(host, props) },
            })
        const statusIcons = (field: ReturnType<typeof mountInField>) =>
            field.findAll(part('input.icon', 'side:right')).length

        afterEach(() => {
            vi.restoreAllMocks()
            config.defaultStatusIcon = true
        })

        describe.each([
            ['Autocomplete', BAutocomplete, false],
            ['Clockpicker', BClockpicker, false],
            ['Clockpicker', BClockpicker, true],
            ['Datepicker', BDatepicker, false],
            ['Datepicker', BDatepicker, true],
            ['Datetimepicker', BDatetimepicker, false],
            ['Datetimepicker', BDatetimepicker, true],
            ['Numberinput', BNumberinput, false],
            ['Taginput', BTaginput, false],
            ['Timepicker', BTimepicker, false],
            ['Timepicker', BTimepicker, true],
            ['Colorpicker', BColorpicker, true],
        ] as [string, Component, boolean][])('of %s', (_, host, native) => {
            const props = { mobileNative: native }

            beforeEach(() => {
                vi.spyOn(isMobile, 'any').mockReturnValue(native)
            })

            it(`hides the icon only when it is false (native: ${native})`, () => {
                expect(statusIcons(mountInField(host, props))).toBe(1)
                expect(statusIcons(mountInField(host, { ...props, statusIcon: false }))).toBe(0)
            })

            it(`overrides defaultStatusIcon (native: ${native})`, () => {
                config.defaultStatusIcon = false
                expect(statusIcons(mountInField(host, props))).toBe(0)
                expect(statusIcons(mountInField(host, { ...props, statusIcon: true }))).toBe(1)
            })
        })

        it('reaches the color inputs of Colorpicker', () => {
            const picker = mount(BColorpicker, { props: { inline: true, statusIcon: false } })
            const inputs = picker.findAllComponents(BInput)
            expect(inputs.map((input) => input.props('statusIcon'))).toEqual([false, false, false])
        })

        it('can be set in the datepicker object of Datetimepicker', () => {
            const datepicker = { statusIcon: false }
            expect(statusIcons(mountInField(BDatetimepicker, { datepicker }))).toBe(0)
        })
    })
})
