import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BDatepicker from '@components/datepicker/Datepicker.vue'

import config, { setOptions } from '@utils/config'
import { isMobile } from '@utils/helpers'
import { part } from '../../../test-adapters/parts'

let wrapper: VueWrapper<InstanceType<typeof BDatepicker>>

const newDate = (y: number, m: number, d: number) => {
    const date = new Date(Date.UTC(y, m, d))
    date.getDate = vi.fn(() => date.getUTCDate())
    date.getMonth = vi.fn(() => date.getUTCMonth())
    return date
}

const defaultMonthNames = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
]
const defaultDayNames = ['Su', 'M', 'Tu', 'W', 'Th', 'F', 'S']
const defaultFirstDayOfWeek = 0

const defaultProps = () => ({
    dayNames: config.defaultDayNames,
    monthNames: config.defaultMonthNames,
    focusedDate: newDate(2018, 7, 15),
})

describe('BDatepicker', () => {
    describe('month shown for a range', () => {
        const range = (...days: [number, number, number][]) => days.map((day) => new Date(...day))
        const mountRange = (modelValue: Date[] | null) =>
            mount(BDatepicker, {
                props: {
                    range: true,
                    inline: true,
                    dateCreator: () => new Date(2026, 11, 24),
                    modelValue,
                },
            })
        const shown = (picker: ReturnType<typeof mountRange>) => {
            const { year, month } = picker.vm.focusedDateData
            return [year, month]
        }

        it.each([
            ['no range', null],
            ['an empty range', []],
            ['another range', range([2026, 0, 3], [2026, 0, 9])],
        ])('is the start of a range that replaces %s', async (_, value) => {
            const picker = mountRange(value)
            await picker.setProps({ modelValue: range([2030, 4, 28], [2030, 5, 3]) })
            expect(shown(picker)).toEqual([2030, 4])
        })

        it.each([
            ['no range', null],
            ['an empty range', []],
        ])('is the start of a typed range that replaces %s', async (_, value) => {
            const picker = mountRange(value)
            await picker.setProps({
                inline: false,
                editable: true,
                dateParser: () => range([2030, 4, 28], [2030, 5, 3]) as unknown as Date,
            })
            await picker.find('input').setValue('May 28 - June 3')
            expect(picker.emitted('update:modelValue')).toBeTruthy()
            expect(shown(picker)).toEqual([2030, 4])
        })

        it('can be emptied by a custom parser that returns an empty list', async () => {
            const picker = mountRange(range([2030, 5, 1], [2030, 5, 3]))
            await picker.setProps({
                inline: false,
                editable: true,
                dateParser: () => [] as unknown as Date,
            })
            await picker.find('input').setValue('none')
            expect(picker.emitted('update:modelValue')).toEqual([[[]]])
        })

        it('does not change when a part of the new range is visible', async () => {
            const picker = mountRange(range([2030, 5, 1], [2030, 5, 3]))
            await picker.setProps({ modelValue: range([2030, 4, 28], [2030, 6, 3]) })
            expect(shown(picker)).toEqual([2030, 5])
        })

        it('does not change for an incomplete range, which empties the field', async () => {
            // the calendar can't draw such a range yet
            const picker = mount(BDatepicker, {
                props: { range: true, modelValue: range([2030, 4, 28], [2030, 5, 3]) },
                global: { stubs: { BDatepickerTable: true } },
            })
            expect(picker.find('input').element.value).not.toBe('')
            await picker.setProps({ modelValue: [null, null] as unknown as Date[] })
            expect(picker.find('input').element.value).toBe('')
        })

        it('does not change when the range is replaced by an equal one', async () => {
            const picker = mountRange(range([2030, 4, 1], [2030, 4, 3]))
            picker.vm.next()
            await picker.setProps({ modelValue: range([2030, 4, 1], [2030, 4, 3]) })
            expect(shown(picker)).toEqual([2030, 5])
        })

        it.each([
            ['end', 'next', null, 0],
            ['end', 'next', [], 0],
            ['start', 'prev', null, 10],
            ['start', 'prev', [], 10],
        ] as const)('is the month of the %s after %s() from %o', async (_, move, value, month) => {
            const picker = mountRange(value && [...value])
            await picker.setProps({
                'onUpdate:modelValue': (modelValue) =>
                    picker.setProps({ modelValue: [...(modelValue as Date[])] }),
            })
            const pick = (day: string) =>
                picker
                    .findAll(`${part('datepicker.day')}[role="button"]`)
                    .find((cell) => cell.text() === day)!
                    .trigger('click')

            await pick('15')
            picker.vm[move]()
            await picker.vm.$nextTick()
            await pick('16')

            expect(picker.emitted('update:modelValue')).toHaveLength(1)
            expect(picker.vm.focusedDateData.month).toBe(month)
        })

        it('does not change when the user picks days of the next month', async () => {
            const picker = mountRange([])
            await picker.setProps({
                nearbySelectableMonthDays: true,
                'onUpdate:modelValue': (modelValue) =>
                    picker.setProps({ modelValue: [...(modelValue as Date[])] }),
            })
            // the last row ends with January 8 and 9
            const cells = () => picker.findAll(`${part('datepicker.day')}[role="button"]`).slice(-2)

            await cells()[0].trigger('click')
            await cells()[1].trigger('click')

            expect(picker.props('modelValue')).toEqual(range([2027, 0, 8], [2027, 0, 9]))
            expect(shown(picker)).toEqual([2026, 11])
        })
    })

    describe('month shown without a value (#4285)', () => {
        const today = new Date(2026, 11, 24)
        const mountPicker = (props = {}) =>
            shallowMount(BDatepicker, { props: { dateCreator: () => new Date(today), ...props } })

        it.each([
            ['today without limits', {}, [2026, 11, 24]],
            ['today within the limits', { minDate: new Date(2026, 0, 1) }, [2026, 11, 24]],
            ['min-date when it is later', { minDate: new Date(2028, 2, 5) }, [2028, 2, 5]],
            ['max-date when it is earlier', { maxDate: new Date(2026, 5, 10) }, [2026, 5, 10]],
            [
                'min-date when focused-date is earlier',
                { focusedDate: new Date(2027, 0, 1), minDate: new Date(2028, 2, 5) },
                [2028, 2, 5],
            ],
            [
                'min-date for an empty range',
                { range: true, modelValue: [], minDate: new Date(2028, 2, 5) },
                [2028, 2, 5],
            ],
        ])('is %s', (_, props, [year, month, day]) => {
            expect(mountPicker(props).vm.focusedDateData).toEqual({ year, month, day })
        })

        it('keeps showing a value outside the limits', () => {
            const picker = mountPicker({
                modelValue: new Date(2025, 4, 6),
                minDate: new Date(2028, 2, 5),
            })
            expect(picker.vm.focusedDateData).toEqual({ year: 2025, month: 4, day: 6 })
        })

        it('follows limits that change, unless there is a value', async () => {
            const picker = mountPicker()
            await picker.setProps({ minDate: new Date(2028, 2, 5) })
            expect(picker.vm.focusedDateData).toEqual({ year: 2028, month: 2, day: 5 })
            await picker.setProps({ minDate: null, maxDate: new Date(2027, 5, 10) })
            expect(picker.vm.focusedDateData).toEqual({ year: 2027, month: 5, day: 10 })

            await picker.setProps({ modelValue: new Date(2027, 1, 1) })
            await picker.setProps({ minDate: new Date(2027, 3, 1) })
            expect(picker.vm.focusedDateData).toEqual({ year: 2027, month: 1, day: 1 })
        })

        it('stays on the month the user moved to when a limit changes around it', async () => {
            const picker = mountPicker({ minDate: new Date(2026, 0, 1) })
            picker.vm.next()
            await picker.setProps({ minDate: new Date(2026, 1, 1) })
            expect(picker.vm.focusedDateData).toMatchObject({ year: 2027, month: 0 })
        })

        it('returns to min-date after clearing the value', async () => {
            const picker = mountPicker({
                modelValue: new Date(2029, 0, 1),
                minDate: new Date(2028, 2, 5),
            })
            await picker.setProps({ modelValue: null })
            expect(picker.vm.focusedDateData).toEqual({ year: 2028, month: 2, day: 5 })
        })

        it.each([
            ['focused-date', {}, { year: 1990, month: 0, day: 1 }],
            [
                'min-date when focused-date is earlier',
                { minDate: new Date(2028, 2, 5) },
                { year: 2028, month: 2, day: 5 },
            ],
        ])('returns to %s after clearing the value', async (_, props, expected) => {
            const picker = mountPicker({
                modelValue: new Date(2029, 0, 1),
                focusedDate: new Date(1990, 0, 1),
                ...props,
            })
            await picker.setProps({ modelValue: null })
            expect(picker.vm.focusedDateData).toEqual(expected)
        })

        it('does not change the dates it is given', () => {
            const focusedDate = new Date(2026, 11, 24)
            mountPicker({ focusedDate, maxDate: new Date(2025, 5, 10) })
            expect(focusedDate).toEqual(new Date(2026, 11, 24))
        })
    })

    describe('typed text with a range', () => {
        const type = async (text: string, props?: object) => {
            const picker = mount(BDatepicker, {
                props: {
                    range: true,
                    editable: true,
                    locale: 'en-US',
                    dateCreator: () => new Date(2026, 11, 24),
                    ...props,
                },
            })
            await picker.find('input').setValue(text)
            const [[value]] = picker.emitted('update:modelValue')!
            return { value, text: picker.find('input').element.value }
        }
        const january = (day: number) => new Date(1990, 0, day, 12)

        it.each([
            ['1/1/1990 - 1/5/1990', [january(1), january(5)]],
            ['  1/1/1990  -  1/5/1990 ', [january(1), january(5)]],
            // in any order, as in the calendar
            ['1/5/1990 - 1/1/1990', [january(1), january(5)]],
            // not in the format of the locale
            ['January 1, 1990 - 1/5/1990', [new Date(1990, 0, 1), january(5)]],
            // one date stays one, as before
            ['1/1/1990', january(1)],
            ['1/1/1990 - ', january(1)],
            ['1/1/1990 - abc', null],
            ['1/1/1990 - 1/5/1990 - 1/9/1990', null],
            ['', null],
        ])('reads "%s"', async (text, expected) => {
            expect((await type(text)).value).toEqual(expected)
        })

        it('is not slow with a long row of spaces', async () => {
            const start = performance.now()
            expect((await type(`a${' '.repeat(100000)}b`)).value).toBe(null)
            expect(performance.now() - start).toBeLessThan(2000)
        })

        it.each([
            ['with dashes in the dates', { locale: 'sv-SE' }, '1990-01-01 - 1990-01-05'],
            ['of months', { type: 'month' }, '1/1990 - 5/1990'],
        ])('reads what it shows for a range %s', async (_, props, text) => {
            const result = await type(text, props)
            expect(result.value).toHaveLength(2)
            expect(result.text).toBe(text)
        })
    })

    describe('typed text with multiple dates', () => {
        const june = (day: number) => new Date(2020, 5, day, 12)
        const mountPicker = (props: object = {}) =>
            mount(BDatepicker, {
                props: {
                    multiple: true,
                    editable: true,
                    locale: 'en-US',
                    dateCreator: () => new Date(2026, 11, 24),
                    ...props,
                },
            })
        const type = async (text: string, props?: object) => {
            const picker = mountPicker(props)
            await picker.find('input').setValue(text)
            return picker.emitted('update:modelValue')!.map(([value]) => value)
        }

        it.each([
            ['6/7/2020', [june(7)]],
            ['6/7/2020, 6/9/2020', [june(7), june(9)]],
            ['6/7/2020,6/9/2020,', [june(7), june(9)]],
            // not in the format of the locale
            ['June 7, 2020', [new Date(2020, 5, 7)]],
            ['abc', null],
            ['', null],
        ])('reads "%s" as a list', async (text, expected) => {
            expect(await type(text)).toEqual([expected])
        })

        it('replaces the dates, because the text contains all of them', async () => {
            const modelValue = [june(7), june(9)]
            expect(await type('6/7/2020, 6/9/2020, 6/11/2020', { modelValue })).toEqual([
                [june(7), june(9), june(11)],
            ])
        })

        it('reads a list of months', async () => {
            expect(await type('6/2020, 8/2020', { type: 'month' })).toEqual([
                [new Date(2020, 5), new Date(2020, 7)],
            ])
        })

        it.each([
            ['a date', june(7), [june(7)]],
            ['a list', [june(7), june(8), june(9)], [june(7), june(8), june(9)]],
            ['an invalid list', [june(7), new Date(NaN)], null],
            ['an empty list', [], null],
            ['a list with null', [june(7), null], null],
        ])('accepts %s from a custom parser', async (_, parsed, expected) => {
            expect(await type('June', { dateParser: () => parsed })).toEqual([expected])
        })

        it('shows the month of the date and can be clicked afterwards', async () => {
            const picker = mountPicker({
                'onUpdate:modelValue': (modelValue: Date[]) => picker.setProps({ modelValue }),
            })
            await picker.find('input').setValue('6/7/2020')
            expect(picker.vm.focusedDateData).toEqual({ year: 2020, month: 5, day: 7 })

            const cells = picker.findAll(`${part('datepicker.day')}[role="button"]`)
            await cells.find((cell) => cell.text() === '9')!.trigger('click')
            expect(picker.props('modelValue')).toEqual([june(7), new Date(2020, 5, 9)])
        })

        it('gets a list from the native picker', () => {
            const picker = mountPicker()
            picker.vm.onChangeNativePicker({ target: { value: '2020-06-07' } })
            picker.vm.onChangeNativePicker({ target: { value: '' } })
            expect(picker.emitted('update:modelValue')).toEqual([[[new Date(2020, 5, 7)]], [null]])
        })
    })

    describe('with invalid value from config config', () => {
        beforeEach(() => {
            setOptions(
                Object.assign(config, {
                    defaultMonthNames: 'A string!',
                    defaultDayNames: 'A string!',
                    defaultFirstDayOfWeek: 'A string!',
                }),
            )

            wrapper = shallowMount(BDatepicker, {
                global: {
                    stubs: {
                        transition: true,
                    },
                },
            })
        })

        it('should have valid default values', () => {
            expect(wrapper.vm.firstDayOfWeek).toBe(0)
            expect(wrapper.vm.newMonthNames.length).toBe(defaultMonthNames.length)
            expect(wrapper.vm.newDayNames.length).toBe(defaultDayNames.length)
        })

        it('manage props validator', () => {
            const type = wrapper.vm.$options.props.type

            expect(type.type).toBe(String)
            expect(type.validator && type.validator('day')).toBeFalsy()
            expect(type.validator && type.validator('month')).toBeTruthy()
        })
    })

    beforeEach(() => {
        setOptions(
            Object.assign(config, {
                defaultMonthNames,
                defaultDayNames,
                defaultFirstDayOfWeek,
            }),
        )

        wrapper = shallowMount(BDatepicker, {
            props: {
                ...defaultProps(),
            },
            global: {
                stubs: {
                    transition: true,
                },
            },
        })

        wrapper.vm.updateInternalState = vi.fn(() => wrapper.vm.updateInternalState)
        wrapper.vm.togglePicker = vi.fn(() => wrapper.vm.togglePicker)
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BDatepicker')
    })

    it('render correctly', () => {
        wrapper = shallowMount(BDatepicker, {
            props: {
                ...defaultProps(),
            },
            global: {
                stubs: {
                    transition: true,
                    // reproduces a snapshot closer to the legacy one that
                    // depends on default slots rendered even if stubbed
                    bDropdown: false,
                    bDropdownItem: false,
                    bField: false,
                    bSelect: false,
                },
            },
        })
        wrapper.setProps({ dateCreator: () => newDate(2024, 8, 21) })
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('should have valid default values', () => {
        expect(wrapper.vm.firstDayOfWeek).toBe(0)
        expect(wrapper.vm.monthNames).toEqual(defaultMonthNames)
        expect(wrapper.vm.dayNames).toEqual(defaultDayNames)
    })

    it('react accordingly when setting computedValue', () => {
        const date = new Date()
        wrapper.vm.computedValue = date
        expect(wrapper.vm.updateInternalState).toHaveBeenCalledWith(date)
        expect(wrapper.vm.togglePicker).toHaveBeenCalled()
        expect(wrapper.emitted()['update:modelValue']).toBeTruthy()
    })

    it('react accordingly when handling native picker', () => {
        const date = new Date(2020, 0, 1)
        wrapper.vm.onChangeNativePicker({ target: { value: '2020-01-01' } })
        expect(wrapper.vm.updateInternalState).toHaveBeenCalledWith(date)
        expect(wrapper.vm.togglePicker).toHaveBeenCalled()
        expect(wrapper.emitted()['update:modelValue']).toBeTruthy()
    })

    it('react accordingly when handling native picker clear', () => {
        wrapper.vm.onChangeNativePicker({ target: { value: '' } })
        expect(wrapper.vm.updateInternalState).toHaveBeenCalledWith(null)
        expect(wrapper.vm.togglePicker).toHaveBeenCalled()
        expect(wrapper.emitted()['update:modelValue']).toEqual([[null]])
    })

    // Regression for #4047: `<input type="month">` has no day in its value, so
    // picking a month on mobile cleared the datepicker
    it('handles the native month picker', async () => {
        await wrapper.setProps({ type: 'month' })
        wrapper.vm.onChangeNativePicker({ target: { value: '2020-03' } })
        wrapper.vm.onChangeNativePicker({ target: { value: '' } })
        expect(wrapper.emitted()['update:modelValue']).toEqual([[new Date(2020, 2, 1)], [null]])
    })

    it('react accordingly when changing v-model', async () => {
        const date = new Date()
        await wrapper.setProps({
            modelValue: date,
        })
        expect(wrapper.vm.updateInternalState).toHaveBeenCalledWith(date)
        expect(wrapper.vm.togglePicker).toHaveBeenCalled()
    })

    it('set focusedDateData when changing focused date', async () => {
        const date = newDate(2019, 8, 26)
        await wrapper.setProps({
            focusedDate: date,
        })
        expect(wrapper.vm.focusedDateData).toEqual({
            day: date.getDate(),
            month: date.getMonth(),
            year: date.getFullYear(),
        })
    })

    it('react accordingly when calling onChange', async () => {
        const date = new Date()
        await wrapper.setProps({ dateParser: vi.fn() })
        wrapper.vm.onChange(date + '')
        expect(wrapper.vm.dateParser).toHaveBeenCalled()
    })

    it('react accordingly when calling prev', async () => {
        let date = newDate(2019, 8, 26)
        await wrapper.setProps({
            focusedDate: date,
        })
        wrapper.vm.prev()
        expect(wrapper.vm.focusedDateData.month).toBe(7)

        date = newDate(2019, 0, 26)
        await wrapper.setProps({
            focusedDate: date,
        })
        wrapper.vm.prev()
        expect(wrapper.vm.focusedDateData.year).toBe(2018)
        expect(wrapper.vm.focusedDateData.month).toBe(11)

        date = newDate(2021, 1, 1)
        await wrapper.setProps({
            focusedDate: date,
            type: 'month',
        })
        wrapper.vm.prev()
        expect(wrapper.vm.focusedDateData.year).toBe(2020)

        date = newDate(2021, 1, 1)
        await wrapper.setProps({
            focusedDate: date,
            type: 'month',
            disabled: true,
        })
        wrapper.vm.prev()
        expect(wrapper.vm.focusedDateData.year).toBe(2021)
    })

    it('react accordingly when calling next', async () => {
        let date = newDate(2019, 8, 26)
        await wrapper.setProps({
            focusedDate: date,
        })
        wrapper.vm.next()
        expect(wrapper.vm.focusedDateData.month).toBe(9)

        date = newDate(2019, 11, 26)
        await wrapper.setProps({
            focusedDate: date,
        })
        wrapper.vm.next()
        expect(wrapper.vm.focusedDateData.year).toBe(2020)
        expect(wrapper.vm.focusedDateData.month).toBe(0)

        date = newDate(2021, 1, 1)
        await wrapper.setProps({
            focusedDate: date,
            type: 'month',
        })
        wrapper.vm.next()
        expect(wrapper.vm.focusedDateData.year).toBe(2022)

        date = newDate(2021, 1, 1)
        await wrapper.setProps({
            focusedDate: date,
            type: 'month',
            disabled: true,
        })
        wrapper.vm.next()
        expect(wrapper.vm.focusedDateData.year).toBe(2021)
    })

    it('handles accordingly the list of months', async () => {
        await wrapper.setProps({
            focusedDate: newDate(2021, 10, 16),
            minDate: newDate(2021, 10, 15),
            maxDate: null,
        })
        expect(
            wrapper.vm.listOfMonths.filter((month) => !month.disabled).map((month) => month.name),
        ).toEqual(['November', 'December'])

        await wrapper.setProps({
            focusedDate: newDate(2021, 2, 1),
            minDate: null,
            maxDate: newDate(2021, 2, 15),
        })
        expect(
            wrapper.vm.listOfMonths.filter((month) => !month.disabled).map((month) => month.name),
        ).toEqual(['January', 'February', 'March'])
    })

    it('handles accordingly the list of years', async () => {
        await wrapper.setProps({
            minDate: newDate(2017, 1, 1),
            maxDate: null,
        })
        const y = [2017]
        for (let i = 1; i <= 11; i++) y.push(y[i - 1] + 1)
        expect(wrapper.vm.listOfYears).toEqual(y.reverse())

        await wrapper.setProps({
            maxDate: newDate(2020, 1, 1),
        })
        expect(wrapper.vm.listOfYears.sort()).toEqual([2020, 2019, 2018, 2017].sort())
    })

    it('handles accordingly focus', async () => {
        await wrapper.setProps({
            openOnFocus: false,
        })
        wrapper.vm.onFocus = vi.fn()
        wrapper.vm.togglePicker = vi.fn()

        wrapper.vm.handleOnFocus()
        expect(wrapper.vm.onFocus).toHaveBeenCalled()
        expect(wrapper.vm.togglePicker).toHaveBeenCalledTimes(0)

        await wrapper.setProps({
            openOnFocus: true,
        })
        wrapper.vm.handleOnFocus()
        expect(wrapper.vm.onFocus).toHaveBeenCalled()
        expect(wrapper.vm.togglePicker).toHaveBeenCalledTimes(1)
    })

    describe('#dateFormatter', () => {
        beforeEach(() => {
            // uses en-US locale to make outputs predictable
            wrapper.setProps({
                locale: 'en-US',
            })
        })

        it('should add one to month since month in dates starts from 0', () => {
            const dateToFormat = new Date(2019, 3, 1)
            const formattedDate = wrapper.vm.dateFormatter(dateToFormat, wrapper.vm)
            expect(formattedDate).toEqual('4/1/2019')
        })

        it('should format based on 2-digit numeric locale date with type === month', async () => {
            await wrapper.setProps({
                type: 'month',
            })
            const dateToFormat = new Date(2019, 3, 15)
            const formattedDate = wrapper.vm.dateFormatter(dateToFormat, wrapper.vm)
            expect(formattedDate).toEqual('4/2019')
        })

        it('should format a range of dates passed via array', () => {
            const dateToFormat = [new Date(2019, 3, 1), new Date(2019, 3, 3)]
            const formattedDate = wrapper.vm.dateFormatter(dateToFormat, wrapper.vm)
            expect(formattedDate).toEqual('4/1/2019 - 4/3/2019')
        })

        describe('multiple', () => {
            beforeEach(() => {
                wrapper.setProps({
                    inline: true,
                    multiple: true,
                })
                wrapper.vm.updateInternalState = vi.fn(() => wrapper.vm.updateInternalState)
                wrapper.vm.togglePicker = vi.fn(() => wrapper.vm.togglePicker)
            })

            it('should format multiple dates passed via array', () => {
                const dateToFormat = [
                    new Date(2019, 3, 1),
                    new Date(2019, 3, 13),
                    new Date(2019, 3, 3),
                ]
                const formattedDate = wrapper.vm.dateFormatter(dateToFormat, wrapper.vm)
                expect(formattedDate).toEqual('4/1/2019, 4/13/2019, 4/3/2019')
            })

            it('react accordingly when setting computedValue', () => {
                const date = new Date()
                wrapper.vm.computedValue = date
                expect(wrapper.vm.updateInternalState).toHaveBeenCalledWith(date)
                expect(wrapper.vm.togglePicker).toHaveBeenCalledTimes(0)
                expect(wrapper.emitted()['update:modelValue']).toBeTruthy()
            })

            it('react accordingly when changing v-model', async () => {
                const date = new Date()
                await wrapper.setProps({
                    modelValue: date,
                })
                expect(wrapper.vm.updateInternalState).toHaveBeenCalledWith(date)
                expect(wrapper.vm.togglePicker).toHaveBeenCalledTimes(0)
            })
        })
    })

    describe('#formatValue', () => {
        it('should call dateFormatter, passing the date', async () => {
            const mockDateFormatter = vi.fn()
            await wrapper.setProps({
                dateFormatter: mockDateFormatter,
                closeOnClick: false,
            })
            const date = new Date()
            wrapper.vm.formatValue(date)
            expect(mockDateFormatter.mock.calls[0][0]).toEqual(date)
        })

        it('should not call dateFormatter when value is undefined or NaN', async () => {
            const mockDateFormatter = vi.fn()
            await wrapper.setProps({
                dateFormatter: mockDateFormatter,
            })
            wrapper.vm.formatValue(undefined)
            expect(mockDateFormatter.mock.calls.length).toEqual(0)
            wrapper.vm.formatValue('buefy' as unknown as Date)
            expect(mockDateFormatter.mock.calls.length).toEqual(0)
        })

        it('should not call dateFormatter when value is an array with undefined or NaN elements', async () => {
            const mockDateFormatter = vi.fn()
            await wrapper.setProps({
                dateFormatter: mockDateFormatter,
            })
            wrapper.vm.formatValue([new Date(), undefined] as unknown as Date[])
            expect(mockDateFormatter.mock.calls.length).toEqual(0)
            wrapper.vm.formatValue([new Date(), 'buefy'] as unknown as Date[])
            expect(mockDateFormatter.mock.calls.length).toEqual(0)
        })
    })

    describe('when horizontalTimePicker is true', () => {
        beforeEach(() => {
            wrapper = shallowMount(BDatepicker, {
                global: {
                    stubs: {
                        transition: true,
                        // tests depend on slots under BDropdown
                        bDropdown: false,
                        bDropdownItem: false,
                    },
                },
                slots: {
                    default: ['<div>Custom footer</div>'],
                },
                props: {
                    horizontalTimePicker: true,
                },
            })
        })

        it('lays out its panel for it', () => {
            const subject = wrapper.find(part('datepicker.panel', 'horizontal'))
            expect(subject.exists()).toBeTruthy()
        })

        it('lays out its content for it', () => {
            const subject = wrapper.find(part('datepicker.content', 'horizontal'))
            expect(subject.exists()).toBeTruthy()
        })

        it('lays out its footer for it', () => {
            const subject = wrapper.find(part('datepicker.footer', 'horizontal'))
            expect(subject.exists()).toBeTruthy()
        })
    })

    describe('with fallthrough attributes', () => {
        const attrs = {
            class: 'fallthrough-class',
            style: 'font-size: 2rem;',
            id: 'fallthrough-id',
        }

        it('should apply class, style, and id to the root div element, if compatFallthrough is true (default)', () => {
            const wrapper = shallowMount(BDatepicker, {
                attrs,
                global: {
                    stubs: {
                        // b-dropdown must be rendered to access ref=input
                        'b-dropdown': false,
                    },
                },
            })

            const root = wrapper.find(part('datepicker'))
            expect(root.classes(attrs.class)).toBe(true)
            expect(root.attributes('style')).toBe(attrs.style)
            expect(root.attributes('id')).toBe(attrs.id)

            const input = wrapper.findComponent({ ref: 'input' })
            expect(input.classes(attrs.class)).toBe(false)
            expect(input.attributes('style')).toBeUndefined()
            expect(input.attributes('id')).toBeUndefined()
        })

        it('should apply class, style, and id to the underlying input, if compatFallthrough is false', () => {
            const wrapper = shallowMount(BDatepicker, {
                attrs,
                props: {
                    compatFallthrough: false,
                },
                global: {
                    stubs: {
                        // b-dropdown must be rendered to access ref=input
                        'b-dropdown': false,
                    },
                },
            })

            const root = wrapper.find(part('datepicker'))
            expect(root.classes(attrs.class)).toBe(false)
            expect(root.attributes('style')).toBeUndefined()
            expect(root.attributes('id')).toBeUndefined()

            const input = wrapper.findComponent({ ref: 'input' })
            expect(input.classes(attrs.class)).toBe(true)
            expect(input.attributes('style')).toBe(attrs.style)
            expect(input.attributes('id')).toBe(attrs.id)
        })
    })
})

// #4116: a `value` attribute (Vue 2 style v-model) fell through to the input
// and replaced the formatted date
describe('BDatepicker value attribute', () => {
    afterEach(() => {
        vi.restoreAllMocks()
    })

    // bound alongside v-model, the attribute is patched after v-model's update
    it.each([
        [false, 'formatted'],
        [true, '2024-01-16'],
    ])("doesn't forward value to the input (native picker: %s)", async (native, shown) => {
        vi.spyOn(isMobile, 'any').mockReturnValue(native)
        const first = new Date(2024, 0, 15)
        const wrapper = mount(BDatepicker, {
            props: {
                modelValue: first,
                dateFormatter: () => 'formatted',
                mobileNative: native,
            },
            attrs: { value: first },
        })

        const second = new Date(2024, 0, 16)
        await wrapper.setProps({ modelValue: second, value: second } as object)

        expect(wrapper.find('input').element.value).toBe(shown)
        wrapper.unmount()
    })

    // the attributes forwarded to the input must follow updates in both modes
    it.each([true, false])(
        'forwards updated attributes (compat-fallthrough: %s)',
        async (compat) => {
            const wrapper = mount(BDatepicker, {
                props: { compatFallthrough: compat },
                attrs: { 'aria-label': 'first' },
            })
            await wrapper.setProps({ 'aria-label': 'second' } as object)

            expect(wrapper.find('input').attributes('aria-label')).toBe('second')
            wrapper.unmount()
        },
    )

    it('can be reached with the keyboard when only the last day is selectable', async () => {
        const picker = mount(BDatepicker, {
            props: {
                inline: true,
                focusedDate: new Date(2024, 0, 10),
                selectableDates: [new Date(2024, 0, 31)],
            },
        })
        await picker.vm.$nextTick()
        const cells = picker.findAll(
            `${part('datepicker.day')}[role="button"]:not([tabindex="-1"])`,
        )
        expect(cells.map((cell) => cell.text())).toEqual(['31'])
    })
})
