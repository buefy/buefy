import { h } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BColorpicker from '@components/colorpicker/Colorpicker.vue'
import BDropdown from '@components/dropdown/Dropdown.vue'
import BField from '@components/field/Field.vue'
import Palette from './ColorpickerHSLRepresentationTriangle.vue'
import Color from '../../utils/color'
import { BuefyOptions } from '@utils/BuefyOptions'
import { isMobile } from '@utils/helpers'
import { part, stateClass } from '../../../test-adapters/parts'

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
        // it opens after the click that may follow the focus
        const wait = () => new Promise((resolve) => setTimeout(resolve, 5))

        afterEach(() => {
            wrapper?.unmount()
            vi.useRealTimers()
        })

        it('opens when the default trigger button gets keyboard focus', async () => {
            render()
            await wrapper.find(`${part('dropdown.trigger')} button`).trigger('focus')
            await wait()
            expect(isOpen()).toBe(true)
            expect(wrapper.emitted('active-change')).toEqual([[true]])
        })

        it('stays open when a label focuses the trigger and clicks it', async () => {
            render()
            const button = wrapper.find<HTMLButtonElement>(`${part('dropdown.trigger')} button`)
            button.element.focus()
            button.element.click()
            await wait()
            expect(isOpen()).toBe(true)
            expect(wrapper.emitted('active-change')).toEqual([[true]])
        })

        it('does not open on focus once it is disabled', async () => {
            render()
            const button = wrapper.find(`${part('dropdown.trigger')} button`)
            button.trigger('focus')
            await wrapper.setProps({ disabled: true })
            await wait()
            expect(wrapper.emitted('active-change')).toBeUndefined()
        })

        it('does not open on focus without open-on-focus', async () => {
            render({ openOnFocus: false })
            await wrapper.find(`${part('dropdown.trigger')} button`).trigger('focus')
            await wait()
            expect(isOpen()).toBe(false)
        })

        it('opens when an element of the trigger slot gets focus', async () => {
            render({}, { trigger: '<a class="my-trigger" tabindex="0">Pick</a>' })
            await wrapper.find('.my-trigger').trigger('focus')
            await wait()
            expect(isOpen()).toBe(true)
        })

        it('does not open when disabled', async () => {
            render({ disabled: true }, { trigger: '<a class="my-trigger" tabindex="0">Pick</a>' })
            await wrapper.find('.my-trigger').trigger('focus')
            await wait()
            expect(isOpen()).toBe(false)
        })

        it('leaves a mouse press to the click, which opens and then closes it', async () => {
            vi.useFakeTimers()
            render()
            const button = wrapper.find(`${part('dropdown.trigger')} button`)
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
            const button = wrapper.find(`${part('dropdown.trigger')} button`)
            await button.trigger('mousedown')
            vi.runAllTimers()
            await button.trigger('focus')
            vi.runAllTimers()
            expect(isOpen()).toBe(true)
        })

        it('ignores a press inside the picker, so trigger focus still opens it', async () => {
            render()
            wrapper.vm.togglePicker(true)
            await wrapper.vm.$nextTick()
            await wrapper.find(`${part('dropdown.menu')} input`).trigger('mousedown')
            wrapper.vm.togglePicker(false)
            await wrapper.vm.$nextTick()
            await wrapper.find(`${part('dropdown.trigger')} button`).trigger('focus')
            await wait()
            expect(isOpen()).toBe(true)
        })

        it('ignores a press on the trigger without open-on-focus', async () => {
            render({ openOnFocus: false })
            await wrapper.find(`${part('dropdown.trigger')} button`).trigger('mousedown')
            expect(wrapper.vm.isPointerFocus).toBe(false)
        })

        it('does not reopen on focus inside the picker', async () => {
            render()
            wrapper.vm.togglePicker(true)
            await wrapper.vm.$nextTick()
            const rgbInput = wrapper.find(`${part('dropdown.menu')} input`)
            expect(rgbInput.exists()).toBe(true)
            wrapper.vm.togglePicker(false)
            await wrapper.vm.$nextTick()
            await rgbInput.trigger('focus')
            await wait()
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
        const text = (props: object) =>
            mount(BColorpicker, { props }).get(part('colorpicker.value')).text()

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
            expect(wrapper.get(part('colorpicker.value')).text()).toBe('#112233')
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
                expect(wrapper.get(part('colorpicker.value')).text()).toBe(
                    `#ff0000${alpha.toString(16)}`,
                )
            }
        })

        it('should treat a later invalid value like an initial one', async () => {
            const wrapper = mount(BColorpicker, { props: { modelValue: '#ffffff' } })
            await wrapper.setProps({ modelValue: 'no color' })
            expect(wrapper.get(part('colorpicker.value')).text()).toBe(
                text({ modelValue: 'no color' }),
            )
        })
    })

    describe('look of the trigger button', () => {
        const getButton = (props: object, options: object = {}) =>
            mount(BColorpicker, { props, ...options }).get<HTMLElement>(
                `${part('dropdown.trigger')} button`,
            )

        it.each([
            [{ size: 'is-large' }, 'size:large'],
            [{ rounded: true }, 'rounded'],
            [{ loading: true }, 'loading'],
        ] as const)('follows %o', (props, state) => {
            const classes = getButton({}).classes()
            expect(classes).toHaveLength(1)
            expect(getButton(props).classes()).toEqual([...classes, stateClass('button', state)])
        })

        it('shows the icon before the color', () => {
            const icon = getButton({ icon: 'palette', iconPack: 'fas' }).get(
                `${part('icon')}:first-child i`,
            )
            expect(icon.classes()).toEqual(expect.arrayContaining(['fas', 'fa-palette']))
        })

        it('leaves the button rounded if that is the default of buttons', () => {
            const options = {
                global: { plugins: [[BuefyOptions, { defaultButtonRounded: true }]] },
            }
            expect(getButton({}, options).classes()).toContain(stateClass('button', 'rounded'))
        })

        it('keeps the props of the button that an app passes itself', () => {
            const attrs = { 'icon-left': 'eyedropper', type: 'is-dark' }
            const button = getButton({ icon: 'palette' }, { attrs })
            expect(button.get(`${part('icon')} i`).classes()).toContain('mdi-eyedropper')
            expect(button.classes()).toContain(stateClass('button', 'type:dark'))
        })

        // Bulma only makes the text transparent
        it('hides the shadow of the text while it is loading', () => {
            const { style } = getButton({ modelValue: '#223344', loading: true }).element
            expect(style.textShadow).toBe('none')
            expect(style.getPropertyValue('--colorpicker-loading-color')).toBe('#FFFFFF')
        })
    })

    describe('mobile-native on a mobile device', () => {
        const render = (props: object = {}, options: object = {}) => {
            vi.spyOn(isMobile, 'any').mockReturnValue(true)
            return mount(BColorpicker, {
                props: { modelValue: '#ff0000', mobileNative: true, ...props },
                ...options,
            })
        }

        afterEach(() => {
            vi.restoreAllMocks()
        })

        it('should show the native picker with the value', async () => {
            const wrapper = render()
            const input = wrapper.get<HTMLInputElement>('input[type="color"]')
            expect(input.element.value).toBe('#ff0000')
            await wrapper.setProps({ modelValue: { red: 0, green: 0, blue: 255 } })
            expect(input.element.value).toBe('#0000ff')
        })

        it('should emit a color, and keep the transparency', async () => {
            const wrapper = render({ modelValue: '#ff000080', alpha: true })
            const input = wrapper.get('input')
            expect(input.element.value).toBe('#ff0000')
            await input.setValue('#00ff00')
            const [[color]] = wrapper.emitted<[Color]>('update:modelValue')!
            expect(Color.isColor(color)).toBe(true)
            expect(color.toString('hexa')).toBe('#00ff0080')
        })

        it('should emit a visible color when there was no value', async () => {
            const wrapper = render({ modelValue: undefined })
            await wrapper.get('input').setValue('#00ff00')
            const [[color]] = wrapper.emitted<[Color]>('update:modelValue')!
            expect(color.toString('hexa')).toBe('#00ff00ff')
        })

        it('should show the icon', () => {
            const icon = render({ icon: 'palette', iconPack: 'fas' }).get(
                `${part('input.icon', 'side:left')} i`,
            )
            expect(icon.classes()).toEqual(expect.arrayContaining(['fas', 'fa-palette']))
        })

        it('should emit focus and blur', async () => {
            const wrapper = render()
            await wrapper.get('input').trigger('focus')
            await wrapper.get('input').trigger('blur')
            expect(wrapper.emitted('focus')).toHaveLength(1)
            expect(wrapper.emitted('blur')).toHaveLength(1)
        })

        it('should disable the input', async () => {
            const wrapper = render({ disabled: true })
            expect(wrapper.get('input').element.disabled).toBe(true)
        })

        it('should pass attributes to the input, which stays a color input', () => {
            const attrs = {
                class: 'mine',
                'aria-label': 'Color',
                name: 'color',
                type: 'text',
                autocomplete: 'on',
            }
            const wrapper = render({}, { attrs })
            expect(wrapper.classes()).toContain('mine')
            expect(wrapper.get('input').classes()).not.toContain('mine')
            expect(wrapper.get('input').attributes()).toMatchObject({
                'aria-label': 'Color',
                name: 'color',
                type: 'color',
                autocomplete: 'on',
            })
        })

        it('should show the usual picker when it is inline', () => {
            const wrapper = render({ inline: true })
            expect(wrapper.find('input[type="color"]').exists()).toBe(false)
            expect(wrapper.findComponent(BDropdown).exists()).toBe(true)
        })
    })

    describe('attributes', () => {
        const attrs = { class: 'mine', style: 'margin: 1px;', id: 'color' }

        it('should set class, style and id on the root, and others on the button', async () => {
            const onClick = vi.fn()
            const wrapper = mount(BColorpicker, {
                attrs: { ...attrs, 'aria-label': 'Color', value: 'x', onClick },
            })
            expect(wrapper.element.matches(`${part('colorpicker')}.mine`)).toBe(true)
            expect(wrapper.attributes()).toMatchObject({ style: attrs.style, id: attrs.id })
            expect(wrapper.attributes()).not.toHaveProperty('aria-label')

            const button = wrapper.get(`${part('dropdown.trigger')} button`)
            expect(button.attributes('aria-label')).toBe('Color')
            expect(button.attributes()).not.toHaveProperty('id')
            expect(button.attributes()).not.toHaveProperty('value')
            expect(button.classes()).not.toContain('mine')
            await button.trigger('click')
            expect(onClick).toHaveBeenCalledTimes(1)
        })

        it('should set all of them on the button without compat-fallthrough', () => {
            const wrapper = mount(BColorpicker, { attrs, props: { compatFallthrough: false } })
            expect(wrapper.classes()).not.toContain('mine')
            expect(wrapper.attributes()).not.toHaveProperty('id')
            const button = wrapper.get(`${part('dropdown.trigger')} button`)
            expect(button.classes()).toContain('mine')
            expect(button.attributes('id')).toBe('color')
            expect(button.attributes('style')).toContain('margin: 1px')
            // the color of the button stays
            expect(button.attributes('style')).toContain('background-color')
        })

        it.each([true, false])(
            'should follow changes (compat-fallthrough: %s)',
            async (compatFallthrough) => {
                const wrapper = mount(BColorpicker, {
                    props: { compatFallthrough },
                    attrs: { title: 'first' },
                })
                await wrapper.setProps({ title: 'second' } as object)
                expect(wrapper.get('button').attributes('title')).toBe('second')
            },
        )

        it.each([
            ['the button', {}, {}, 'BUTTON'],
            ['the root when inline', { inline: true }, {}, 'DIV'],
            ['the root with a trigger slot', {}, { trigger: () => 'Pick' }, 'DIV'],
        ])('should set the id of a field label on %s', (_, props, slots, tag) => {
            const wrapper = mount(BField, {
                props: { label: 'Color', labelFor: 'color' },
                slots: { default: () => h(BColorpicker, { id: 'color', ...props }, slots) },
            })
            expect(wrapper.findAll('#color').map((el) => el.element.tagName)).toEqual([tag])
        })
    })

    it('should render the header slot', () => {
        const wrapper = mount(BColorpicker, { slots: { header: 'Pick one' } })
        expect(wrapper.get(part('colorpicker.header')).text()).toBe('Pick one')
    })

    it('should warn about an unknown representation', () => {
        const { validator } = BColorpicker.props.representation
        expect(['triangle', 'square', 'circle'].map(validator)).toEqual([true, true, false])
    })
})
