import { beforeEach, describe, expect, it } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import Datetimepicker from '@components/datetimepicker/Datetimepicker.vue'

let wrapper: VueWrapper<InstanceType<typeof Datetimepicker>>

describe('Datetimepicker', () => {
    beforeEach(() => {
        wrapper = shallowMount(Datetimepicker, {
            props: {
                locale: 'en-US',
            },
        })
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BDatetimepicker')
    })

    it('react accordingly when setting a new value', async () => {
        const date = new Date()
        await wrapper.setProps({ modelValue: date })

        expect(wrapper.vm.newValue).toEqual(date)
    })

    it('react accordingly when setting computedValue', async () => {
        const date = new Date()
        wrapper.vm.computedValue = date
        const valueEmitted = wrapper.emitted()['update:modelValue'][0]
        expect(valueEmitted).toContainEqual(date)
    })

    it('react accordingly when handling native picker', () => {
        const date = new Date(2020, 0, 1, 12, 30, 0)
        wrapper.vm.onChangeNativePicker({ target: { value: '2020-01-01T12:30' } })
        expect(wrapper.emitted()['update:modelValue']).toEqual([[date]])
    })

    it('react accordingly when handling native picker clear', () => {
        wrapper.vm.onChangeNativePicker({ target: { value: '' } })
        expect(wrapper.emitted()['update:modelValue']).toEqual([[null]])
    })

    it('react accordingly when setting minDateTime prop and computedValue', async () => {
        const min = new Date(2019, 9, 20, 8, 0, 0, 0)
        const date = new Date(2019, 9, 18, 0, 0, 0, 0)
        await wrapper.setProps({
            minDatetime: min,
        })
        wrapper.vm.computedValue = date
        const valueEmitted = wrapper.emitted()['update:modelValue'][0]
        expect(valueEmitted).toContainEqual(min)
    })

    it('react accordingly when setting maxDateTime prop and computedValue', async () => {
        const max = new Date(2019, 9, 18, 0, 0, 0, 0)
        const date = new Date(2019, 9, 20, 8, 0, 0, 0)
        await wrapper.setProps({
            maxDatetime: max,
        })
        wrapper.vm.computedValue = date
        const valueEmitted = wrapper.emitted()['update:modelValue'][0]
        expect(valueEmitted).toContainEqual(max)
    })

    describe('the time of a new day', () => {
        const evening = new Date(2020, 5, 6, 21, 30)
        const mountPicker = (props = {}) =>
            mount(Datetimepicker, { props: { locale: 'en-US', modelValue: evening, ...props } })
        const type = async (picker: ReturnType<typeof mountPicker>, text: string) => {
            const input = picker.find('input')
            input.element.value = text
            await input.trigger('change')
            return picker.emitted('update:modelValue')!.slice(-1)[0][0]
        }

        it.each(['6/8/2020, 12:00 AM', '8 June 2020 00:00'])(
            'can be midnight when "%s" is typed',
            async (text) => {
                expect(await type(mountPicker(), text)).toEqual(new Date(2020, 5, 8, 0, 0))
            },
        )

        it('can be midnight with a custom parser', async () => {
            const picker = mountPicker({ datetimeParser: () => new Date(2020, 5, 8) })
            expect(await type(picker, '2020/06/08 0h00')).toEqual(new Date(2020, 5, 8, 0, 0))
        })

        it('can be midnight in the native picker', () => {
            const picker = mountPicker()
            picker.vm.onChangeNativePicker({ target: { value: '2020-06-08T00:00' } })
            expect(picker.emitted('update:modelValue')).toEqual([[new Date(2020, 5, 8, 0, 0)]])
        })

        it('stays the same when only a date is typed', async () => {
            expect(await type(mountPicker(), '6/8/2020')).toEqual(new Date(2020, 5, 8, 21, 30))
        })

        it('stays the same when a day is clicked after typing', async () => {
            const picker = mountPicker()
            await type(picker, '6/8/2020, 12:00 AM')
            // what the calendar and the time picker do
            picker.vm.computedValue = new Date(2020, 5, 9, 21, 30)
            picker.vm.computedValue = new Date(2020, 5, 8)
            expect(picker.emitted('update:modelValue')!.slice(-1)[0]).toEqual([
                new Date(2020, 5, 8, 21, 30),
            ])
        })
    })

    it('should format date time', async () => {
        const datetimeToFormat = new Date(2019, 9, 1, 8, 30, 0, 0)
        wrapper = mount(Datetimepicker, {
            props: {
                locale: 'en-US',
                modelValue: datetimeToFormat,
            },
        })
        const datepicker = wrapper.findComponent({ ref: 'datepicker' })

        expect(datepicker.vm.formattedValue).toEqual('10/1/2019, 8:30 AM')

        await wrapper.setProps({
            datetimeFormatter: (date) => `${date.getFullYear()}`,
        })
        expect(datepicker.vm.formattedValue).toEqual('2019')
    })

    it('should format date time with seconds', () => {
        wrapper = mount(Datetimepicker, {
            props: {
                locale: 'en-US',
                timepicker: {
                    enableSeconds: true,
                },
            },
        })
        const datetimeToFormat = new Date(2019, 9, 1, 8, 30, 0, 0)
        const formattedDatetime = wrapper.vm.defaultDatetimeFormatter(datetimeToFormat)
        expect(formattedDatetime).toEqual('10/1/2019, 8:30:00 AM')
    })

    it('should format date time according init value', async () => {
        const date = new Date(2019, 9, 1, 8, 30, 0, 0)
        wrapper = mount(Datetimepicker, {
            props: {
                locale: 'en-US',
                modelValue: date,
            },
        })
        await wrapper.vm.$nextTick()
        expect(wrapper.find('input').element.value).toEqual('10/1/2019, 8:30 AM')
    })

    it('should parse date time', async () => {
        wrapper = mount(Datetimepicker, {
            props: {
                locale: 'en-US',
            },
        })
        const datepicker = wrapper.findComponent({ ref: 'datepicker' })

        let expectedDatetime = new Date(2019, 9, 1, 9, 30, 0, 0)
        datepicker.vm.onChange('2019-10-1 09:30')
        expect(wrapper.vm.computedValue).toEqual(expectedDatetime)

        expectedDatetime = new Date(2019, 9, 1, 9, 30, 0, 0)
        await wrapper.setProps({
            datetimeParser: () => expectedDatetime,
        })
        datepicker.vm.onChange('Whatever!')
        expect(datepicker.vm.computedValue).toEqual(expectedDatetime)
    })

    it('forwards native attributes to the underlying input, like Datepicker does', () => {
        wrapper = mount(Datetimepicker, {
            props: {
                locale: 'en-US',
            },
            attrs: {
                id: 'foo',
                name: 'foo',
            },
        })

        expect(wrapper.find('input').attributes('name')).toBe('foo')
        // id defaults to the root div.datepicker, matching Datepicker's own
        // compatFallthrough default behavior
        expect(wrapper.find('div.datepicker').attributes('id')).toBe('foo')
    })

    it('lets the datepicker prop override a native attribute with the same name', () => {
        wrapper = mount(Datetimepicker, {
            props: {
                locale: 'en-US',
                datepicker: {
                    name: 'bar',
                },
            },
            attrs: {
                name: 'foo',
            },
        })

        expect(wrapper.find('input').attributes('name')).toBe('bar')
    })
})
