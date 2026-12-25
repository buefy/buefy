import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BColorpicker from '@components/colorpicker/Colorpicker.vue'
import BDropdown from '@components/dropdown/Dropdown.vue'
import Palette from './ColorpickerHSLRepresentationTriangle.vue'
import Color from '../../utils/color'
import { isMobile } from '@utils/helpers'

describe('BColorpicker', () => {
    it('ignores palette input after the open color picker is disabled', async () => {
        const wrapper = mount(BColorpicker, {
            props: { modelValue: '#ff0000' },
        })
        try {
            wrapper.vm.togglePicker(true)
            await wrapper.vm.$nextTick()
            const palette = wrapper.findComponent(Palette)
            expect(palette.exists()).toBe(true)

            await wrapper.setProps({ disabled: true })
            palette.vm.$emit('input', new Color('#00ff00'))
            expect(wrapper.emitted('update:modelValue')).toBeUndefined()
        } finally {
            wrapper.unmount()
        }
    })

    it('render correctly', () => {
        const wrapper = shallowMount(BColorpicker, {
            global: {
                stubs: {
                    // to better reproduce the legacy snapshot
                    'b-button': false,
                    'b-dropdown': false,
                    'b-dropdown-item': false,
                    'b-field': false,
                    'b-field-body': false,
                },
            },
        })

        expect(wrapper.html()).toMatchSnapshot()
    })

    // #4105
    describe('open-on-focus', () => {
        let wrapper: VueWrapper<InstanceType<typeof BColorpicker>>

        const render = (props = {}, slots = {}) => {
            wrapper = mount(BColorpicker, {
                props: { modelValue: '#ff0000', openOnFocus: true, ...props },
                slots,
                attachTo: document.body,
            })
            return wrapper
        }
        const isOpen = () => wrapper.findComponent(BDropdown).vm.isActive

        afterEach(() => {
            wrapper?.unmount()
            vi.useRealTimers()
        })

        it('opens when the default trigger button gets keyboard focus', async () => {
            render()
            await wrapper.find('.dropdown-trigger button').trigger('focus')
            expect(isOpen()).toBe(true)
            expect(wrapper.emitted('active-change')).toEqual([[true]])
        })

        it('does not open on focus without open-on-focus', async () => {
            render({ openOnFocus: false })
            await wrapper.find('.dropdown-trigger button').trigger('focus')
            expect(isOpen()).toBe(false)
        })

        it('opens when an element of the trigger slot gets focus', async () => {
            render({}, { trigger: '<a class="my-trigger" tabindex="0">Pick</a>' })
            await wrapper.find('.my-trigger').trigger('focus')
            expect(isOpen()).toBe(true)
        })

        it('does not open when disabled', async () => {
            render({ disabled: true }, { trigger: '<a class="my-trigger" tabindex="0">Pick</a>' })
            await wrapper.find('.my-trigger').trigger('focus')
            expect(isOpen()).toBe(false)
        })

        it('leaves a mouse press to the click, which opens and then closes it', async () => {
            vi.useFakeTimers()
            render()
            const button = wrapper.find('.dropdown-trigger button')
            // a press focuses the button before its click
            await button.trigger('mousedown')
            await button.trigger('focus')
            await button.trigger('click')
            vi.runAllTimers()
            await wrapper.vm.$nextTick()
            expect(isOpen()).toBe(true)

            await button.trigger('mousedown')
            await button.trigger('click')
            vi.runAllTimers()
            await wrapper.vm.$nextTick()
            expect(isOpen()).toBe(false)
        })

        it('opens on a later keyboard focus after a mouse press', async () => {
            vi.useFakeTimers()
            render()
            const button = wrapper.find('.dropdown-trigger button')
            await button.trigger('mousedown')
            vi.runAllTimers()
            await button.trigger('focus')
            expect(isOpen()).toBe(true)
        })

        it('ignores a press inside the picker, so trigger focus still opens it', async () => {
            render()
            wrapper.vm.togglePicker(true)
            await wrapper.vm.$nextTick()
            await wrapper.find('.dropdown-menu input').trigger('mousedown')
            wrapper.vm.togglePicker(false)
            await wrapper.vm.$nextTick()
            await wrapper.find('.dropdown-trigger button').trigger('focus')
            expect(isOpen()).toBe(true)
        })

        it('ignores a press on the trigger without open-on-focus', async () => {
            render({ openOnFocus: false })
            await wrapper.find('.dropdown-trigger button').trigger('mousedown')
            expect(wrapper.vm.isPointerFocus).toBe(false)
        })

        it('does not reopen on focus inside the picker', async () => {
            render()
            wrapper.vm.togglePicker(true)
            await wrapper.vm.$nextTick()
            const rgbInput = wrapper.find('.dropdown-menu input')
            expect(rgbInput.exists()).toBe(true)
            wrapper.vm.togglePicker(false)
            await wrapper.vm.$nextTick()
            await rgbInput.trigger('focus')
            expect(isOpen()).toBe(false)
        })
    })

    describe('closing', () => {
        it('closes on Escape without close-on-click', async () => {
            const wrapper = mount(BColorpicker, {
                props: { modelValue: '#ff0000' },
                attachTo: document.body,
            })
            wrapper.vm.togglePicker(true)
            await wrapper.vm.$nextTick()
            document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape' }))
            await wrapper.vm.$nextTick()
            expect(wrapper.findComponent(BDropdown).vm.isActive).toBe(false)
            wrapper.unmount()
        })

        it('closes with togglePicker(false) without close-on-click', async () => {
            const wrapper = mount(BColorpicker, { props: { modelValue: '#ff0000' } })
            wrapper.vm.togglePicker(true)
            await wrapper.vm.$nextTick()
            wrapper.vm.togglePicker(false)
            await wrapper.vm.$nextTick()
            expect(wrapper.findComponent(BDropdown).vm.isActive).toBe(false)
            wrapper.unmount()
        })

        it('toggles with togglePicker() without an argument', async () => {
            const wrapper = mount(BColorpicker, { props: { modelValue: '#ff0000' } })
            const dropdown = wrapper.findComponent(BDropdown)
            wrapper.vm.togglePicker()
            await wrapper.vm.$nextTick()
            expect(dropdown.vm.isActive).toBe(true)
            wrapper.vm.togglePicker()
            await wrapper.vm.$nextTick()
            expect(dropdown.vm.isActive).toBe(false)
            wrapper.unmount()
        })

        // mobile-native on a mobile device renders no dropdown
        it('ignores togglePicker and focus without a dropdown', async () => {
            vi.spyOn(isMobile, 'any').mockReturnValue(true)
            try {
                const wrapper = mount(BColorpicker, {
                    props: { modelValue: '#ff0000', mobileNative: true, openOnFocus: true },
                })
                expect(wrapper.findComponent(BDropdown).exists()).toBe(false)
                expect(() => wrapper.vm.togglePicker(true)).not.toThrow()
                expect(wrapper.vm.isTriggerEvent(new Event('focus'))).toBe(false)
                wrapper.unmount()
            } finally {
                vi.restoreAllMocks()
            }
        })

        // #4104: close-on-click is deprecated and has no effect
        it('stays open after a color is picked even with close-on-click', async () => {
            const wrapper = mount(BColorpicker, {
                props: { modelValue: '#ff0000', closeOnClick: true },
            })
            wrapper.vm.togglePicker(true)
            await wrapper.vm.$nextTick()
            wrapper.findComponent(Palette).vm.$emit('input', new Color('#00ff00'))
            await wrapper.vm.$nextTick()
            expect(wrapper.findComponent(BDropdown).vm.isActive).toBe(true)
            wrapper.unmount()
        })
    })

    describe('value', () => {
        const text = (props: object) => mount(BColorpicker, { props }).get('.color-name').text()

        it.each([
            ['#ff000080', '#ff000080'],
            ['#ff0000', '#ff0000'],
            ['#ff000000', '#ff000000'],
            // without alpha, an object is opaque, like a text
            [{ red: 255, green: 0, blue: 0 }, '#ff0000'],
            [{ red: 255, green: 0, blue: 0, alpha: 0 }, '#ff000000'],
        ])('should show %o as %s', (modelValue, expected) => {
            expect(text({ modelValue, alpha: true })).toBe(expected)
        })

        it('should use the parser for later values too', async () => {
            const colorParser = (value: string | object) =>
                Color.parse(value === 'brand' ? '#112233' : value)
            const wrapper = mount(BColorpicker, { props: { modelValue: '#ffffff', colorParser } })
            await wrapper.setProps({ modelValue: 'brand' })
            expect(wrapper.get('.color-name').text()).toBe('#112233')
        })

        it('should keep updating with a parser that returns the same color', async () => {
            const wrapper = mount(BColorpicker, {
                props: {
                    modelValue: '#ff0000',
                    alpha: true,
                    colorParser: (value: string | object) =>
                        value instanceof Color ? value : Color.parse(value),
                    'onUpdate:modelValue': (modelValue) => wrapper.setProps({ modelValue }),
                },
            })
            for (const alpha of [200, 100]) {
                wrapper.vm.updateAlpha(alpha)
                await wrapper.vm.$nextTick()
                expect(wrapper.props('modelValue')).toMatchObject({ red: 255, alpha })
                expect(wrapper.get('.color-name').text()).toBe(`#ff0000${alpha.toString(16)}`)
            }
        })

        it('should treat a later invalid value like an initial one', async () => {
            const wrapper = mount(BColorpicker, { props: { modelValue: '#ffffff' } })
            await wrapper.setProps({ modelValue: 'no color' })
            expect(wrapper.get('.color-name').text()).toBe(text({ modelValue: 'no color' }))
        })
    })

    it('should render the header slot', () => {
        const wrapper = mount(BColorpicker, { slots: { header: 'Pick one' } })
        expect(wrapper.get('.colorpicker-header').text()).toBe('Pick one')
    })
})
