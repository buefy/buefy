<template>
    <section :class="buefyClass('datepicker.table', 'datepicker-table')">
        <div :class="bodyPartClass">
            <div :class="buefyClass('datepicker.months', 'datepicker-months')">
                <template v-for="(date, index) in monthDates" :key="index">
                    <a
                        :ref="`month-${date.getMonth()}`"
                        v-if="selectableDate(date) && !disabled"
                        :class="getMonthPartClass(date, true)"
                        role="button"
                        href="#"
                        :disabled="disabledOrUndefined"
                        @click.prevent="updateSelectedDate(date)"
                        @mouseenter="setRangeHoverEndDate(date)"
                        @keydown.prevent="manageKeydown($event, date)"
                        :tabindex="isTabStop(date) ? undefined : -1">
                        {{ monthNames![date.getMonth()] }}
                        <div
                            :class="buefyClass('datepicker.events', 'events')"
                            v-if="eventsDateMatch(date)">
                            <div
                                :class="getEventPartClass(event, date)"
                                v-for="(event, evIdx) in eventsDateMatch(date) as DatepickerEvent[]"
                                :key="evIdx" />
                        </div>
                    </a>
                    <div v-else :class="getMonthPartClass(date, false)">
                        {{ monthNames![date.getMonth()] }}
                    </div>
                </template>
            </div>
        </div>
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { PropType } from 'vue'

import { buefyClass } from '../../utils/cssAdapter'
import type { CssClasses } from '../../utils/cssAdapter'
import { findFocusableDate } from '../../utils/dateFocus'
import { isLaidOutRightToLeft } from '../../utils/direction'
import { endTakeover, isLikeServer, startTakeover } from '../../utils/ssr'
import { isDefined } from '../../utils/helpers'
import type { DatepickerEvent, DateSelector, FocusedDate } from './types'

const addMonths = (date: Date, months: number) => {
    const result = new Date(date.getTime())
    result.setMonth(date.getMonth() + months)
    return result
}

/*
 * Always a new array, because the one of `v-model` belongs to the parent. It
 * can also be a single date.
 */
const toArray = (value: Date | Date[] | null | undefined): Date[] => {
    if (Array.isArray(value)) return [...value]
    return value ? [value] : []
}

export default defineComponent({
    name: 'BDatepickerMonth',
    inject: {
        $datepicker: { name: '$datepicker', default: false },
    },
    props: {
        modelValue: {
            type: [Date, Array<Date>, null] as PropType<Date | Date[] | null>,
        },
        monthNames: [Array<string>, null] as PropType<string[] | null>,
        events: Array<Date | DatepickerEvent>,
        indicators: String,
        minDate: [Date, null] as PropType<Date | null>,
        maxDate: [Date, null] as PropType<Date | null>,
        focused: Object as PropType<FocusedDate>,
        disabled: Boolean,
        dateCreator: Function as PropType<() => Date>,
        unselectableDates: [Array, Function, null] as PropType<Date[] | DateSelector | null>,
        unselectableDaysOfWeek: [Array<number>, null] as PropType<number[] | null>,
        selectableDates: [Array, Function, null] as PropType<Date[] | DateSelector | null>,
        range: Boolean,
        multiple: Boolean,
    },
    emits: {
        /* eslint-disable @typescript-eslint/no-unused-vars */
        'change-focus': (_date: Date) => true,
        'range-end': (_date: Date) => true,
        'range-start': (_date: Date) => true,
        'update:modelValue': (_date: Date | Date[] | undefined) => true,
        /* eslint-enable @typescript-eslint/no-unused-vars */
    },
    data() {
        return {
            selectedBeginDate: undefined as Date | undefined,
            selectedEndDate: undefined as Date | undefined,
            hoveredEndDate: undefined as Date | undefined,
            multipleSelectedDates: this.multiple ? toArray(this.modelValue) : [],
        }
    },
    computed: {
        bodyPartClass(): CssClasses {
            const classes = ['datepicker-body', { 'has-events': this.hasEvents }]
            return this.buefyClass('datepicker.body', classes)
        },
        hasEvents() {
            return this.events && this.events.length
        },

        /*
         * Return array of all events in the specified month
         */
        eventsInThisYear(): DatepickerEvent[] {
            if (!this.events) return []

            const yearEvents = []

            for (let i = 0; i < this.events.length; i++) {
                let event = this.events[i]

                if (!Object.prototype.hasOwnProperty.call(event, 'date')) {
                    event = { date: event as Date, type: 'is-primary' }
                }
                if (!Object.prototype.hasOwnProperty.call(event, 'type')) {
                    ;(event as DatepickerEvent).type = 'is-primary'
                }
                if ((event as DatepickerEvent).date.getFullYear() === this.focused!.year) {
                    yearEvents.push(event as DatepickerEvent)
                }
            }

            return yearEvents
        },
        monthDates() {
            const year = this.focused!.year
            const months = []
            for (let i = 0; i < 12; i++) {
                const d = new Date(year, i, 1)
                d.setHours(0, 0, 0, 0)
                months.push(d)
            }
            return months
        },

        focusedMonth() {
            return this.focused!.month
        },

        hoveredDateRange() {
            if (!this.range) {
                return []
            }
            if (!isNaN(this.selectedEndDate?.valueOf() ?? NaN)) {
                return []
            }
            if (this.hoveredEndDate! < this.selectedBeginDate!) {
                return [this.hoveredEndDate, this.selectedBeginDate].filter(isDefined)
            }
            return [this.selectedBeginDate, this.hoveredEndDate].filter(isDefined)
        },

        disabledOrUndefined() {
            // On Vue 3, setting a boolean attribute `false` does not remove it,
            // `null` or `undefined` has to be given to remove it.
            return this.disabled || undefined
        },
    },
    watch: {
        modelValue: {
            handler(value) {
                if (this.multiple) this.multipleSelectedDates = toArray(value)
            },
            // the parent may also change its array in place
            deep: true,
        },

        focusedMonth(month) {
            // asked now, because in `$nextTick` some Vue versions have already reset the answer
            const picker = this.$datepicker as { canFocusCells: () => boolean } | false
            const canFocus = !picker || picker.canFocusCells()
            const refName = `month-${month}`
            this.$nextTick(() => {
                // Vue ≥ v3.0 < v3.2.25, refs in v-for are stored as a single object,
                // but ≥ v3.2.25, refs in v-for are stored in an array (same as Vue 2)
                let cell
                if (Array.isArray(this.$refs[refName])) {
                    cell = (this.$refs[refName] as HTMLElement[])[0]
                } else {
                    cell = this.$refs[refName] as HTMLElement
                }
                if (cell && canFocus) {
                    cell.focus()
                }
            }) // $nextTick needed when year is changed
        },
    },
    methods: {
        buefyClass,
        getMonthPartClass(month: Date, isSelectable: boolean) {
            const classes = this.classObject(month)
            const hasEvent = isSelectable && !!this.eventsDateMatch(month)
            const names = isSelectable && [{ 'has-event': hasEvent }, this.indicators]
            return this.buefyClass('datepicker.month', [classes, names, 'datepicker-cell'], {
                classes,
                hasEvent,
            })
        },
        getEventPartClass({ type }: DatepickerEvent, day: Date) {
            return this.buefyClass('datepicker.event', ['event', type], { type, day })
        },
        /**
         * Not on a server: without a value this is the current month, which can be another one in
         * the browser, and Vue doesn't correct attributes when it takes over the HTML (#4651).
         */
        isTabStop(date: Date) {
            return this.focused!.month === date.getMonth() && !isLikeServer(this)
        },
        selectMultipleDates(date: Date) {
            const multipleSelect = this.multipleSelectedDates.filter(
                (selectedDate) =>
                    selectedDate.getDate() === date.getDate() &&
                    selectedDate.getFullYear() === date.getFullYear() &&
                    selectedDate.getMonth() === date.getMonth(),
            )
            if (multipleSelect.length) {
                this.multipleSelectedDates = this.multipleSelectedDates.filter(
                    (selectedDate) =>
                        selectedDate.getDate() !== date.getDate() ||
                        selectedDate.getFullYear() !== date.getFullYear() ||
                        selectedDate.getMonth() !== date.getMonth(),
                )
            } else {
                this.multipleSelectedDates = [...this.multipleSelectedDates, date]
            }
            this.$emit('update:modelValue', this.multipleSelectedDates)
        },

        selectableDate(day: Date, shownYear?: number) {
            const validity = []

            if (this.minDate) {
                // months start on their first day, which can be before `minDate`
                const { minDate } = this
                validity.push(day >= new Date(minDate.getFullYear(), minDate.getMonth()))
            }

            if (this.maxDate) {
                validity.push(day <= this.maxDate)
            }

            validity.push(day.getFullYear() === (shownYear ?? this.focused!.year))

            if (this.selectableDates) {
                if (typeof this.selectableDates === 'function') {
                    if (this.selectableDates(day)) {
                        return true
                    } else {
                        validity.push(false)
                    }
                } else {
                    for (let i = 0; i < this.selectableDates.length; i++) {
                        const enabledDate = this.selectableDates[i]
                        if (
                            day.getFullYear() === enabledDate.getFullYear() &&
                            day.getMonth() === enabledDate.getMonth()
                        ) {
                            return true
                        } else {
                            validity.push(false)
                        }
                    }
                }
            }

            if (this.unselectableDates) {
                if (typeof this.unselectableDates === 'function') {
                    validity.push(!this.unselectableDates(day))
                } else {
                    for (let i = 0; i < this.unselectableDates.length; i++) {
                        const disabledDate = this.unselectableDates[i]
                        validity.push(
                            day.getFullYear() !== disabledDate.getFullYear() ||
                                day.getMonth() !== disabledDate.getMonth(),
                        )
                    }
                }
            }

            if (this.unselectableDaysOfWeek) {
                for (let i = 0; i < this.unselectableDaysOfWeek.length; i++) {
                    const dayOfWeek = this.unselectableDaysOfWeek[i]
                    validity.push(day.getDay() !== dayOfWeek)
                }
            }

            return validity.indexOf(false) < 0
        },
        // TODO: return undefined instead of false if no events
        eventsDateMatch(day: Date) {
            if (!this.eventsInThisYear.length) return false

            const monthEvents = []

            for (let i = 0; i < this.eventsInThisYear.length; i++) {
                if (this.eventsInThisYear[i].date.getMonth() === day.getMonth()) {
                    monthEvents.push(this.eventsInThisYear[i])
                }
            }

            if (!monthEvents.length) {
                return false
            }

            return monthEvents
        },
        /*
         * Build classObject for cell using validations
         */
        classObject(day: Date) {
            function dateMatch(
                dateOne: Date,
                dateTwo: Date | Date[] | null | undefined,
                multiple?: boolean,
            ) {
                // if either date is null or undefined, return false
                if (!dateOne || !dateTwo || multiple) {
                    return false
                }
                if (Array.isArray(dateTwo)) {
                    return dateTwo.some(
                        (date) =>
                            dateOne.getFullYear() === date.getFullYear() &&
                            dateOne.getMonth() === date.getMonth(),
                    )
                }
                return (
                    dateOne.getFullYear() === dateTwo.getFullYear() &&
                    dateOne.getMonth() === dateTwo.getMonth()
                )
            }
            function dateWithin(
                dateOne: Date,
                dates: Date | Date[] | null | undefined,
                multiple?: boolean,
            ) {
                if (!Array.isArray(dates) || multiple) {
                    return false
                }

                return dateOne > dates[0] && dateOne < dates[1]
            }
            function dateMultipleSelected(dateOne: Date, dates: Date[], multiple: boolean) {
                if (!Array.isArray(dates) || !multiple) {
                    return false
                }
                return dates.some(
                    (date) =>
                        dateOne.getDate() === date.getDate() &&
                        dateOne.getFullYear() === date.getFullYear() &&
                        dateOne.getMonth() === date.getMonth(),
                )
            }

            return {
                'is-selected':
                    dateMatch(day, this.modelValue, this.multiple) ||
                    dateWithin(day, this.modelValue, this.multiple) ||
                    dateMultipleSelected(day, this.multipleSelectedDates, this.multiple),
                'is-first-selected': dateMatch(
                    day,
                    Array.isArray(this.modelValue) ? this.modelValue[0] : undefined,
                    this.multiple,
                ),
                'is-within-selected': dateWithin(day, this.modelValue, this.multiple),
                'is-last-selected': dateMatch(
                    day,
                    Array.isArray(this.modelValue) ? this.modelValue[1] : undefined,
                    this.multiple,
                ),
                'is-within-hovered-range':
                    this.hoveredDateRange &&
                    this.hoveredDateRange.length === 2 &&
                    (dateMatch(day, this.hoveredDateRange) ||
                        dateWithin(day, this.hoveredDateRange)),
                'is-first-hovered': dateMatch(
                    day,
                    Array.isArray(this.hoveredDateRange) ? this.hoveredDateRange[0] : undefined,
                ),
                'is-within-hovered': dateWithin(day, this.hoveredDateRange),
                'is-last-hovered': dateMatch(
                    day,
                    Array.isArray(this.hoveredDateRange) ? this.hoveredDateRange[1] : undefined,
                ),
                // see isTabStop
                'is-today': dateMatch(day, this.dateCreator!()) && !isLikeServer(this),
                'is-selectable': this.selectableDate(day) && !this.disabled,
                'is-unselectable': !this.selectableDate(day) || this.disabled,
            }
        },

        manageKeydown({ key, currentTarget }: KeyboardEvent, date: Date) {
            // https://developer.mozilla.org/fr/docs/Web/API/KeyboardEvent/key/Key_Values#Navigation_keys
            switch (key) {
                case ' ':
                case 'Space':
                case 'Spacebar':
                case 'Enter': {
                    this.updateSelectedDate(date)
                    break
                }

                case 'ArrowLeft':
                case 'Left': {
                    // the next month is on the left in right-to-left pages
                    this.changeFocus(date, isLaidOutRightToLeft(currentTarget as Element) ? 1 : -1)
                    break
                }
                case 'ArrowRight':
                case 'Right': {
                    this.changeFocus(date, isLaidOutRightToLeft(currentTarget as Element) ? -1 : 1)
                    break
                }
                case 'ArrowUp':
                case 'Up': {
                    this.changeFocus(date, -3)
                    break
                }
                case 'ArrowDown':
                case 'Down': {
                    this.changeFocus(date, 3)
                    break
                }
            }
        },

        /*
         * Emit input event with selected date as payload for v-model in parent
         */
        updateSelectedDate(date: Date) {
            if (!this.range && !this.multiple) {
                this.emitChosenDate(date)
            } else if (this.range) {
                this.handleSelectRangeDate(date)
            } else if (this.multiple) {
                this.selectMultipleDates(date)
            }
        },

        /*
         * Emit select event with chosen date as payload
         */
        emitChosenDate(day: Date) {
            if (this.disabled) return

            if (!this.multiple) {
                if (this.selectableDate(day)) {
                    this.$emit('update:modelValue', day)
                }
            } else {
                this.selectMultipleDates(day)
            }
        },

        /*
         * If both begin and end dates are set, reset the end date and set the begin date.
         * If only begin date is selected, emit an array of the begin date and the new date.
         * If not set, only set the begin date.
         */
        handleSelectRangeDate(date: Date) {
            if (this.disabled) return
            if (this.selectedBeginDate && this.selectedEndDate) {
                this.selectedBeginDate = date
                this.selectedEndDate = undefined
                this.$emit('range-start', date)
            } else if (this.selectedBeginDate && !this.selectedEndDate) {
                if (this.selectedBeginDate > date) {
                    this.selectedEndDate = this.selectedBeginDate
                    this.selectedBeginDate = date
                } else {
                    this.selectedEndDate = date
                }
                this.$emit('range-end', date)
                this.$emit('update:modelValue', [this.selectedBeginDate, this.selectedEndDate])
            } else {
                this.selectedBeginDate = date
                this.$emit('range-start', date)
            }
        },

        setRangeHoverEndDate(day: Date) {
            if (this.range) {
                this.hoveredEndDate = day
            }
        },

        changeFocus(month: Date, inc: number) {
            const nextMonth = findFocusableDate(month, inc, {
                add: addMonths,
                // The picker shows the year of the month that gets the focus
                isSelectable: (date) => this.selectableDate(date, date.getFullYear()),
                minDate: this.minDate,
                maxDate: this.maxDate,
            })
            if (!nextMonth) return
            this.$emit('change-focus', nextMonth)
        },
    },
    beforeMount() {
        startTakeover(this)
    },
    mounted() {
        endTakeover(this)
    },
})
</script>
