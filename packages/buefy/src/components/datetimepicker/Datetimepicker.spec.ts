import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { createSSRApp, defineComponent, h } from 'vue'
import { renderToString } from '@vue/server-renderer'
import { flushPromises, shallowMount, mount } from '@vue/test-utils'
import type { DOMWrapper, VueWrapper } from '@vue/test-utils'
import config from '@utils/config'
import Field from '@components/field/Field.vue'
import Datepicker from '@components/datepicker/Datepicker.vue'
import Datetimepicker from '@components/datetimepicker/Datetimepicker.vue'
import Timepicker from '@components/timepicker/Timepicker.vue'
import { part } from '../../../test-adapters/parts'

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

    describe('typed text in the order of the locale', () => {
        const type = async (text: string, props: Record<string, unknown>) => {
            // a value makes the picker use the seconds in its format
            const picker = mount(Datetimepicker, { props: { modelValue: null, ...props } })
            await picker.setProps({ modelValue: new Date(2019, 0, 31, 8, 15, 20) })
            const input = picker.find('input')
            input.element.value = text
            await input.trigger('change')
            const [value] = picker.emitted('update:modelValue')!.slice(-1)[0] as [Date | null]
            return value
        }
        const enableSeconds = { enableSeconds: true }

        it.each([
            ['en-GB', '07/06/2020, 21:30'],
            ['fr-FR', '07/06/2020 21:30'],
            ['de-DE', '7.6.2020, 21:30'],
            ['da-DK', '7.6.2020 21.30'],
            ['fr-CA', '2020-06-07 21 h 30'],
            ['bg-BG', '7.06.2020 г., 21:30'],
            ['vi', '21:30 7/6/2020'],
            // not in the format of the locale
            ['sv-SE', '2020-06-07 9:30 PM'],
            ['en-US', '6/7/2020, 9:30 PM'],
        ])('can leave out the seconds in %s', async (locale, text) => {
            expect(await type(text, { locale, timepicker: enableSeconds })).toEqual(
                new Date(2020, 5, 7, 21, 30),
            )
        })

        it.each([
            ['en-GB', '07/06/2020', undefined],
            ['en-GB', '07/06/2020', enableSeconds],
            ['de-DE', '7.6.2020', undefined],
            ['bg-BG', '7.06.2020 г.', undefined],
            ['sv-SE', '2020-06-07', undefined],
            ['en-US', '6/7/2020', undefined],
            // writes the time first
            ['vi', '7/6/2020', undefined],
        ])('keeps the time for a date without one in %s', async (locale, text, timepicker) => {
            expect(await type(text, { locale, timepicker })).toEqual(
                new Date(2020, 5, 7, 8, 15, 20),
            )
        })

        it.each(['sv-SE', 'en-CA', 'en-US'])(
            'does not ignore a time zone in %s',
            async (locale) => {
                const value = await type('2020-06-07 21:30 GMT', {
                    locale,
                    timepicker: enableSeconds,
                })
                expect(value).toEqual(new Date(Date.UTC(2020, 5, 7, 21, 30)))
            },
        )

        it.each([undefined, enableSeconds])(
            'reads both digits of a day in Korean (%j)',
            async (timepicker) => {
                for (const text of ['2020-12-25 21:30', '2020. 12. 25. 오후 9:30']) {
                    expect(await type(text, { locale: 'ko-KR', timepicker })).toEqual(
                        new Date(2020, 11, 25, 21, 30),
                    )
                }
            },
        )

        it.each([
            ['en-GB', '07/06/2020, 9:30 PM', 21],
            ['en-GB', '07/06/2020 9:30pm', 21],
            ['en-GB', '07/06/2020, PM 9:30', 21],
            ['en-GB', '07/06/2020, 21:30 PM', 21],
            ['en-GB', '07/06/2020, 9:30 AM', 9],
            ['en-GB', '07/06/2020, 12:30 AM', 0],
            ['en-GB', '07/06/2020, 12:30 PM', 12],
            ['sv-SE', '2020-06-07 9:30 PM', 21],
            ['sv-SE', '2020-06-07 9:30 em', 21],
            ['es-ES', '7/6/2020, 9:30 p. m.', 21],
            ['fr-CA', '2020-06-07 9 h 30 p.m.', 21],
            ['ja-JP', '2020/6/7 午後9:30', 21],
            // the German word for "on"
            ['de-DE', 'am 7.6.2020 um 12:30', 12],
            ['de-DE', 'am 7.6.2020, 12:30 Uhr', 12],
            ['bg-BG', '7.06.2020 г., 12:30 ч.', 12],
        ])('reads AM and PM with a 24-hour clock in %s: "%s"', async (locale, text, hours) => {
            expect(await type(text, { locale })).toEqual(new Date(2020, 5, 7, hours, 30))
        })

        it('reads PM after the seconds with a 24-hour clock', async () => {
            const props = { locale: 'en-GB', timepicker: enableSeconds }
            expect(await type('07/06/2020, 9:30:45 PM', props)).toEqual(
                new Date(2020, 5, 7, 21, 30, 45),
            )
        })

        it('reads a date that only makes sense with the month first', async () => {
            expect(await type('12/25/2020, 21:30', { locale: 'en-GB' })).toEqual(
                new Date(2020, 11, 25, 21, 30),
            )
        })

        it('still reads the seconds', async () => {
            const props = { locale: 'en-GB', timepicker: enableSeconds }
            expect(await type('07/06/2020, 21:30:45', props)).toEqual(
                new Date(2020, 5, 7, 21, 30, 45),
            )
        })

        it.each([
            '07/06/2020, 21:',
            '07/06/2020, 25:30',
            '7.6.2020',
            '7/6',
            '7;6;2020',
            '7, 6, 2020',
            '0/6/2020',
            '21:30 07/06/2020',
            'Sun 07/06/2020',
            '07/06/2020 abc',
            '31/06/2020',
            '31/06/2020, 21:30',
        ])('is cleared for "%s" instead of swapping day and month', async (text) => {
            expect(await type(text, { locale: 'en-GB' })).toBe(null)
        })

        it.each([
            '7 June 2020 21:30',
            '2020-06-07 21:30',
            '7 Jun 20, 21:30',
            '21:30 7 June 2020',
            'June 7, 2020 21:30',
            '2020. 6. 7. 21:30',
            'June 7 20 21:30',
            '2020-06-07T21:30:00',
        ])('can have another unambiguous format, such as "%s"', async (text) => {
            expect(await type(text, { locale: 'en-GB' })).toEqual(new Date(2020, 5, 7, 21, 30))
        })
    })

    describe('the format of the timepicker in the text field', () => {
        const modelValue = new Date(2026, 0, 2, 15, 4, 5)
        const getText = (picker: VueWrapper) => picker.find('input').element.value

        it.each([
            [{ enableSeconds: true }, 'en-US', '1/2/2026, 3:04:05 PM'],
            [{ 'enable-seconds': '' }, 'en-US', '1/2/2026, 3:04:05 PM'],
            [{ hourFormat: '24' }, 'en-US', '1/2/2026, 15:04'],
            [{ 'hour-format': '24' }, 'en-US', '1/2/2026, 15:04'],
            [{ hourFormat: '12' }, 'en-GB', '02/01/2026, 03:04 pm'],
            [{ hourFormat: '12', enableSeconds: true }, 'de-DE', '2.1.2026, 03:04:05 PM'],
            [{ enableSeconds: false }, 'en-US', '1/2/2026, 3:04 PM'],
            [undefined, 'en-US', '1/2/2026, 3:04 PM'],
            [undefined, 'en-GB', '02/01/2026, 15:04'],
        ])('follows %j with a value from the start in %s', (timepicker, locale, text) => {
            const picker = mount(Datetimepicker, { props: { modelValue, locale, timepicker } })
            expect(getText(picker).replace(/\s/g, ' ')).toBe(text)
        })

        it('is the same with a value from the start and with a later one', async () => {
            const props = { locale: 'en-US', timepicker: { enableSeconds: true, hourFormat: '24' } }
            const early = mount(Datetimepicker, { props: { ...props, modelValue } })
            const late = mount(Datetimepicker, { props })
            await late.setProps({ modelValue })
            expect(getText(early)).toBe('1/2/2026, 15:04:05')
            expect(getText(late)).toBe('1/2/2026, 15:04:05')
            await early.setProps({ modelValue: new Date(2026, 0, 3, 9, 8, 7) })
            expect(getText(early)).toBe('1/3/2026, 09:08:07')
        })

        it('follows an option of the timepicker that changes', async () => {
            const picker = mount(Datetimepicker, { props: { modelValue, locale: 'en-US' } })
            await picker.setProps({ timepicker: { enableSeconds: true } })
            expect(getText(picker).replace(/\s/g, ' ')).toBe('1/2/2026, 3:04:05 PM')
            await picker.setProps({ timepicker: { hourFormat: '24' } })
            expect(getText(picker)).toBe('1/2/2026, 15:04')
            await picker.setProps({ timepicker: undefined, locale: 'en-GB' })
            expect(getText(picker)).toBe('02/01/2026, 15:04')
        })

        it.each(['en-US', 'en-GB', 'ja-JP', 'ko-KR', 'de-DE', 'ar-EG', 'zh-TW'])(
            'agrees with the timepicker inside in %s',
            (locale) => {
                for (const timepicker of [
                    undefined,
                    { hourFormat: '12' },
                    { hourFormat: '24', enableSeconds: true },
                ]) {
                    const picker = mount(Datetimepicker, { props: { locale, timepicker } })
                    const inside = picker.findComponent({ ref: 'timepicker' }).vm as InstanceType<
                        typeof Timepicker
                    >
                    expect(picker.vm.isHourFormat24()).toBe(inside.isHourFormat24)
                    expect(picker.vm.enableSeconds()).toBe(inside.enableSeconds)
                }
            },
        )

        it.each([
            ['ja-JP', '2026/1/2 午後3:04:05'],
            ['ko-KR', '2026. 1. 2. 오후 3:04:05'],
            ['en-US', '1/2/2026, 3:04:05 PM'],
        ])('reads its own text with a 12-hour clock in %s', async (locale, text) => {
            const timepicker = { hourFormat: '12', enableSeconds: true }
            const picker = mount(Datetimepicker, { props: { modelValue, locale, timepicker } })
            expect(getText(picker).replace(/\s/g, ' ')).toBe(text)
            const input = picker.find('input')
            input.element.value = getText(picker).replace('3:04:05', '4:05:06')
            await input.trigger('change')
            expect(picker.emitted('update:modelValue')!.slice(-1)[0]).toEqual([
                new Date(2026, 0, 2, 16, 5, 6),
            ])
        })

        it('keeps the defaults of an own timepicker of the app', async () => {
            const OwnTimepicker = defineComponent({
                extends: Timepicker,
                props: {
                    enableSeconds: { type: Boolean, default: true },
                    hourFormat: { type: String, default: '24' },
                },
            })
            const OwnDatetimepicker = defineComponent({
                components: { BTimepicker: OwnTimepicker },
                extends: Datetimepicker,
            })
            const picker = mount(OwnDatetimepicker, { props: { locale: 'en-US' } })
            await picker.setProps({ modelValue })
            expect(getText(picker)).toBe('1/2/2026, 15:04:05')
            const input = picker.find('input')
            input.element.value = '1/2/2026, 16:05:06'
            await input.trigger('change')
            expect(picker.emitted('update:modelValue')!.slice(-1)[0]).toEqual([
                new Date(2026, 0, 2, 16, 5, 6),
            ])
        })

        it('leaves the format to an own formatter and parser', async () => {
            const picker = mount(Datetimepicker, {
                props: {
                    modelValue,
                    locale: 'en-US',
                    timepicker: { enableSeconds: true },
                    datetimeFormatter: (date: Date) => `at ${date.getHours()}`,
                    datetimeParser: (text: string) => new Date(2026, 0, 2, +text.slice(3)),
                },
            })
            expect(getText(picker)).toBe('at 15')
            const input = picker.find('input')
            input.element.value = 'at 7'
            await input.trigger('change')
            expect(picker.emitted('update:modelValue')!.slice(-1)[0]).toEqual([
                new Date(2026, 0, 2, 7),
            ])
        })

        it('leaves the format to the formatter of the app', () => {
            config.defaultDatetimeFormatter = (date: Date) => `${date.getSeconds()} s`
            onTestFinished(() => {
                config.defaultDatetimeFormatter = null
            })
            const picker = mount(Datetimepicker, {
                props: { modelValue, locale: 'en-US', timepicker: { enableSeconds: true } },
            })
            expect(getText(picker)).toBe('5 s')
        })

        it('writes the same text on a server', async () => {
            const html = await renderToString(
                createSSRApp({
                    render: () =>
                        h(Datetimepicker, {
                            modelValue,
                            locale: 'en-US',
                            timepicker: { enableSeconds: true, hourFormat: '24' },
                        }),
                }),
            )
            expect(html.match(/<input[^>]*>/)![0]).toContain('value="1/2/2026, 15:04:05"')
        })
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
        // id defaults to the root of the datepicker, matching Datepicker's own
        // compatFallthrough default behavior
        expect(wrapper.find(part('datepicker')).attributes('id')).toBe('foo')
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
        await wrapper.find(`${part('datepicker.day')}[role="button"]`).trigger('click')
        expect(time()).toEqual([0, 0])

        const [hours, minutes] = wrapper.findAll(`${part('timepicker')} select`)
        await hours.setValue(11)
        expect(time()).toEqual([11, 30])

        await minutes.setValue(0)
        await hours.setValue(12)
        expect(time()).toEqual([12, 0])
        wrapper.unmount()
    })

    // #4690: it was read when the component was imported, before app.use() sets it
    it('follows defaultDatepickerNearbyMonthDays', () => {
        const nearbyMonthDays = () =>
            shallowMount(Datetimepicker).props('nearbyMonthDays') as boolean
        expect(nearbyMonthDays()).toBe(true)
        config.defaultDatepickerNearbyMonthDays = false
        try {
            expect(nearbyMonthDays()).toBe(false)
        } finally {
            config.defaultDatepickerNearbyMonthDays = true
        }
    })

    // https://github.com/buefy/buefy/issues/4724
    describe.each(['computer', 'phone'])('the input on a %s', (device) => {
        const mountInField = (attributes: string) => {
            if (device === 'phone') {
                const userAgent = vi.spyOn(navigator, 'userAgent', 'get')
                userAgent.mockReturnValue('Android')
                onTestFinished(() => userAgent.mockRestore())
            }
            const wrapper = mount(
                {
                    components: { BField: Field, BDatetimepicker: Datetimepicker },
                    template: `<b-field><b-datetimepicker editable ${attributes} /></b-field>`,
                },
                { attachTo: document.body },
            )
            onTestFinished(() => wrapper.unmount())
            const picker = wrapper.findComponent(Datetimepicker)
            const input = wrapper.find<HTMLInputElement>(
                device === 'phone' ? 'input[type="datetime-local"]' : 'input[type="text"]',
            )
            return { wrapper, picker, input }
        }

        it('gets the focus with focus()', async () => {
            const { picker, input } = mountInField('')
            picker.vm.focus()
            await picker.vm.$nextTick()
            expect(document.activeElement).toBe(input.element)
            input.element.blur()
            expect(picker.emitted('focus')).toHaveLength(1)
        })

        it('is validated by checkHtml5Validity()', async () => {
            const { wrapper, picker, input } = mountInField('required')
            expect(picker.vm.checkHtml5Validity()).toBe(false)
            expect(picker.vm.isValid).toBe(false)
            await picker.vm.$nextTick()
            await picker.vm.$nextTick()
            expect(wrapper.findAll(part('field.message')).map((help) => help.text())).toEqual([
                input.element.validationMessage,
            ])

            await input.setValue(device === 'phone' ? '2026-01-15T10:30' : '1/15/2026, 10:30 AM')
            expect(picker.vm.checkHtml5Validity()).toBe(true)
        })

        it('removes the message as soon as there is a value', async () => {
            const { wrapper, picker, input } = mountInField('required')
            picker.vm.checkHtml5Validity()
            await flushPromises()
            expect(wrapper.findAll(part('field.message'))).toHaveLength(1)

            await input.setValue(device === 'phone' ? '2026-01-15T10:30' : '1/15/2026, 10:30 AM')
            await input.trigger('change')
            await flushPromises()
            expect(wrapper.find(part('field.message')).exists()).toBe(false)
        })

        it('shows no message for a missing value before it loses the focus', async () => {
            const { wrapper, picker } = mountInField('required')
            picker.vm.computedValue = null
            await flushPromises()
            expect(wrapper.find(part('field.message')).exists()).toBe(false)
        })

        const leave = async (
            picker: VueWrapper<InstanceType<typeof Datetimepicker>>,
            input: DOMWrapper<HTMLInputElement>,
        ) => {
            input.element.focus()
            if (device === 'phone') input.element.blur()
            else picker.findComponent(Datepicker).vm.onActiveChange(false)
            await flushPromises()
        }

        it('shows one message after it loses the focus', async () => {
            const { wrapper, picker, input } = mountInField('required')
            await leave(picker, input)
            expect(picker.emitted('blur')).toHaveLength(1)
            expect(wrapper.findAll(part('field.message')).map((help) => help.text())).toEqual([
                input.element.validationMessage,
            ])
        })

        // https://github.com/buefy/buefy/issues/4728
        it('shows validation-message, and only that', async () => {
            const { wrapper, picker, input } = mountInField('required validation-message="Missing"')
            await leave(picker, input)
            const messages = () => wrapper.findAll(part('field.message')).map((help) => help.text())
            expect(messages()).toEqual(['Missing'])
            picker.vm.checkHtml5Validity()
            await flushPromises()
            expect(messages()).toEqual(['Missing'])
        })

        it('is not validated with use-html5-validation="false"', async () => {
            const { wrapper, picker, input } = mountInField(
                'required :use-html5-validation="false"',
            )
            expect(picker.vm.checkHtml5Validity()).toBe(false)
            await leave(picker, input)
            expect(picker.vm.isValid).toBe(true)
            expect(wrapper.find(part('field.message')).exists()).toBe(false)
        })
    })

    it('has no input to focus or validate with inline', async () => {
        const wrapper = mount(Datetimepicker, {
            props: { inline: true },
            attachTo: document.body,
        })
        wrapper.vm.focus()
        await wrapper.vm.$nextTick()
        expect(document.activeElement).toBe(document.body)
        expect(wrapper.vm.getElement()).toBeUndefined()
        expect(wrapper.vm.checkHtml5Validity()).toBe(false)
        wrapper.unmount()
    })
    it('follows the validation options of the datepicker inside', async () => {
        const wrapper = mount({
            components: { BField: Field, BDatetimepicker: Datetimepicker },
            template: `<b-field><b-datetimepicker editable required
                :datepicker="{ useHtml5Validation: false }" /></b-field>`,
        })
        wrapper.findComponent(Datepicker).vm.onActiveChange(false)
        await flushPromises()
        expect(wrapper.find(part('field.message')).exists()).toBe(false)
    })

    it('validates if only the datepicker inside should', async () => {
        const wrapper = mount({
            components: { BField: Field, BDatetimepicker: Datetimepicker },
            template: `<b-field><b-datetimepicker editable required :use-html5-validation="false"
                :datepicker="{ useHtml5Validation: true }" /></b-field>`,
        })
        const picker = wrapper.findComponent(Datetimepicker)
        expect(picker.vm.checkHtml5Validity()).toBe(false)
        await flushPromises()
        expect(picker.vm.isValid).toBe(false)
        expect(wrapper.findAll(part('field.message'))).toHaveLength(1)
    })

    it('prefers the validation-message of the datepicker inside', async () => {
        const wrapper = mount({
            components: { BField: Field, BDatetimepicker: Datetimepicker },
            template: `<b-field><b-datetimepicker editable required validation-message="A"
                :datepicker="{ validationMessage: 'B' }" /></b-field>`,
        })
        wrapper.findComponent(Datepicker).vm.onActiveChange(false)
        await flushPromises()
        expect(wrapper.findAll(part('field.message')).map((help) => help.text())).toEqual(['B'])
    })

    it.each(['a check', 'blur'])('removes the message of %s when a time is chosen', async (by) => {
        const wrapper = mount(
            {
                components: { BField: Field, BDatetimepicker: Datetimepicker },
                template:
                    '<b-field><b-datetimepicker editable required locale="en-GB" /></b-field>',
            },
            { attachTo: document.body },
        )
        if (by === 'blur') wrapper.findComponent(Datepicker).vm.onActiveChange(false)
        else wrapper.findComponent(Datetimepicker).vm.checkHtml5Validity()
        await flushPromises()
        expect(wrapper.findAll(part('field.message'))).toHaveLength(1)
        const [hours, minutes] = wrapper.findAll(`${part('timepicker')} select`)
        await hours.setValue(11)
        await minutes.setValue(30)
        await flushPromises()
        expect(wrapper.find(part('field.message')).exists()).toBe(false)
        wrapper.unmount()
    })

    it('focuses the element of an own template with _elementRef', async () => {
        const wrapper = mount(
            {
                extends: Datetimepicker,
                data: () => ({ _elementRef: 'mine' }),
                template: '<input ref="mine" />',
            },
            { attachTo: document.body },
        )
        ;(wrapper.vm as unknown as InstanceType<typeof Datetimepicker>).focus()
        await flushPromises()
        expect(document.activeElement).toBe(wrapper.element)
        wrapper.unmount()
    })

    it.each([
        ['a stub', { BDatepicker: true }],
        ['a plain input', { BDatepicker: { template: '<input />' } }],
    ])('has no input to focus if %s replaces the datepicker', async (_, stubs) => {
        const wrapper = mount(Datetimepicker, { global: { stubs } })
        expect(() => wrapper.vm.checkHtml5Validity()).not.toThrow()
        expect(wrapper.vm.getElement()).toBeUndefined()
        wrapper.unmount()
    })
})
