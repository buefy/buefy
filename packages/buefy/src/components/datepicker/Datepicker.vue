<template>
    <div :class="rootPartClass" v-bind="rootAttrs">
        <b-dropdown
            v-if="!isMobile || inline"
            ref="dropdown"
            :position="position"
            :disabled="disabledOrUndefined"
            :inline="inline"
            :mobile-modal="mobileModal"
            :trap-focus="trapFocus"
            :aria-role="ariaRole"
            :append-to-body="appendToBody"
            :render-on-open="renderOnOpen"
            append-to-body-copy-parent
            :keyboard-navigation="false"
            @active-change="onActiveChange"
            :trigger-tabindex="-1">
            <template #trigger="props" v-if="!inline">
                <slot name="trigger" v-bind="props">
                    <b-input
                        ref="input"
                        autocomplete="off"
                        :model-value="formattedValue"
                        :placeholder="placeholder"
                        :size="size"
                        :icon="icon"
                        :icon-right="iconRight"
                        :icon-right-clickable="iconRightClickable"
                        :aria-icon-right-label="ariaIconRightLabel"
                        :icon-pack="iconPack"
                        :rounded="rounded"
                        :loading="loading"
                        :status-icon="statusIcon"
                        :disabled="disabledOrUndefined"
                        :readonly="!editable"
                        v-bind="inputAttrs"
                        :compat-fallthrough="false"
                        :use-html5-validation="false"
                        @click="onInputClick"
                        @icon-right-click="$emit('icon-right-click', $event)"
                        @keydown.enter="startEnter"
                        @keydown.tab="skipClosingCalendar"
                        @keyup.enter="openWithKeyboard"
                        @change="onChange($event.target.value)"
                        @focus="handleOnFocus" />
                </slot>
            </template>

            <b-dropdown-item
                :disabled="disabledOrUndefined"
                :focusable="focusable"
                custom
                @pointerdown.capture="onCalendarPress"
                @keydown.capture="onCalendarPress"
                v-bind="panelPartAttrs">
                <div>
                    <header :class="buefyClass('datepicker.header', 'datepicker-header')">
                        <template v-if="$slots.header !== undefined && $slots.header([]).length">
                            <slot name="header" />
                        </template>
                        <div v-else :class="navigationPartClass">
                            <a
                                v-show="!showPrev && !disabled"
                                :class="getNavigationButtonPartClass('previous')"
                                role="button"
                                href="#"
                                :disabled="disabledOrUndefined"
                                :aria-label="ariaPreviousLabel ?? buefyArrowTexts.previous"
                                @click.prevent="prev"
                                @keydown.enter.prevent="prev"
                                @keydown.space.prevent="prev">
                                <b-icon
                                    v-bind="getNavigationIconPartAttrs('previous')"
                                    :icon="iconPrev"
                                    :pack="iconPack"
                                    both
                                    type="is-primary is-clickable" />
                            </a>
                            <a
                                v-show="!showNext && !disabled"
                                :class="getNavigationButtonPartClass('next')"
                                role="button"
                                href="#"
                                :disabled="disabledOrUndefined"
                                :aria-label="ariaNextLabel ?? buefyArrowTexts.next"
                                @click.prevent="next"
                                @keydown.enter.prevent="next"
                                @keydown.space.prevent="next">
                                <b-icon
                                    v-bind="getNavigationIconPartAttrs('next')"
                                    :icon="iconNext"
                                    :pack="iconPack"
                                    both
                                    type="is-primary is-clickable" />
                            </a>
                            <div :class="buefyClass('datepicker.selects', 'pagination-list')">
                                <b-field>
                                    <b-select
                                        v-if="!isTypeMonth"
                                        v-model="focusedDateData.month"
                                        :aria-label="buefyTexts.month"
                                        :disabled="disabledOrUndefined"
                                        :size="size">
                                        <option
                                            v-for="month in listOfMonths"
                                            :value="month.index"
                                            :key="month.name"
                                            :disabled="month.disabled || undefined">
                                            {{ month.name }}
                                        </option>
                                    </b-select>
                                    <b-select
                                        v-model="focusedDateData.year"
                                        :aria-label="buefyTexts.year"
                                        :disabled="disabledOrUndefined"
                                        :size="size">
                                        <option
                                            v-for="year in listOfYears"
                                            :value="year"
                                            :key="year">
                                            {{ year }}
                                        </option>
                                    </b-select>
                                </b-field>
                            </div>
                        </div>
                    </header>
                    <div v-if="!isTypeMonth" :class="contentPartClass">
                        <b-datepicker-table
                            v-model="computedValue"
                            :day-names="newDayNames"
                            :month-names="newMonthNames"
                            :first-day-of-week="firstDayOfWeek"
                            :rules-for-first-week="rulesForFirstWeek"
                            :min-date="minDate"
                            :max-date="maxDate"
                            :focused="focusedDateData"
                            :disabled="disabledOrUndefined"
                            :unselectable-dates="unselectableDates"
                            :unselectable-days-of-week="unselectableDaysOfWeek"
                            :selectable-dates="selectableDates"
                            :events="events"
                            :indicators="indicators"
                            :date-creator="dateCreator"
                            :type-month="isTypeMonth"
                            :nearby-month-days="nearbyMonthDays"
                            :nearby-selectable-month-days="nearbySelectableMonthDays"
                            :show-week-number="showWeekNumber"
                            :week-number-clickable="weekNumberClickable"
                            :range="range"
                            :multiple="multiple"
                            @range-start="(date) => $emit('range-start', date)"
                            @range-end="(date) => $emit('range-end', date)"
                            @close="togglePicker(false)"
                            @update:focused="focusedDateData = $event" />
                    </div>
                    <div v-else>
                        <b-datepicker-month
                            v-model="computedValue"
                            :month-names="newMonthNames"
                            :min-date="minDate"
                            :max-date="maxDate"
                            :focused="focusedDateData"
                            :disabled="disabledOrUndefined"
                            :unselectable-dates="unselectableDates"
                            :unselectable-days-of-week="unselectableDaysOfWeek"
                            :selectable-dates="selectableDates"
                            :events="events"
                            :indicators="indicators"
                            :date-creator="dateCreator"
                            :range="range"
                            :multiple="multiple"
                            @range-start="(date) => $emit('range-start', date)"
                            @range-end="(date) => $emit('range-end', date)"
                            @close="togglePicker(false)"
                            @change-focus="changeFocus"
                            @update:focused="focusedDateData = $event" />
                    </div>
                </div>

                <footer
                    v-if="$slots.default !== undefined && $slots.default([]).length"
                    :class="footerPartClass">
                    <slot />
                </footer>
            </b-dropdown-item>
        </b-dropdown>

        <b-input
            v-else
            ref="input"
            :type="!isTypeMonth ? 'date' : 'month'"
            autocomplete="off"
            :model-value="formatNative(computedValue as Date | null | undefined)"
            :placeholder="placeholder"
            :size="size"
            :icon="icon"
            :icon-pack="iconPack"
            :rounded="rounded"
            :loading="loading"
            :status-icon="statusIcon"
            :max="formatNative(maxDate)"
            :min="formatNative(minDate)"
            :disabled="disabledOrUndefined"
            :readonly="false"
            v-bind="inputAttrs"
            :compat-fallthrough="false"
            :use-html5-validation="false"
            @change="onChangeNativePicker"
            @focus="onFocus"
            @blur="onBlur" />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { PropType } from 'vue'

import CompatFallthroughMixin from '../../utils/CompatFallthroughMixin'
import { useFormElementMixin } from '../../utils/FormElementMixin'
import { isMobile, getMonthNames, getWeekdayNames, matchWithGroups } from '../../utils/helpers'
import { currentConfig, getConfig, withConfig } from '../../utils/appConfig'
import { buefyClass, getRootPartAttrs } from '../../utils/cssAdapter'
import type { CssClasses } from '../../utils/cssAdapter'
import { textsOf, datepickerTexts } from '../../utils/texts'
import type { BuefyTexts } from '../../utils/texts'
import { endEnter, startEnter } from '../../utils/enterKey'
import { literalToPattern } from '../../utils/dayPeriod'
import { dateTimeFormat } from '../../utils/intl'
import {
    getPlainParts,
    hasOtherText,
    readableText,
    toUsualDate,
    withUsualYear,
} from '../../utils/localeText'
import { isEscapeTarget } from '../../utils/openOverlays'
import { isEndOfPress, isFocusReturning, trackPresses } from '../../utils/overlayFocus'
import { returnFocus } from '../../utils/returnFocus'
import { endTakeover, isLikeServer, startTakeover } from '../../utils/ssr'

import BDropdown from '../dropdown/Dropdown.vue'
import BDropdownItem from '../dropdown/DropdownItem.vue'
import BInput from '../input/Input.vue'
import BField from '../field/Field.vue'
import BSelect from '../select/Select.vue'
import BIcon from '../icon/Icon.vue'

import BDatepickerTable from './DatepickerTable.vue'
import BDatepickerMonth from './DatepickerMonth.vue'
import type {
    DateFormatter,
    DateParser,
    DatepickerEvent,
    DateSelector,
    FocusedDate,
    IDatepicker,
} from './types'

type BDropdownInstance = InstanceType<typeof BDropdown>
type BInputInstance = InstanceType<typeof BInput>

interface MonthInfo {
    name: string
    index: number
    disabled: boolean
}

const defaultDateFormatter: DateFormatter = (date, vm) => {
    const targetDates = Array.isArray(date) ? date : [date]
    const dates = targetDates.map((date) => {
        const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12)
        return !vm.isTypeMonth ? vm.dtf.format(d) : vm.dtfMonth.format(d)
    })
    return !vm.multiple ? dates.join(' - ') : dates.join(', ')
}

/**
 * Reads a date in the format of the locale.
 *
 * @returns `undefined` if the text has another format, and `null` if it has no such date
 */
const parseLocaleDate = (date: string, vm: IDatepicker): Date | null | undefined => {
    if (vm.dtf.formatToParts && typeof vm.dtf.formatToParts === 'function') {
        const format = vm.isTypeMonth ? vm.dtfMonth : vm.dtf
        const isOther = hasOtherText(format)
        const formatRegex = getPlainParts(format, new Date(2000, 11, 25))
            .map((part) => {
                if (part.type === 'literal') {
                    return isOther ? literalToPattern(part.value) : part.value
                }
                return `((?!=<${part.type}>)${part.type === 'era' ? '\\D*' : '\\d+'})`
            })
            .join('')
        const { computedValue } = vm as IDatepicker & { computedValue?: Date | Date[] | null }
        const dateGroups = toUsualDate(
            format,
            matchWithGroups(formatRegex, readableText(format, date)),
            Array.isArray(computedValue) ? null : computedValue,
        )
        if (!dateGroups) return null

        // We do a simple validation for the group.
        // If it is not valid, it will fallback to Date.parse below
        if (
            dateGroups.year &&
            dateGroups.year.length === 4 &&
            dateGroups.month &&
            +dateGroups.month <= 12
        ) {
            if (vm.isTypeMonth) return new Date(+dateGroups.year, +dateGroups.month - 1)
            else if (dateGroups.day && +dateGroups.day <= 31) {
                return new Date(+dateGroups.year, +dateGroups.month - 1, +dateGroups.day, 12)
            }
        }
    }
    return undefined
}

/**
 * Reads two dates with the " - " that the default formatter puts between them. The spaces matter,
 * because the dates of some languages contain dashes.
 *
 * @returns `null` if one of them can't be read, and `undefined` if the text isn't a range
 */
const parseRange = (text: string, vm: IDatepicker): Date[] | null | undefined => {
    // Not `\s+`, which takes seconds for a long row of spaces in a text that someone pastes
    const parts = text.trim().split(/\s-\s/)
    if (parts.length === 1) return undefined
    const dates = parts.map((part) => parseDate(part.trim(), vm))
    const isRange = dates.length === 2 && dates.every((date) => date && !isNaN(+date))
    // like in the calendar, the order doesn't matter
    return isRange ? (dates as Date[]).sort((a, b) => +a - +b) : null
}

const defaultDateParser = (date: string, vm: IDatepicker): Date | Date[] | null => {
    if (vm.range) {
        const range = parseRange(date, vm)
        if (range !== undefined) return range
    }
    if (!vm.multiple) return parseDate(date, vm)
    // the default formatter puts commas between multiple dates
    const dates = date
        .split(',')
        .map((text) => parseLocaleDate(text, vm))
        .filter((date): date is Date => !!date)
    return dates.length ? dates : parseDate(date, vm)
}

/** Reads one date, also if it isn't in the format of the locale. */
function parseDate(date: string, vm: IDatepicker): Date | null {
    const localeDate = parseLocaleDate(date, vm)
    if (localeDate !== undefined) return localeDate
    // Fallback if formatToParts is not supported or if we were not able to parse a valid date
    return withUsualYear(vm.dtf, date, parseOtherFormat(date, vm))
}

function parseOtherFormat(date: string, vm: IDatepicker): Date | null {
    if (!vm.isTypeMonth) return new Date(Date.parse(date))
    if (date) {
        const s = date.split('/')
        const year = s[0].length === 4 ? s[0] : s[1]
        const month = s[0].length === 2 ? s[0] : s[1]
        if (year && month) {
            return new Date(parseInt(year, 10), parseInt(month, 10) - 1, 1, 0, 0, 0, 0)
        }
    }
    return null
}

/** Splits a date up, after moving it into the given limits. */
function toFocusedDate(date: Date, min?: Date | null, max?: Date | null): FocusedDate {
    if (max && date > max) date = max
    if (min && date < min) date = min
    return { day: date.getDate(), month: date.getMonth(), year: date.getFullYear() }
}

// the options of the app are used if they are set
const configuredDateFormatter = withConfig((config, date: Date, vm: IDatepicker) => {
    if (typeof config.defaultDateFormatter === 'function') {
        return config.defaultDateFormatter(date)
    } else {
        return defaultDateFormatter(date, vm)
    }
})

const configuredDateParser = withConfig((config, date: string, vm: IDatepicker) => {
    if (typeof config.defaultDateParser === 'function') {
        return config.defaultDateParser(date)
    } else {
        return defaultDateParser(date, vm) as Date | null
    }
})

const configuredDateCreator = withConfig((config) => {
    if (typeof config.defaultDateCreator === 'function') {
        return config.defaultDateCreator()
    } else {
        return new Date()
    }
})

export default defineComponent({
    name: 'BDatepicker',
    // In vue/compat mode, INSTANCE_LISTENERS defaults to true and strips
    // event listeners out of $attrs, breaking the v-bind="inputAttrs" forwarding below.
    compatConfig: { INSTANCE_LISTENERS: false },
    components: {
        BDatepickerTable,
        BDatepickerMonth,
        BInput,
        BField,
        BSelect,
        BIcon,
        BDropdown,
        BDropdownItem,
    },
    mixins: [CompatFallthroughMixin, useFormElementMixin<HTMLInputElement>()],
    provide() {
        return {
            $datepicker: this,
        }
    },
    props: {
        /** @deprecated Has no effect on this component. */
        maxlength: [Number, String],
        modelValue: {
            type: [Date, Array<Date>, null] as PropType<Date | Date[] | null>,
        },
        dayNames: {
            type: [Array<string>, null] as PropType<string[] | null>,
            default: () => {
                const config = currentConfig()
                if (!Array.isArray(config.defaultDayNames)) {
                    return undefined
                }
                return config.defaultDayNames
            },
        },
        monthNames: {
            type: [Array<string>, null] as PropType<string[] | null>,
            default: () => {
                const config = currentConfig()
                if (!Array.isArray(config.defaultMonthNames)) {
                    return undefined
                }
                return config.defaultMonthNames
            },
        },
        firstDayOfWeek: {
            type: Number,
            default: () => {
                const config = currentConfig()
                if (typeof config.defaultFirstDayOfWeek === 'number') {
                    return config.defaultFirstDayOfWeek
                } else {
                    return 0
                }
            },
        },
        inline: Boolean,
        minDate: [Date, null] as PropType<Date | null>,
        maxDate: [Date, null] as PropType<Date | null>,
        focusedDate: Date,
        placeholder: String,
        editable: Boolean,
        disabled: Boolean,
        horizontalTimePicker: Boolean,
        unselectableDates: [Array, Function] as PropType<Date[] | DateSelector>,
        unselectableDaysOfWeek: {
            type: [Array<number>, null] as PropType<number[] | null>,
            default: () => currentConfig().defaultUnselectableDaysOfWeek,
        },
        selectableDates: [Array, Function] as PropType<Date[] | DateSelector>,
        dateFormatter: {
            type: Function as PropType<DateFormatter>,
            default: configuredDateFormatter,
        },
        dateParser: {
            type: Function as PropType<DateParser>,
            default: configuredDateParser,
        },
        dateCreator: {
            type: Function as PropType<() => Date>,
            default: configuredDateCreator,
        },
        mobileNative: {
            type: Boolean,
            default: () => currentConfig().defaultDatepickerMobileNative,
        },
        position: String,
        iconRight: String,
        iconRightClickable: Boolean,
        ariaIconRightLabel: String,
        events: Array<Date | DatepickerEvent>,
        indicators: {
            type: String,
            default: 'dots',
        },
        openOnFocus: Boolean,
        iconPrev: {
            type: String,
            default: () => currentConfig().defaultIconPrev,
        },
        iconNext: {
            type: String,
            default: () => currentConfig().defaultIconNext,
        },
        yearsRange: {
            type: Array<number>,
            default: () => currentConfig().defaultDatepickerYearsRange,
        },
        type: {
            type: String,
            validator: (value) => {
                return ['month'].indexOf(value as string) >= 0
            },
        },
        nearbyMonthDays: {
            type: Boolean,
            default: () => currentConfig().defaultDatepickerNearbyMonthDays,
        },
        nearbySelectableMonthDays: {
            type: Boolean,
            default: () => currentConfig().defaultDatepickerNearbySelectableMonthDays,
        },
        showWeekNumber: {
            type: Boolean,
            default: () => currentConfig().defaultDatepickerShowWeekNumber,
        },
        weekNumberClickable: {
            type: Boolean,
            default: () => currentConfig().defaultDatepickerWeekNumberClickable,
        },
        rulesForFirstWeek: {
            type: Number,
            default: () => 4,
        },
        range: {
            type: Boolean,
            default: false,
        },
        closeOnClick: {
            type: Boolean,
            default: true,
        },
        multiple: {
            type: Boolean,
            default: false,
        },
        mobileModal: {
            type: Boolean,
            default: () => currentConfig().defaultDatepickerMobileModal,
        },
        focusable: {
            type: Boolean,
            default: true,
        },
        trapFocus: {
            type: Boolean,
            default: () => currentConfig().defaultTrapFocus,
        },
        appendToBody: Boolean,
        /** Whether the calendar is left out until the picker opens for the first time. */
        renderOnOpen: {
            type: Boolean,
            default: () => currentConfig().defaultRenderOnOpen,
        },
        ariaNextLabel: String,
        ariaPreviousLabel: String,
    },
    emits: {
        /* eslint-disable @typescript-eslint/no-unused-vars */
        'active-change': (_active: boolean) => true,
        'change-month': (_month: number) => true,
        'change-year': (_year: number) => true,
        'icon-right-click': (_event: MouseEvent) => true,
        'range-end': (_date: Date) => true,
        'range-start': (_date: Date) => true,
        'update:modelValue': (_value: Date | Date[] | null | undefined) => true,
        'week-number-click': (_week: number, _year: number) => true, // emitted by `DatepickerTableRow`
        /* eslint-enable @typescript-eslint/no-unused-vars */
    },
    data() {
        const value = Array.isArray(this.modelValue) ? this.modelValue[0] : this.modelValue

        return {
            dateSelected: this.modelValue,
            focusedDateData: value
                ? toFocusedDate(value)
                : toFocusedDate(this.focusedDate || this.dateCreator(), this.minDate, this.maxDate),
            /** Whether the focus was in here before the shown day or month changed. */
            hadFocus: null as boolean | null,
            _elementRef: 'input',
            _isDatepicker: true,
            _isTouched: false,
        }
    },
    computed: {
        rootPartClass(): CssClasses {
            const classes = ['datepicker control', this.size, { 'is-expanded': this.expanded }]
            return this.buefyClass('datepicker', classes)
        },
        panelPartAttrs(): object {
            const classes = { 'dropdown-horizontal-timepicker': this.horizontalTimePicker }
            return getRootPartAttrs(this, 'datepicker.panel', classes)
        },
        navigationPartClass(): CssClasses {
            const classes = ['pagination field is-centered', this.size]
            return this.buefyClass('datepicker.navigation', classes)
        },
        contentPartClass(): CssClasses {
            return this.buefyClass('datepicker.content', [
                'datepicker-content',
                { 'content-horizontal-timepicker': this.horizontalTimePicker },
            ])
        },
        footerPartClass(): CssClasses {
            return this.buefyClass('datepicker.footer', [
                'datepicker-footer',
                { 'footer-horizontal-timepicker': this.horizontalTimePicker },
            ])
        },
        buefyTexts(): BuefyTexts['datepicker'] {
            return textsOf(getConfig(this.$.appContext), 'datepicker', datepickerTexts)
        },
        /** Names of the arrows, which move by a year when picking a month. */
        buefyArrowTexts(): { previous: string; next: string } {
            const { previousMonth, nextMonth, previousYear, nextYear } = this.buefyTexts
            return this.isTypeMonth
                ? { previous: previousYear, next: nextYear }
                : { previous: previousMonth, next: nextMonth }
        },
        // attributes for the input. `value` is not a prop; forwarded, it would
        // replace the formatted value (e.g. a Vue 2 style `:value` with v-model, #4116).
        // Built from $attrs rather than the fallthroughAttrs computed: without
        // compat-fallthrough that returns the same $attrs object, so Vue 3.4 would
        // not recompute a copy of it when the attributes change.
        inputAttrs() {
            /* eslint-disable @typescript-eslint/no-unused-vars */
            const { value: _, ...attrs } = this.$attrs
            if (!this.compatFallthrough) return attrs
            const { style: _1, class: _2, id: _3, ...rest } = attrs
            /* eslint-enable @typescript-eslint/no-unused-vars */
            return this.isIdForInput ? { ...rest, id: attrs.id } : rest
        },
        computedValue: {
            get() {
                return this.dateSelected
            },
            set(value: Date | Date[] | null | undefined) {
                this.updateInternalState(value)
                if (!this.multiple) this.togglePicker(false)
                this.$emit('update:modelValue', value)
                if (this.useHtml5Validation) {
                    this.$nextTick(() => {
                        this.checkHtml5Validity()
                    })
                }
            },
        },
        formattedValue() {
            return this.formatValue(this.computedValue)
        },
        localeOptions() {
            return dateTimeFormat(this.locale, {
                year: 'numeric',
                month: 'numeric',
            }).resolvedOptions() as Intl.DateTimeFormatOptions
        },
        dtf() {
            return dateTimeFormat(this.locale)
        },
        dtfMonth() {
            return dateTimeFormat(this.locale, {
                year: this.localeOptions.year || 'numeric',
                month: this.localeOptions.month || '2-digit',
            })
        },
        newMonthNames() {
            if (Array.isArray(this.monthNames)) {
                return this.monthNames
            }
            return getMonthNames(this.locale)
        },
        newDayNames() {
            if (Array.isArray(this.dayNames)) {
                return this.dayNames
            }
            return getWeekdayNames(this.locale)
        },
        listOfMonths(): MonthInfo[] {
            let minMonth = 0
            let maxMonth = 12
            if (this.minDate && this.focusedDateData.year === this.minDate.getFullYear()) {
                minMonth = this.minDate.getMonth()
            }
            if (this.maxDate && this.focusedDateData.year === this.maxDate.getFullYear()) {
                maxMonth = this.maxDate.getMonth()
            }
            return this.newMonthNames.map((name, index) => {
                return {
                    name,
                    index,
                    disabled: index < minMonth || index > maxMonth,
                }
            })
        },
        /*
         * Returns an array of years for the year dropdown. If earliest/latest
         * dates are set by props, range of years will fall within those dates.
         */
        listOfYears() {
            let latestYear = this.focusedDateData.year + this.yearsRange[1]
            if (this.maxDate && this.maxDate.getFullYear() < latestYear) {
                latestYear = Math.max(this.maxDate.getFullYear(), this.focusedDateData.year)
            }

            let earliestYear = this.focusedDateData.year + this.yearsRange[0]
            if (this.minDate && this.minDate.getFullYear() > earliestYear) {
                earliestYear = Math.min(this.minDate.getFullYear(), this.focusedDateData.year)
            }

            const arrayOfYears = []
            for (let i = earliestYear; i <= latestYear; i++) {
                arrayOfYears.push(i)
            }

            return arrayOfYears.reverse()
        },

        showPrev() {
            if (!this.minDate) return false
            if (this.isTypeMonth) {
                return this.focusedDateData.year <= this.minDate.getFullYear()
            }
            const dateToCheck = new Date(this.focusedDateData.year, this.focusedDateData.month)
            const date = new Date(this.minDate.getFullYear(), this.minDate.getMonth())
            return dateToCheck <= date
        },

        showNext() {
            if (!this.maxDate) return false
            if (this.isTypeMonth) {
                return this.focusedDateData.year >= this.maxDate.getFullYear()
            }
            const dateToCheck = new Date(this.focusedDateData.year, this.focusedDateData.month)
            const date = new Date(this.maxDate.getFullYear(), this.maxDate.getMonth())
            return dateToCheck >= date
        },

        isMobile() {
            const isNative = this.mobileNative && isMobile.any()
            // a server doesn't know the device, and renders the dropdown (#4651)
            return isNative && !this.inline && isLikeServer(this) ? false : isNative
        },

        isTypeMonth() {
            return this.type === 'month'
        },

        ariaRole() {
            if (!this.inline) {
                return 'dialog'
            } else {
                return undefined
            }
        },

        disabledOrUndefined() {
            // On Vue 3, setting a boolean attribute `false` does not remove it,
            // `null` or `undefined` has to be given to remove it.
            return this.disabled || undefined
        },
    },
    watch: {
        /*
         * When v-model is changed:
         *   1. Update internal value.
         *   2. If it's invalid, validate again.
         */
        modelValue(value) {
            // a range picked by the user is the current value already
            if (this.range && Array.isArray(value)) this.focusOnRange(value)
            this.updateInternalState(value)
            if (!this.multiple) this.togglePicker(false)
        },

        focusedDate(value) {
            if (value) {
                this.focusedDateData = toFocusedDate(value)
            }
        },

        minDate() {
            this.keepFocusInRange()
        },

        maxDate() {
            this.keepFocusInRange()
        },

        focusedDateData: {
            handler() {
                if (this.hadFocus !== null) return
                // no element yet if the first render moves to a day that can be selected
                const el = this.$el as Element | null
                const active = (el?.getRootNode() as Document | ShadowRoot | undefined)
                    ?.activeElement
                this.hadFocus = !!active && el!.contains(active)
                // two, because the first can run before the watchers of the days and months, which
                // ask `canFocusCells()`: Vue may not have planned the update yet
                this.$nextTick(() => {
                    this.$nextTick(() => {
                        this.hadFocus = null
                    })
                })
            },
            deep: true,
            // before the page changes, because another month can remove the day that has the focus
            flush: 'sync',
        },

        /*
         * Emit input event on month and/or year change
         */
        'focusedDateData.month'(value) {
            this.$emit('change-month', value)
        },
        'focusedDateData.year'(value) {
            this.$emit('change-year', value)
        },
    },
    methods: {
        buefyClass,
        getNavigationButtonPartClass(direction: 'previous' | 'next') {
            return this.buefyClass(
                'datepicker.navigation-button',
                `pagination-${direction}`,
                direction,
            )
        },
        getNavigationIconPartAttrs(direction: 'previous' | 'next'): object {
            return getRootPartAttrs(this, 'datepicker.navigation-icon', undefined, direction)
        },
        /**
         * For the days and months, which take the focus when another one is shown. An inline
         * calendar is always visible, so without this check it takes the focus from the page when
         * it loads or when the app changes its value. In a dropdown they are still visible while it
         * closes, and would take the focus back from the field.
         */
        canFocusCells(): boolean {
            if (this.inline) return !!this.hadFocus
            return !!(this.$refs.dropdown as BDropdownInstance | undefined)?.isActive
        },

        // the default trigger, or the native input on mobile, renders an input
        hasFallthroughInput(): boolean {
            return !this.inline && (!!this.isMobile || !this.$slots.trigger)
        },

        /*
         * Parse string into date
         */
        onChange(value: string) {
            // the type has no lists, although a range or multiple dates need them
            const date = this.dateParser(value, this) as Date | Date[] | null
            // with multiple, an empty list means that none of the dates could be read
            const isValid = Array.isArray(date)
                ? (this.multiple
                      ? date.length > 0 && date.every(Boolean)
                      : date.length === 0 || date.length === 2) && date.every((d) => !isNaN(+d))
                : date && !isNaN(date.valueOf())
            if (date && isValid) {
                if (this.range && Array.isArray(date)) this.focusOnRange(date)
                this.setEnteredValue(date)
            } else {
                // Force refresh input value when not valid date
                this.computedValue = null
                if (this.$refs.input) {
                    ;(this.$refs.input as BInputInstance).newValue = this.computedValue
                }
            }
        },

        /*
         * Format date into string
         */
        formatValue(value: Date | Date[] | null | undefined) {
            if (Array.isArray(value)) {
                const isArrayWithValidDates =
                    Array.isArray(value) && value.every((v) => !isNaN(v?.valueOf() ?? NaN))
                return isArrayWithValidDates ? this.dateFormatter([...value], this) : null
            }
            return value && !isNaN(value.valueOf()) ? this.dateFormatter(value, this) : null
        },

        /*
         * Either decrement month by 1 if not January or decrement year by 1
         * and set month to 11 (December) or decrement year when 'month'
         */
        prev() {
            if (this.disabled) return

            if (this.isTypeMonth) {
                this.focusedDateData.year -= 1
            } else {
                if (this.focusedDateData.month > 0) {
                    this.focusedDateData.month -= 1
                } else {
                    this.focusedDateData.month = 11
                    this.focusedDateData.year -= 1
                }
            }
        },

        /*
         * Either increment month by 1 if not December or increment year by 1
         * and set month to 0 (January) or increment year when 'month'
         */
        next() {
            if (this.disabled) return

            if (this.isTypeMonth) {
                this.focusedDateData.year += 1
            } else {
                if (this.focusedDateData.month < 11) {
                    this.focusedDateData.month += 1
                } else {
                    this.focusedDateData.month = 0
                    this.focusedDateData.year += 1
                }
            }
        },

        formatNative(value: Date | null | undefined) {
            return this.isTypeMonth ? this.formatYYYYMM(value) : this.formatYYYYMMDD(value)
        },

        /*
         * Format date into string 'YYYY-MM-DD'
         */
        formatYYYYMMDD(value: Date | null | undefined) {
            const date = new Date(value!)
            if (value && !isNaN(date.valueOf())) {
                const year = date.getFullYear()
                const month = date.getMonth() + 1
                const day = date.getDate()
                return (
                    year +
                    '-' +
                    ((month < 10 ? '0' : '') + month) +
                    '-' +
                    ((day < 10 ? '0' : '') + day)
                )
            }
            return ''
        },

        /*
         * Format date into string 'YYYY-MM'
         */
        formatYYYYMM(value: Date | null | undefined) {
            const date = new Date(value!)
            if (value && !isNaN(date.valueOf())) {
                const year = date.getFullYear()
                const month = date.getMonth() + 1
                return year + '-' + ((month < 10 ? '0' : '') + month)
            }
            return ''
        },

        /*
         * Parse date from string
         */
        onChangeNativePicker(event: { target?: { value: string } }) {
            const date = event.target!.value
            const s = date ? date.split('-') : []
            // a month input has no day: 'YYYY-MM' (#4047)
            if (s.length === (this.isTypeMonth ? 2 : 3)) {
                const year = parseInt(s[0], 10)
                const month = parseInt(s[1], 10) - 1
                const day = this.isTypeMonth ? 1 : parseInt(s[2], 10)
                this.setEnteredValue(new Date(year, month, day))
            } else {
                this.computedValue = null
            }
        },

        /*
         * Sets a typed value, or one of the native input. It replaces all of multiple dates.
         */
        setEnteredValue(value: Date | Date[]) {
            if (this.multiple) {
                const dates = Array.isArray(value) ? value : [value]
                this.focusedDateData = toFocusedDate(dates[dates.length - 1])
                this.computedValue = dates
            } else {
                this.computedValue = value
            }
        },

        updateInternalState(value: Date | Date[] | null | undefined) {
            if (this.dateSelected === value) return
            const isArray = Array.isArray(value)
            const currentDate =
                (isArray ? value[value.length - 1] : value) ||
                this.focusedDate ||
                this.dateCreator()
            if (
                !isArray ||
                (!this.range &&
                    this.dateSelected &&
                    value.length > (this.dateSelected as Date[]).length)
            ) {
                this.focusedDateData = value
                    ? toFocusedDate(currentDate)
                    : toFocusedDate(currentDate, this.minDate, this.maxDate)
            }
            this.dateSelected = value
        },

        /*
         * Moves to the start of a new range, unless a part of it is visible
         */
        focusOnRange(range: Date[]) {
            // incomplete ranges, such as [null, null], have no month to show
            if (!range[0] || !range[1]) return
            const old = this.dateSelected
            // an equal range is no reason to leave the month that the user is looking at
            if (Array.isArray(old) && range.every((date, i) => +date === +old[i])) return
            const { year, month } = this.focusedDateData
            const [start, end] = range.map((date) => date.getFullYear() * 12 + date.getMonth())
            const visible = year * 12 + month
            if (visible < start || visible > end) {
                this.focusedDateData = toFocusedDate(range[0])
            }
        },

        /*
         * Without a value, moves to the nearest month with selectable dates
         */
        keepFocusInRange() {
            const value = this.modelValue
            if (Array.isArray(value) ? value.length : value) return
            const { year, month, day } = this.focusedDateData
            this.focusedDateData = toFocusedDate(
                new Date(year, month, day),
                this.minDate,
                this.maxDate,
            )
        },

        startEnter,

        /*
         * Toggle datepicker
         */
        togglePicker(active: boolean) {
            if (this.$refs.dropdown) {
                const isActive =
                    typeof active === 'boolean'
                        ? active
                        : !(this.$refs.dropdown as BDropdownInstance).isActive
                if (isActive) {
                    ;(this.$refs.dropdown as BDropdownInstance).isActive = isActive
                } else if (this.closeOnClick) {
                    // the calendar closes with a click or a `keydown`, whose key is still down
                    const dropdown = this.$refs.dropdown as BDropdownInstance
                    const opensKeyboard = this.$data._isTouched
                    if (dropdown.isActive && returnFocus(dropdown, opensKeyboard)) trackPresses()
                    dropdown.isActive = isActive
                }
            }
        },

        /** Remembers whether a touch or a pen was used last in the calendar. */
        onCalendarPress(event: PointerEvent | KeyboardEvent) {
            const { pointerType } = event as PointerEvent
            this.$data._isTouched = pointerType === 'touch' || pointerType === 'pen'
        },

        openWithKeyboard(event: KeyboardEvent) {
            // first, because it also forgets the key
            if (endEnter(event) && !isEndOfPress(event)) this.togglePicker(true)
        },

        /**
         * Tab from a changed text applies it, which closes the calendar. But the browser has chosen
         * the calendar as the next stop before that, so the focus would get lost with it.
         */
        skipClosingCalendar(event: KeyboardEvent) {
            const dropdown = this.$refs.dropdown as BDropdownInstance
            const closes = dropdown.isActive && this.closeOnClick && !this.multiple
            const { value } = event.target as HTMLInputElement
            if (!closes || value === (this.formattedValue ?? '')) return
            const menu = dropdown.$refs.dropdownMenu as HTMLElement
            menu.inert = true
            // the browser moves the focus right after this event
            setTimeout(() => {
                menu.inert = false
            })
        },

        /*
         * Call default onFocus method and show datepicker
         */
        handleOnFocus(event?: Event) {
            this.onFocus(event)
            if (this.openOnFocus && !isFocusReturning()) {
                this.togglePicker(true)
            }
        },

        /*
         * Toggle dropdown
         */
        toggle() {
            if (this.mobileNative && this.isMobile) {
                const input = (this.$refs.input as BInputInstance).$refs.input as HTMLElement
                input.focus()
                input.click()
                return
            }
            ;(this.$refs.dropdown as BDropdownInstance).toggle()
        },

        /*
         * Avoid dropdown toggle when is already visible
         */
        onInputClick(event: MouseEvent) {
            if ((this.$refs.dropdown as BDropdownInstance).isActive) {
                event.stopPropagation()
            }
        },

        /*
         * Keypress event that is bound to the document.
         */
        keyPress(event: KeyboardEvent) {
            const dropdown = this.$refs.dropdown as BDropdownInstance | undefined
            if (!dropdown?.isActive || (event.key !== 'Escape' && event.key !== 'Esc')) return
            // the dropdown listens too, but components that extend this one may use the call
            if (!isEscapeTarget(dropdown, event)) return
            returnFocus(dropdown)
            this.togglePicker(false)
        },

        /*
         * Emit 'blur' event on dropdown is not active (closed)
         */
        onActiveChange(value: boolean) {
            if (!value) {
                this.onBlur()
            }
            /*
             * Emit 'active-change' when on dropdown active state change
             */
            this.$emit('active-change', value)
        },

        changeFocus(day: Date) {
            this.focusedDateData = {
                day: day.getDate(),
                month: day.getMonth(),
                year: day.getFullYear(),
            }
        },
    },
    created() {
        if (typeof window !== 'undefined') {
            document.addEventListener('keyup', this.keyPress)
        }
    },
    beforeMount() {
        startTakeover(this)
    },
    mounted() {
        endTakeover(this)
    },
    beforeUnmount() {
        if (typeof window !== 'undefined') {
            document.removeEventListener('keyup', this.keyPress)
        }
    },
})
</script>
