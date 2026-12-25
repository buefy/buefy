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

    it('uses the default minutes for the first hour after picking a date', async () => {
        const wrapper = mount(Datetimepicker, {
            props: {
                locale: 'en-GB',
                inline: true,
                timepicker: { defaultMinutes: 30 },
                'onUpdate:modelValue': (modelValue) => wrapper.setProps({ modelValue }),
            },
        })
        const time = () => {
            const value = wrapper.props('modelValue') as Date
            return [value.getHours(), value.getMinutes()]
        }
        await wrapper.find('a.datepicker-cell.is-selectable').trigger('click')
        expect(time()).toEqual([0, 0])

        const [hours, minutes] = wrapper.findAll('.timepicker select')
        await hours.setValue(11)
        expect(time()).toEqual([11, 30])

        await minutes.setValue(0)
        await hours.setValue(12)
        expect(time()).toEqual([12, 0])
        wrapper.unmount()
    })
})
