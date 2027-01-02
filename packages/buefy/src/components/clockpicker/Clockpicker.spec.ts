import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BClockpicker from '@components/clockpicker/Clockpicker.vue'
import { part } from '../../../test-adapters/parts'

let wrapper: VueWrapper<InstanceType<typeof BClockpicker>>

describe('BClockpicker', () => {
    beforeEach(() => {
        wrapper = shallowMount(BClockpicker, {
            props: {
                locale: 'en-US',
            },
            global: {
                stubs: {
                    'b-dropdown': false,
                },
            },
        })
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BClockpicker')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('displays hours accordingly', async () => {
        expect(wrapper.vm.hoursDisplay).toBe('--')

        await wrapper.setProps({ hourFormat: '24' })
        await wrapper.setData({ hoursSelected: 5 })
        expect(wrapper.vm.hoursDisplay).toBe('05')
        await wrapper.setData({ hoursSelected: 10 })
        expect(wrapper.vm.hoursDisplay).toBe('10')
        await wrapper.setData({ hoursSelected: 15 })
        expect(wrapper.vm.hoursDisplay).toBe('15')

        await wrapper.setProps({ hourFormat: '12' })
        await wrapper.setData({
            meridienSelected: wrapper.vm.AM,
            hoursSelected: 5,
        })
        expect(wrapper.vm.hoursDisplay).toBe(5)
        await wrapper.setData({ hoursSelected: 10 })
        expect(wrapper.vm.hoursDisplay).toBe(10)
        await wrapper.setData({
            meridienSelected: wrapper.vm.PM,
            hoursSelected: 12,
        })
        expect(wrapper.vm.hoursDisplay).toBe(12)
        await wrapper.setData({ hoursSelected: 15 })
        expect(wrapper.vm.hoursDisplay).toBe(3)
    })

    it('displays minutes accordingly', async () => {
        expect(wrapper.vm.minutesDisplay).toBe('--')

        await wrapper.setData({ minutesSelected: 5 })
        expect(wrapper.vm.minutesDisplay).toBe('05')

        await wrapper.setData({ minutesSelected: 10 })
        expect(wrapper.vm.minutesDisplay).toBe('10')
    })

    it('return if face is disabled accordingly', async () => {
        await wrapper.setData({ isSelectingHour: true })
        expect(wrapper.vm.faceDisabledValues).toBe(wrapper.vm.isHourDisabled)

        await wrapper.setData({ isSelectingHour: false })
        expect(wrapper.vm.faceDisabledValues).toBe(wrapper.vm.isMinuteDisabled)
    })

    it('react accordingly when a value is selected', async () => {
        const value = 5

        await wrapper.setData({ isSelectingHour: true })
        wrapper.vm.onHoursChange = vi.fn()
        wrapper.vm.onClockInput(value)
        expect(wrapper.vm.hoursSelected).toBe(value)
        expect(wrapper.vm.onHoursChange).toHaveBeenCalledWith(value)

        await wrapper.setData({ isSelectingHour: false })
        wrapper.vm.onMinutesChange = vi.fn()
        wrapper.vm.onClockInput(value)
        expect(wrapper.vm.minutesSelected).toBe(value)
        expect(wrapper.vm.onMinutesChange).toHaveBeenCalledWith(value)
    })

    it('react accordingly when changing clock', async () => {
        await wrapper.setData({ isSelectingHour: false })
        wrapper.vm.onClockChange()
        await wrapper.setData({ isSelectingHour: true })
        wrapper.vm.onClockChange()
        expect(wrapper.vm.isSelectingHour).toBeFalsy()
    })
    it('react accordingly when changing meridien', async () => {
        wrapper.vm.onMeridienChange = vi.fn()
        await wrapper.setData({ meridienSelected: wrapper.vm.PM })
        wrapper.vm.onMeridienClick(wrapper.vm.PM)
        wrapper.vm.onMeridienClick(wrapper.vm.AM)
        expect(wrapper.vm.meridienSelected).toBe(wrapper.vm.AM)
        expect(wrapper.vm.onMeridienChange).toHaveBeenCalledWith(wrapper.vm.AM)
    })

    describe('with the keyboard', () => {
        const mountInline = (props = {}) =>
            mount(BClockpicker, {
                props: {
                    inline: true,
                    locale: 'en-US',
                    modelValue: new Date(2026, 0, 15, 15, 5),
                    ...props,
                },
            })
        const attributes = (wrapper: ReturnType<typeof mountInline>, name: string) =>
            wrapper.findAll(part('clockpicker.button')).map((button) => button.attributes(name))

        it('names the controls and tells their state', async () => {
            const wrapper = mountInline()
            expect(attributes(wrapper, 'role')).toEqual(Array(4).fill('button'))
            expect(attributes(wrapper, 'tabindex')).toEqual(Array(4).fill('0'))
            expect(attributes(wrapper, 'aria-label').slice(0, 2)).toEqual(['Hours 3', 'Min 05'])
            expect(attributes(wrapper, 'aria-pressed')).toEqual(['true', 'false', 'false', 'true'])
            const slider = () => wrapper.find('[role="slider"]').attributes()
            expect(slider()).toMatchObject({ 'aria-label': 'Hours', 'aria-valuetext': '3 PM' })

            await wrapper
                .findAll(part('clockpicker.button'))[1]
                .trigger('keydown', { key: 'Enter' })
            expect(attributes(wrapper, 'aria-pressed')).toEqual(['false', 'true', 'false', 'true'])
            expect(slider()).toMatchObject({ 'aria-label': 'Min', 'aria-valuetext': '05' })
        })

        it('shows 24 hours in the format of the clock', () => {
            const wrapper = mountInline({ hourFormat: '24' })
            expect(wrapper.find('[role="slider"]').attributes('aria-valuetext')).toBe('15')
        })

        it('changes AM and PM with Space', async () => {
            const wrapper = mountInline()
            await wrapper.findAll(part('clockpicker.button'))[2].trigger('keydown', { key: ' ' })
            const [[date]] = wrapper.emitted('update:modelValue') as [Date][]
            expect(date.getHours()).toBe(3)
        })

        it('stays at the hour until Enter', async () => {
            const wrapper = mountInline()
            const slider = wrapper.find('[role="slider"]')
            await slider.trigger('keydown', { key: 'ArrowUp' })
            const [[date]] = wrapper.emitted('update:modelValue') as [Date][]
            expect(date.getHours()).toBe(16)
            expect(wrapper.vm.isSelectingHour).toBe(true)
            await slider.trigger('keydown', { key: 'Enter' })
            await slider.trigger('keyup', { key: 'Enter' })
            expect(wrapper.vm.isSelectingHour).toBe(false)
        })

        it('has no stops when it is disabled', () => {
            const wrapper = mountInline({ disabled: true })
            expect(wrapper.find('[tabindex]').exists()).toBe(false)
            expect(attributes(wrapper, 'aria-disabled')).toEqual(Array(4).fill('true'))
        })
    })

    describe('with fallthrough behavior', () => {
        const attrs = {
            class: 'fallthrough-class',
            style: 'font-size: 2rem;',
            id: 'fallthrough-id',
        }

        it('should bind class, style, and id to the root div if compatFallthrough is true (default)', async () => {
            const wrapper = shallowMount(BClockpicker, {
                attrs,
                global: {
                    stubs: {
                        'b-dropdown': false,
                    },
                },
            })

            const root = wrapper.find(part('clockpicker'))
            expect(root.classes(attrs.class)).toBe(true)
            expect(root.attributes('style')).toBe(attrs.style)
            expect(root.attributes('id')).toBe(attrs.id)

            const input = wrapper.findComponent({ ref: 'input' })
            expect(input.classes(attrs.class)).toBe(false)
            expect(input.attributes('style')).toBeUndefined()
            expect(input.attributes('id')).toBeUndefined()
        })

        it('should bind class, style, and id to the underlying input if compatFallthrough is false', async () => {
            const wrapper = shallowMount(BClockpicker, {
                attrs,
                props: {
                    compatFallthrough: false,
                },
                global: {
                    stubs: {
                        'b-dropdown': false,
                    },
                },
            })

            const root = wrapper.find(part('clockpicker'))
            expect(root.classes(attrs.class)).toBe(false)
            expect(root.attributes('style')).toBeUndefined()
            expect(root.attributes('id')).toBeUndefined()

            const input = wrapper.findComponent({ ref: 'input' })
            expect(input.classes(attrs.class)).toBe(true)
            expect(input.attributes('style')).toBe(attrs.style)
            expect(input.attributes('id')).toBe(attrs.id)
        })
    })

    // the docs describe this: the clock has no hand for the seconds
    describe('enable-seconds', () => {
        const pick = async (props: object) => {
            const picker = mount(BClockpicker, {
                props: { locale: 'en-GB', modelValue: new Date(2026, 0, 1, 10, 20, 30), ...props },
            })
            const getTime = () =>
                picker
                    .emitted<[Date]>('update:modelValue')!
                    .slice(-1)[0][0]
                    .toTimeString()
                    .slice(0, 8)
            const input = picker.get('input')
            const face = picker.findComponent({ ref: 'clockpickerFace' })
            face.vm.$emit('input', 11)
            await picker.vm.$nextTick()
            return { input, getTime }
        }

        it('shows the seconds, and keeps them when the clock changes the time', async () => {
            const { input, getTime } = await pick({ enableSeconds: true })
            expect(input.element.value).toBe('11:20:30')
            expect(getTime()).toBe('11:20:30')
        })

        it('takes seconds that are typed', async () => {
            const { input, getTime } = await pick({ enableSeconds: true, editable: true })
            await input.setValue('12:34:56')
            await input.trigger('change')
            expect(getTime()).toBe('12:34:56')
        })

        it('sets the seconds to 0 without it, also with default-seconds', async () => {
            const { input, getTime } = await pick({ defaultSeconds: 15 })
            expect(input.element.value).toBe('11:20')
            expect(getTime()).toBe('11:20:00')
        })
    })
})
