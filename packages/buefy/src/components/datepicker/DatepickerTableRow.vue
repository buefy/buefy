<template>
    <!-- eslint-disable max-len -->
    <div :class="buefyClass('datepicker.week', 'datepicker-row')">
        <a
            :class="weekNumberPartClass"
            v-if="showWeekNumber"
            @click.prevent="clickWeekNumber(getWeekNumber(week[6]))">
            <span>{{ getWeekNumber(week[6]).week }}</span>
        </a>
        <template v-for="(weekDay, index) in week" :key="index">
            <a
                :ref="`day-${weekDay.getMonth()}-${weekDay.getDate()}`"
                v-if="selectableDate(weekDay) && !disabled"
                :class="getDayPartClass(weekDay)"
                role="button"
                href="#"
                :disabled="disabled || undefined"
                @click.prevent="emitChosenDate(weekDay)"
                @mouseenter="setRangeHoverEndDate(weekDay)"
                @keydown="manageKeydown($event, weekDay)"
                :tabindex="isTabStop(weekDay) ? undefined : -1">
                <span>{{ weekDay.getDate() }}</span>
                <div
                    :class="buefyClass('datepicker.events', 'events')"
                    v-if="eventsDateMatch(weekDay)">
                    <div
                        :class="getEventPartClass(event, weekDay)"
                        v-for="(event, evIdx) in eventsDateMatch(weekDay) as DatepickerEvent[]"
                        :key="evIdx" />
                </div>
            </a>
            <div v-else :class="getDayPartClass(weekDay)">
                <span>{{ weekDay.getDate() }}</span>
                <div
                    :class="buefyClass('datepicker.events', 'events')"
                    v-if="eventsDateMatch(weekDay)">
                    <div
                        :class="getEventPartClass(event, weekDay)"
                        v-for="(event, evIdx) in eventsDateMatch(weekDay) as DatepickerEvent[]"
                        :key="evIdx" />
                </div>
            </div>
        </template>
    </div>
    <!-- eslint-enable max-len -->
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { PropType } from 'vue'

import { buefyClass } from '../../utils/cssAdapter'
import type { CssClasses } from '../../utils/cssAdapter'
import { findFocusableDate } from '../../utils/dateFocus'
import { isLaidOutRightToLeft } from '../../utils/direction'
import { endTakeover, isLikeServer, startTakeover } from '../../utils/ssr'
import type { DatepickerEvent, DateSelector, IDatepicker } from './types'

const addDays = (date: Date, days: number) => {
    const result = new Date(date.getTime())
    result.setDate(date.getDate() + days)
    return result
}

interface WeekNumber {
    week: number
    year: number
}

export default defineComponent({
    name: 'BDatepickerTableRow',
    inject: {
        $datepicker: { name: '$datepicker', default: false },
    },
    props: {
        selectedDate: {
            type: [Date, Array<Date>],
        },
        hoveredDateRange: Array<Date>,
        day: {
            type: Number,
        },
        week: {
            type: Array<Date>,
            required: true,
        },
        month: {
            type: Number,
            required: true,
        },
        minDate: [Date, null] as PropType<Date | null>,
        maxDate: [Date, null] as PropType<Date | null>,
        disabled: Boolean,
        unselectableDates: [Array, Function, null] as PropType<Date[] | DateSelector | null>,
        unselectableDaysOfWeek: [Array<number>, null] as PropType<number[] | null>,
        selectableDates: [Array, Function, null] as PropType<Date[] | DateSelector | null>,
        events: Array<DatepickerEvent>,
        indicators: String,
        dateCreator: Function as PropType<() => Date>,
        nearbyMonthDays: Boolean,
        nearbySelectableMonthDays: Boolean,
        showWeekNumber: Boolean,
        weekNumberClickable: Boolean,
        range: Boolean,
        multiple: Boolean,
        rulesForFirstWeek: Number,
        firstDayOfWeek: [Number, null] as PropType<number | null>,
    },
    emits: {
        /* eslint-disable @typescript-eslint/no-unused-vars */
        'change-focus': (_day: Date) => true,
        rangeHoverEndDate: (_day: Date) => true,
        select: (_day: Date) => true,
        /* eslint-enable @typescript-eslint/no-unused-vars */
    },
    computed: {
        weekNumberPartClass(): CssClasses {
            return this.buefyClass('datepicker.week-number', [
                'datepicker-cell is-week-number',
                { 'is-clickable': this.weekNumberClickable },
            ])
        },
    },
    watch: {
        day(day) {
            // asked now, because in `$nextTick` some Vue versions have already reset the answer
            const picker = this.$datepicker as { canFocusCells: () => boolean } | false
            const canFocus = !picker || picker.canFocusCells()
            const refName = `day-${this.month}-${day}`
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
            }) // $nextTick needed when month is changed
        },
    },
    methods: {
        buefyClass,
        getDayPartClass(day: Date) {
            const classes = this.classObject(day)
            return this.buefyClass('datepicker.day', [classes, 'datepicker-cell'], { day, classes })
        },
        getEventPartClass({ type }: DatepickerEvent, day: Date) {
            return this.buefyClass('datepicker.event', ['event', type], { type, day })
        },
        /**
         * Not on a server: without a value this is today, which is another day in other time zones,
         * and Vue doesn't correct attributes when it takes over the HTML (#4651).
         */
        isTabStop(date: Date) {
            return (
                this.day === date.getDate() && this.month === date.getMonth() && !isLikeServer(this)
            )
        },
        firstWeekOffset(year: number, dow: number, doy: number) {
            // first-week day -- which january is always in the first week (4 for iso, 1 for other)
            const fwd = 7 + dow - doy
            // first-week day local weekday -- which local weekday is fwd
            const firstJanuary = new Date(year, 0, fwd)
            const fwdlw = (7 + firstJanuary.getDay() - dow) % 7
            return -fwdlw + fwd - 1
        },
        daysInYear(year: number) {
            return this.isLeapYear(year) ? 366 : 365
        },
        isLeapYear(year: number) {
            return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
        },
        getSetDayOfYear(input: Date) {
            return Math.round((+input - +new Date(input.getFullYear(), 0, 1)) / 864e5) + 1
        },
        weeksInYear(year: number, dow: number, doy: number) {
            const weekOffset = this.firstWeekOffset(year, dow, doy)
            const weekOffsetNext = this.firstWeekOffset(year + 1, dow, doy)
            return (this.daysInYear(year) - weekOffset + weekOffsetNext) / 7
        },
        getWeekNumber(mom: Date): WeekNumber {
            const dow = this.firstDayOfWeek! // first day of week
            // Rules for the first week : 1 for the 1st January, 4 for the 4th January
            const doy = this.rulesForFirstWeek!
            const weekOffset = this.firstWeekOffset(mom.getFullYear(), dow, doy)
            const week = Math.floor((this.getSetDayOfYear(mom) - weekOffset - 1) / 7) + 1
            let resWeek
            let resYear
            if (week < 1) {
                resYear = mom.getFullYear() - 1
                resWeek = week + this.weeksInYear(resYear, dow, doy)
            } else if (week > this.weeksInYear(mom.getFullYear(), dow, doy)) {
                resWeek = week - this.weeksInYear(mom.getFullYear(), dow, doy)
                resYear = mom.getFullYear() + 1
            } else {
                resYear = mom.getFullYear()
                resWeek = week
            }
            return { week: resWeek, year: resYear }
        },
        clickWeekNumber(weekData: WeekNumber) {
            if (this.weekNumberClickable) {
                ;(this.$datepicker as IDatepicker).$emit(
                    'week-number-click',
                    weekData.week,
                    weekData.year,
                )
            }
        },
        /*
         * Check that selected day is within earliest/latest params and
         * is within the shown month
         */
        selectableDate(day: Date, shownMonth?: number) {
            const validity = []

            if (this.minDate) {
                validity.push(day >= this.minDate)
            }

            if (this.maxDate) {
                validity.push(day <= this.maxDate)
            }

            if (this.nearbyMonthDays && !this.nearbySelectableMonthDays) {
                validity.push(day.getMonth() === (shownMonth ?? this.month))
            }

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
                            day.getDate() === enabledDate.getDate() &&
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
                            day.getDate() !== disabledDate.getDate() ||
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

        /*
         * Emit select event with chosen date as payload
         */
        emitChosenDate(day: Date) {
            if (this.disabled) return

            if (this.selectableDate(day)) {
                this.$emit('select', day)
            }
        },

        // TODO: return undefined instead of boolean if no events
        eventsDateMatch(day: Date) {
            if (!this.events || !this.events.length) return false

            const dayEvents: DatepickerEvent[] = []

            for (let i = 0; i < this.events.length; i++) {
                if (this.events[i].date.getDay() === day.getDay()) {
                    dayEvents.push(this.events[i])
                }
            }

            if (!dayEvents.length) {
                return false
            }

            return dayEvents
        },

        /*
         * Build classObject for cell using validations
         */
        classObject(day: Date) {
            function dateMatch(
                dateOne: Date,
                dateTwo: Date | Date[] | undefined,
                multiple?: boolean,
            ) {
                // if either date is null or undefined, return false
                // if using multiple flag, return false
                if (!dateOne || !dateTwo || multiple) {
                    return false
                }

                if (Array.isArray(dateTwo)) {
                    return dateTwo.some(
                        (date) =>
                            dateOne.getDate() === date.getDate() &&
                            dateOne.getFullYear() === date.getFullYear() &&
                            dateOne.getMonth() === date.getMonth(),
                    )
                }
                return (
                    dateOne.getDate() === dateTwo.getDate() &&
                    dateOne.getFullYear() === dateTwo.getFullYear() &&
                    dateOne.getMonth() === dateTwo.getMonth()
                )
            }

            function dateWithin(
                dateOne: Date,
                dates: Date | Date[] | undefined,
                multiple?: boolean,
            ) {
                if (!Array.isArray(dates) || multiple || !dates[0] || !dates[1]) {
                    return false
                }

                // compare by day only, ignoring time, so a range boundary
                // with a non-zero time doesn't also count as "within"
                const stripTime = (date: Date) =>
                    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()

                const day = stripTime(dateOne)
                return day > stripTime(dates[0]) && day < stripTime(dates[1])
            }

            return {
                'is-selected':
                    dateMatch(day, this.selectedDate) ||
                    dateWithin(day, this.selectedDate, this.multiple),
                'is-first-selected': dateMatch(
                    day,
                    Array.isArray(this.selectedDate) ? this.selectedDate[0] : undefined,
                    this.multiple,
                ),
                'is-within-selected': dateWithin(day, this.selectedDate, this.multiple),
                'is-last-selected': dateMatch(
                    day,
                    Array.isArray(this.selectedDate) ? this.selectedDate[1] : undefined,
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
                'is-invisible': !this.nearbyMonthDays && day.getMonth() !== this.month,
                'is-nearby': this.nearbySelectableMonthDays && day.getMonth() !== this.month,
                'has-event': this.eventsDateMatch(day),
                [this.indicators!]: this.eventsDateMatch(day),
            }
        },
        setRangeHoverEndDate(day: Date) {
            if (this.range) {
                this.$emit('rangeHoverEndDate', day)
            }
        },

        manageKeydown(event: KeyboardEvent, weekDay: Date) {
            // https://developer.mozilla.org/fr/docs/Web/API/KeyboardEvent/key/Key_Values#Navigation_keys
            const { key } = event
            let preventDefault = true
            switch (key) {
                case 'Tab': {
                    preventDefault = false
                    break
                }

                case ' ':
                case 'Space':
                case 'Spacebar':
                case 'Enter': {
                    this.emitChosenDate(weekDay)
                    break
                }

                case 'ArrowLeft':
                case 'Left': {
                    // The next day is on the left in right-to-left pages. `$el` is no element in a
                    // development build, because of the comments around the root.
                    this.changeFocus(
                        weekDay,
                        isLaidOutRightToLeft(event.currentTarget as Element) ? 1 : -1,
                    )
                    break
                }
                case 'ArrowRight':
                case 'Right': {
                    this.changeFocus(
                        weekDay,
                        isLaidOutRightToLeft(event.currentTarget as Element) ? -1 : 1,
                    )
                    break
                }
                case 'ArrowUp':
                case 'Up': {
                    this.changeFocus(weekDay, -7)
                    break
                }
                case 'ArrowDown':
                case 'Down': {
                    this.changeFocus(weekDay, 7)
                    break
                }
            }

            if (preventDefault) {
                event.preventDefault()
            }
        },

        changeFocus(day: Date, inc: number) {
            const nextDay = findFocusableDate(day, inc, {
                add: addDays,
                // The picker shows the month of the day that gets the focus
                isSelectable: (date) => this.selectableDate(date, date.getMonth()),
                minDate: this.minDate,
                maxDate: this.maxDate,
            })
            if (!nextDay) return
            this.setRangeHoverEndDate(nextDay)
            this.$emit('change-focus', nextDay)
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
