import { reactive } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BDatepicker from '@components/datepicker/Datepicker.vue'
import BDatepickerMonth from '@components/datepicker/DatepickerMonth.vue'

import config, { setOptions } from '@utils/config'
import { part, stateClass } from '../../../test-adapters/parts'

type BDatepickerMonthInstance = InstanceType<typeof BDatepickerMonth>

let wrapper: VueWrapper<BDatepickerMonthInstance>

// it used to create a date in UTC but should use the local timezone,
// because DatepickerMonth entirely works in the local timezone
const newDate = (y?: number, m?: number, d?: number) => {
    if (y != null && m != null && d != null) {
        return new Date(y, m, d)
    } else {
        return new Date()
    }
}

const thisMonth = newDate(2020, 4, 15).getMonth()
const events = [
    newDate(2018, 10, 10),
    newDate(2019, thisMonth, 2),
    newDate(2019, thisMonth, 6),
    {
        date: newDate(2019, thisMonth, 6),
        type: 'is-info',
    },
    {
        date: newDate(2019, thisMonth, 8),
        type: 'is-danger',
    },
    {
        date: newDate(2019, thisMonth, 10),
        type: 'is-success',
    },
    {
        date: newDate(2019, thisMonth, 10),
        type: 'is-link',
    },
    newDate(2019, thisMonth, 12),
    {
        date: newDate(2019, thisMonth, 12),
        type: 'is-warning',
    },
    {
        date: newDate(2019, thisMonth, 16),
        type: 'is-danger',
    },
    newDate(2019, thisMonth, 20),
    {
        date: newDate(2019, thisMonth, 29),
        type: 'is-success',
    },
    {
        date: newDate(2019, thisMonth, 29),
        type: 'is-warning',
    },
    {
        date: newDate(2019, thisMonth, 29),
        type: 'is-info',
    },
]

const focusedDate = newDate(2019, thisMonth, 11)

describe('BDatepickerMonth', () => {
    beforeEach(() => {
        setOptions(
            Object.assign(config, {
                defaultMonthNames: [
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
                ],
            }),
        )

        wrapper = shallowMount(BDatepickerMonth, {
            props: {
                monthNames: config.defaultMonthNames,
                focused: {
                    month: focusedDate.getMonth(),
                    year: focusedDate.getFullYear(),
                },
                dateCreator,
            },
        })
    })

    const dateCreator = () => newDate()

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BDatepickerMonth')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('manage events accordingly', async () => {
        await wrapper.setProps({
            events,
        })
        expect(wrapper.vm.hasEvents).toBeTruthy()
        expect(wrapper.vm.eventsInThisYear.length).toBe(events.length - 1)
    })

    it('emit chosen date', () => {
        wrapper.vm.selectableDate = vi.fn(() => true)
        wrapper.vm.emitChosenDate(new Date(5))
        expect(wrapper.vm.selectableDate).toHaveBeenCalled()
        expect(wrapper.emitted()['update:modelValue']).toBeTruthy()
    })

    it('emit input when updateSelectedDate is called with range props false', async () => {
        await wrapper.setProps({
            range: false,
        })
        wrapper.vm.selectableDate = vi.fn(() => true)
        wrapper.vm.updateSelectedDate(new Date(5))
        expect(wrapper.emitted()['update:modelValue']).toBeTruthy()
    })

    it('manage selectable dates as expected', async () => {
        const day = newDate(2019, 7, 7)

        await wrapper.setProps({
            minDate: newDate(2019, 8, 17),
        })
        expect(wrapper.vm.selectableDate(day)).toBeFalsy()

        await wrapper.setProps({
            minDate: null,
            maxDate: newDate(2019, 7, 1),
        })
        expect(wrapper.vm.selectableDate(day)).toBeFalsy()

        await wrapper.setProps({
            minDate: null,
            maxDate: null,
            selectableDates: [newDate(2019, 5, 1), newDate(2019, 5, 2)],
        })
        expect(wrapper.vm.selectableDate(day)).toBeFalsy()
        await wrapper.setProps({
            selectableDates: [
                newDate(focusedDate.getFullYear(), focusedDate.getMonth(), 1),
                newDate(focusedDate.getFullYear(), focusedDate.getMonth(), 2),
                day,
            ],
        })
        expect(wrapper.vm.selectableDate(day)).toBeTruthy()

        await wrapper.setProps({
            selectableDates: (d) => d.getMonth() === 7,
        })
        expect(wrapper.vm.selectableDate(day)).toBeTruthy()
        expect(wrapper.vm.selectableDate(new Date(2019, 6, 7))).toBeFalsy()
        expect(wrapper.vm.selectableDate(new Date(2019, 8, 7))).toBeFalsy()

        await wrapper.setProps({
            minDate: null,
            maxDate: null,
            selectableDates: null,
            unselectableDates: [newDate(2019, 5, 1), newDate(2019, 5, 2)],
        })
        expect(wrapper.vm.selectableDate(day)).toBeTruthy()
        await wrapper.setProps({
            unselectableDates: [day],
        })
        expect(wrapper.vm.selectableDate(day)).toBeFalsy()

        await wrapper.setProps({
            unselectableDates: (d) => d.getMonth() === 7,
        })
        expect(wrapper.vm.selectableDate(day)).toBeFalsy()
        expect(wrapper.vm.selectableDate(new Date(2019, 6, 7))).toBeTruthy()
        expect(wrapper.vm.selectableDate(new Date(2019, 8, 7))).toBeTruthy()

        await wrapper.setProps({
            selectableDates: (d) => d.getMonth() === 7,
            unselectableDates: () => true,
        })
        expect(wrapper.vm.selectableDate(day)).toBeTruthy()

        await wrapper.setProps({
            minDate: null,
            maxDate: null,
            selectableDates: null,
            unselectableDates: null,
            unselectableDaysOfWeek: [0, 1],
        })
        expect(wrapper.vm.selectableDate(day)).toBeTruthy()
    })

    it('emit focused date', () => {
        const month = new Date(2019, 4, 1)
        const increments = [1, -1, 3, -3]
        increments.forEach((inc) => wrapper.vm.changeFocus(month, inc))

        expect(wrapper.emitted()['change-focus']).toEqual(
            increments.map((inc) => [new Date(2019, 4 + inc, 1)]),
        )
        expect(month).toEqual(new Date(2019, 4, 1))
    })

    describe('Multiple dates', () => {
        beforeEach(() => {
            wrapper.setProps({ multiple: true })
        })

        it('should manage multiple dates update as expected', () => {
            const date1 = newDate(2020, 3, 10)
            const date2 = newDate(2020, 3, 15)
            const date3 = newDate(2020, 3, 20)

            wrapper.vm.emitChosenDate(date1)
            expect(wrapper.vm.multipleSelectedDates).toContainEqual(date1)
            expect(wrapper.emitted()['update:modelValue'][0]).toContainEqual([date1])

            wrapper.vm.emitChosenDate(date2)
            expect(wrapper.vm.multipleSelectedDates).toContainEqual(date2)
            expect(wrapper.emitted()['update:modelValue'][1]).toContainEqual([date1, date2])

            wrapper.vm.emitChosenDate(date3)
            expect(wrapper.vm.multipleSelectedDates).toContainEqual(date3)
            expect(wrapper.emitted()['update:modelValue'][2]).toContainEqual([date1, date2, date3])

            wrapper.vm.emitChosenDate(date1)
            expect(wrapper.vm.multipleSelectedDates).toEqual([date2, date3])
        })
    })

    describe('ClassObject with range props', () => {
        beforeEach(() => {
            wrapper.setProps({
                range: true,
                focused: {
                    month: newDate(2020, 1, 1).getMonth(),
                    year: newDate(2020, 1, 1).getFullYear(),
                },
                modelValue: [newDate(2020, 1, 1), newDate(2020, 5, 1)],
            })
        })

        it('should have is-selected class for all range of dates selected', () => {
            expect(wrapper.findAll(part('datepicker.month', 'selected')).length).toBe(5)
        })

        it('should have is-first-selected class for the first date selected within the range', () => {
            expect(wrapper.findAll(part('datepicker.month', 'selected'))[0].classes()).toContain(
                stateClass('datepicker.month', 'rangeStart'),
            )
        })

        it('should have is-within-selected class for the dates selected within the range', () => {
            expect(
                wrapper.findAll(part('datepicker.month', 'selected', 'rangeMiddle')).length,
            ).toBe(3)
        })

        it('should have is-last-selected class for the last date selected within the range', () => {
            expect(wrapper.findAll(part('datepicker.month', 'selected'))[4].classes()).toContain(
                stateClass('datepicker.month', 'rangeEnd'),
            )
        })

        describe('hoverd class with range props', () => {
            beforeEach(() => {
                wrapper.setData({
                    selectedBeginDate: newDate(2020, 3, 1),
                    hoveredEndDate: newDate(2020, 6, 1),
                })
            })

            it('should have is-within-hovered-range class for all range of dates hovered', () => {
                expect(wrapper.findAll(part('datepicker.month', 'hoveredRange')).length).toBe(4)
            })

            it('should have is-first-hovered class for the first date hovered within the range', () => {
                expect(
                    wrapper.findAll(part('datepicker.month', 'hoveredRangeStart'))[0].classes(),
                ).toContain(stateClass('datepicker.month', 'hoveredRangeStart'))
            })

            it('should have is-within-hovered class for the dates hovered within the range', () => {
                expect(
                    wrapper.findAll(part('datepicker.month', 'hoveredRange', 'hoveredRangeMiddle'))
                        .length,
                ).toBe(2)
            })

            it('should have is-last-hovered class for the last date hovered within the range', () => {
                expect(
                    wrapper.findAll(part('datepicker.month', 'hoveredRange'))[3].classes(),
                ).toContain(stateClass('datepicker.month', 'hoveredRangeEnd'))
            })
        })
    })

    describe('focus', () => {
        let wrapper: VueWrapper<BDatepickerMonthInstance>
        const nextMonth = thisMonth + 1
        let cellToFocus: HTMLElement

        beforeEach(() => {
            wrapper = shallowMount(BDatepickerMonth, {
                props: {
                    monthNames: config.defaultMonthNames,
                    focused: {
                        month: focusedDate.getMonth(),
                        year: focusedDate.getFullYear(),
                    },
                    dateCreator,
                },
            })
            const refName = `month-${nextMonth}`
            if (Array.isArray(wrapper.vm.$refs[refName])) {
                cellToFocus = (wrapper.vm.$refs[refName] as HTMLElement[])[0]
            } else {
                cellToFocus = wrapper.vm.$refs[refName] as HTMLElement
            }
            vi.spyOn(cellToFocus, 'focus')
        })

        it('changing month should call focus on the corresponding cell', async () => {
            await wrapper.setProps({
                focused: {
                    month: nextMonth,
                    year: focusedDate.getFullYear(),
                },
            })
            await wrapper.vm.$nextTick()
            expect(cellToFocus.focus).toHaveBeenCalled()
        })
    })

    describe('in a month picker', () => {
        const months = (picker: VueWrapper) =>
            picker.findAll(part('datepicker.month', 'selected')).map((month) => month.text())
        const mountPicker = (props: object) =>
            mount(BDatepicker, {
                props: { type: 'month', inline: true, locale: 'en-US', ...props },
            })

        it('should follow the value of multiple months', async () => {
            const picker = mountPicker({ multiple: true, modelValue: [new Date(2020, 1, 1)] })
            expect(months(picker)).toEqual(['February'])

            await picker.setProps({ modelValue: [new Date(2020, 2, 1), new Date(2020, 3, 1)] })
            expect(months(picker)).toEqual(['March', 'April'])

            await picker.setProps({ modelValue: [] })
            expect(months(picker)).toEqual([])
        })

        it('should follow an array that is changed in place', async () => {
            const modelValue = reactive([new Date(2020, 1, 1)])
            const picker = mountPicker({ multiple: true, modelValue })

            modelValue.push(new Date(2020, 3, 1))
            await picker.vm.$nextTick()
            expect(months(picker)).toEqual(['February', 'April'])

            modelValue.splice(0, 1)
            await picker.vm.$nextTick()
            expect(months(picker)).toEqual(['April'])

            await picker.findAll(`${part('datepicker.month')}[role="button"]`)[6].trigger('click')
            expect(picker.emitted('update:modelValue')!.pop()).toEqual([
                [new Date(2020, 3, 1), new Date(2020, 6, 1)],
            ])
        })

        it('should show a single date of multiple months', async () => {
            const picker = mountPicker({ multiple: true, modelValue: [new Date(2020, 1, 1)] })
            await picker.setProps({ modelValue: new Date(2020, 2, 1) })
            expect(months(picker)).toEqual(['March'])

            const other = mountPicker({ multiple: true, modelValue: new Date(2020, 2, 1) })
            expect(months(other)).toEqual(['March'])
        })

        it('should not change the given array', async () => {
            const modelValue = [new Date(2020, 1, 1)]
            const picker = mountPicker({ multiple: true, modelValue })
            await picker.findAll(`${part('datepicker.month')}[role="button"]`)[4].trigger('click')

            expect(modelValue).toEqual([new Date(2020, 1, 1)])
            expect(picker.emitted('update:modelValue')).toEqual([
                [[new Date(2020, 1, 1), new Date(2020, 4, 1)]],
            ])
        })

        it('should allow the months of limits in their middle', async () => {
            const picker = mountPicker({
                modelValue: new Date(2020, 4, 1),
                minDate: new Date(2020, 2, 15, 10, 30),
                maxDate: new Date(2020, 5, 15),
            })
            const selectable = picker.findAll(`${part('datepicker.month')}[role="button"]`)
            expect(selectable.map((month) => month.text())).toEqual([
                'March',
                'April',
                'May',
                'June',
            ])

            await selectable[0].trigger('click')
            await selectable[3].trigger('click')
            expect(picker.emitted('update:modelValue')).toEqual([
                [new Date(2020, 2, 1)],
                [new Date(2020, 5, 1)],
            ])
        })

        it('should show the events of the focused year', () => {
            const picker = mountPicker({
                modelValue: new Date(2020, 1, 1),
                events: [
                    { date: new Date(2019, 5, 1), type: 'is-danger' },
                    { date: new Date(2020, 5, 1), type: 'is-info' },
                    new Date(2020, 5, 2),
                ],
            })
            const events = picker.findAll(part('datepicker.event'))
            expect(events).toHaveLength(2)
            expect(events[0].classes()).toContain(stateClass('datepicker.event', 'type:info'))
            expect(events[1].classes()).toContain(stateClass('datepicker.event', 'type:primary'))
        })
    })
})
