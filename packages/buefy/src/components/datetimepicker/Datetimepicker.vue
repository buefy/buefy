<template>
    <b-datepicker
        v-if="!isMobile || inline"
        ref="datepicker"
        v-model="computedValue"
        :status-icon="statusIcon"
        v-bind="{ useHtml5Validation, validationMessage, idOnInput, ...$attrs, ...datepicker }"
        :rounded="rounded"
        :open-on-focus="openOnFocus"
        :position="position"
        :loading="loading"
        :inline="inline"
        :editable="editable"
        :expanded="expanded"
        :close-on-click="false"
        :first-day-of-week="firstDayOfWeek"
        :rules-for-first-week="rulesForFirstWeek"
        :date-formatter="defaultDatetimeFormatter"
        :date-parser="parseTypedText"
        :min-date="minDate"
        :max-date="maxDate"
        :nearby-month-days="nearbyMonthDays"
        :icon="icon"
        :icon-right="iconRight"
        :icon-right-clickable="iconRightClickable"
        :aria-icon-right-label="ariaIconRightLabel"
        :icon-pack="iconPack"
        :size="datepickerSize"
        :placeholder="placeholder"
        :horizontal-time-picker="horizontalTimePicker"
        :range="false"
        :disabled="disabledOrUndefined"
        :mobile-native="isMobileNative"
        :locale="locale"
        :focusable="focusable"
        :append-to-body="appendToBody"
        :render-on-open="renderOnOpen"
        @focus="onFocus"
        @blur="onBlur"
        @active-change="onActiveChange"
        @icon-right-click="$emit('icon-right-click')"
        @change-month="$emit('change-month', $event)"
        @change-year="$emit('change-year', $event)">
        <nav :class="buefyClass('datetimepicker.row', 'level is-mobile')">
            <div :class="getItemPartClass('left')" v-if="$slots.left !== undefined">
                <slot name="left" />
            </div>
            <div :class="getItemPartClass()">
                <b-timepicker
                    ref="timepicker"
                    v-bind="timepicker"
                    v-model="computedValue"
                    inline
                    :editable="editable"
                    :min-time="minTime"
                    :max-time="maxTime"
                    :size="timepickerSize"
                    :disabled="timepickerDisabled || undefined"
                    :focusable="focusable"
                    :mobile-native="isMobileNative"
                    :locale="locale" />
            </div>
            <div :class="getItemPartClass('right')" v-if="$slots.right !== undefined">
                <slot name="right" />
            </div>
        </nav>
    </b-datepicker>
    <b-input
        v-else
        ref="input"
        type="datetime-local"
        autocomplete="off"
        :model-value="formatNative(computedValue)"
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
        :id-on-input="idOnInput"
        v-bind="$attrs"
        :use-html5-validation="useHtml5Validation"
        :validation-message="validationMessage"
        @change="onChangeNativePicker"
        @focus="onFocus"
        @blur="onBlur" />
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { PropType } from 'vue'

import FormElementMixin from '../../utils/FormElementMixin'
import { findDayPeriod, literalToPattern, takeDayPeriod, toHour24 } from '../../utils/dayPeriod'
import { isMobile, matchWithGroups } from '../../utils/helpers'
import { dateTimeFormat } from '../../utils/intl'
import { getPlainParts, readableText, toUsualDate, withUsualYear } from '../../utils/localeText'
import { currentConfig, getConfig, withConfig } from '../../utils/appConfig'
import { buefyClass } from '../../utils/cssAdapter'
import { endTakeover, isLikeServer, startTakeover, withBrowserSpaces } from '../../utils/ssr'
import BInput from '../input/Input.vue'
import BDatepicker from '../datepicker/Datepicker.vue'
import BTimepicker from '../timepicker/Timepicker.vue'

type BInputInstance = InstanceType<typeof BInput>
type BDatepickerInstance = InstanceType<typeof BDatepicker>
type BTimepickerInstance = InstanceType<typeof BTimepicker>

export type DatetimeFormatter = (date: Date) => string
export type DatetimeParser = (date: string) => Date | null
export type DatetimeCreator = (date: Date) => Date

const AM = 'AM'
const PM = 'PM'

/**
 * What the timepicker inside answers for the same props. The text field needs its format before
 * that timepicker exists, and a `ref` doesn't tell a computed value when it changes.
 */
const getTimeOptions = (vm: {
    timepicker?: Record<string, unknown>
    locale?: string | string[]
}) => {
    const options = vm.timepicker ?? {}
    const seconds = options.enableSeconds ?? options['enable-seconds']
    // as Vue reads a boolean prop
    const enableSeconds = seconds === '' || !!seconds
    const hourFormat = options.hourFormat ?? options['hour-format']
    const time: Intl.DateTimeFormatOptions = {
        hour: 'numeric',
        minute: 'numeric',
        second: enableSeconds ? 'numeric' : undefined,
    }
    const isHourFormat24 = hourFormat
        ? hourFormat === '24'
        : !dateTimeFormat(vm.locale, time).resolvedOptions().hour12
    return { enableSeconds, isHourFormat24, time }
}

/** The words for the two halves of the day in the timepicker inside. */
const getDayPeriods = (vm: Parameters<typeof getTimeOptions>[0]) => {
    const { isHourFormat24, time } = getTimeOptions(vm)
    const format = dateTimeFormat(vm.locale, { ...time, hourCycle: isHourFormat24 ? 'h23' : 'h12' })
    const getName = (hour: number, name: string) => {
        const parts = format.formatToParts(new Date(2020, 0, 1, hour))
        const dayPeriod = parts.find((part) => part.type === 'dayPeriod')
        return dayPeriod ? withBrowserSpaces(dayPeriod.value) : name
    }
    return { amString: getName(10, AM), pmString: getName(20, PM) }
}

const toPattern = (parts: Intl.DateTimeFormatPart[]) =>
    parts
        .map((part, idx) => {
            if (part.type === 'literal') {
                if (idx + 1 < parts.length && parts[idx + 1].type === 'hour') {
                    return '[^\\d]+'
                }
                return literalToPattern(part.value)
            } else if (part.type === 'dayPeriod') {
                // read by findDayPeriod
                return '\\D*'
            } else if (part.type === 'era') {
                return '((?!=<era>)\\D*)'
            }
            return `((?!=<${part.type}>)\\d+)`
        })
        .join('')

// reads only the date, which some languages end with a letter
const toDatePattern = (parts: Intl.DateTimeFormatPart[]) => {
    const isDate = parts.map(({ type }) => ['era', 'year', 'month', 'day'].includes(type))
    const end = isDate.lastIndexOf(true) + 1
    const date = toPattern(parts.slice(isDate.indexOf(true), end))
    const letters = (parts[end]?.value ?? '').replace(/[^\p{L}]/gu, '')
    return `^\\s*${date}[\\s.,${letters}]*$`
}

// Date.parse reads 07/06/2020 as July 6, also where the day comes first
const canSwapDayAndMonth = (text: string, parts: Intl.DateTimeFormatPart[]) => {
    const position = (type: string) => parts.findIndex((part) => part.type === type)
    if (position('day') > position('month')) return false
    const pairs = text
        // 2020-06-07 is the same everywhere
        .replace(/\d{4}[\s./-]+\d{1,2}[\s./-]+\d{1,2}/, '')
        // two short numbers that aren't a part of a time
        .matchAll(/(?:^|[^\d:])(\d{1,2})[\s.,;/-]+(\d{1,2})(?![\d:])/g)
    const isMonth = (value: number) => value >= 1 && value <= 12
    return [...pairs].some(([, a, b]) => +a !== +b && isMonth(+a) && isMonth(+b))
}

// the options of the app are used if they are set
const configuredDatetimeCreator = withConfig((config, date: Date) => {
    if (typeof config.defaultDatetimeCreator === 'function') {
        return config.defaultDatetimeCreator(date)
    } else {
        return date
    }
})

export default defineComponent({
    name: 'BDatetimepicker',
    components: {
        BDatepicker,
        BInput,
        BTimepicker,
    },
    mixins: [FormElementMixin],
    // In vue/compat mode, INSTANCE_LISTENERS defaults to true and strips
    // event listeners out of $attrs, breaking the v-bind="$attrs" forwarding below.
    compatConfig: { INSTANCE_LISTENERS: false },
    inheritAttrs: false,
    props: {
        /** @deprecated Has no effect on this component. */
        maxlength: [Number, String],
        modelValue: {
            type: [Date, null] as PropType<Date | null>,
        },
        editable: {
            type: Boolean,
            default: false,
        },
        placeholder: String,
        horizontalTimePicker: Boolean,
        disabled: Boolean,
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
        rulesForFirstWeek: {
            type: Number,
            default: () => 4,
        },
        icon: String,
        iconRight: String,
        iconRightClickable: Boolean,
        ariaIconRightLabel: String,
        iconPack: String,
        inline: Boolean,
        openOnFocus: Boolean,
        position: String,
        mobileNative: {
            type: Boolean,
            default: true,
        },
        minDatetime: Date,
        maxDatetime: Date,
        nearbyMonthDays: {
            type: Boolean,
            default: () => currentConfig().defaultDatepickerNearbyMonthDays,
        },
        datetimeFormatter: {
            type: Function as PropType<DatetimeFormatter>,
        },
        datetimeParser: {
            type: Function as PropType<DatetimeParser>,
        },
        datetimeCreator: {
            type: Function as PropType<DatetimeCreator>,
            default: configuredDatetimeCreator,
        },
        /** Props for the inner Datepicker. Its `statusIcon` wins over the prop of the same name. */
        datepicker: Object,
        timepicker: Object,
        tzOffset: {
            type: Number,
            default: 0,
        },
        focusable: {
            type: Boolean,
            default: true,
        },
        appendToBody: Boolean,
        /** Whether the calendar and the time are left out until the picker opens for the first time. */
        renderOnOpen: {
            type: Boolean,
            default: () => currentConfig().defaultRenderOnOpen,
        },
    },
    emits: {
        /* eslint-disable @typescript-eslint/no-unused-vars */
        'active-change': (_active: boolean) => true,
        'change-month': (_month: number) => true,
        'change-year': (_year: number) => true,
        'icon-right-click': () => true,
        'update:modelValue': (_value: Date | null | undefined) => true,
        /* eslint-enable @typescript-eslint/no-unused-vars */
    },
    data() {
        return {
            newValue: this.adjustValue(this.modelValue),
            // the last typed value that included a time, even if that was midnight
            typedTime: undefined as number | undefined,
        }
    },
    computed: {
        computedValue: {
            get() {
                return this.newValue
            },
            set(value: Date | null) {
                if (value) {
                    let val = new Date(value.getTime())
                    if (this.newValue) {
                        // restore time part
                        if (
                            value.getTime() !== this.typedTime &&
                            (value.getDate() !== this.newValue.getDate() ||
                                value.getMonth() !== this.newValue.getMonth() ||
                                value.getFullYear() !== this.newValue.getFullYear()) &&
                            value.getHours() === 0 &&
                            value.getMinutes() === 0 &&
                            value.getSeconds() === 0
                        ) {
                            val.setHours(
                                this.newValue.getHours(),
                                this.newValue.getMinutes(),
                                this.newValue.getSeconds(),
                                0,
                            )
                        }
                    } else {
                        val = this.datetimeCreator(value)
                    }
                    // check min and max range
                    if (this.minDatetime && val < this.adjustValue(this.minDatetime)!) {
                        val = this.adjustValue(this.minDatetime)!
                    } else if (this.maxDatetime && val > this.adjustValue(this.maxDatetime)!) {
                        val = this.adjustValue(this.maxDatetime)!
                    }
                    this.newValue = new Date(val.getTime())
                } else {
                    this.newValue = this.adjustValue(value)
                }
                this.typedTime = undefined
                const adjustedValue = this.adjustValue(this.newValue, true) // reverse adjust
                this.$emit('update:modelValue', adjustedValue)
                // the message of the field can be from here, not from the component inside
                if (!this.isValid) this.$nextTick(() => this.checkHtml5Validity())
            },
        },
        localeOptions() {
            return dateTimeFormat(this.locale, {
                year: 'numeric',
                month: 'numeric',
                day: 'numeric',
                hour: 'numeric',
                minute: 'numeric',
                second: this.enableSeconds() ? 'numeric' : undefined,
            }).resolvedOptions() as Intl.DateTimeFormatOptions
        },
        dtf() {
            return dateTimeFormat(this.locale, {
                year: this.localeOptions.year || 'numeric',
                month: this.localeOptions.month || 'numeric',
                day: this.localeOptions.day || 'numeric',
                hour: this.localeOptions.hour || 'numeric',
                minute: this.localeOptions.minute || 'numeric',
                second: this.enableSeconds() ? this.localeOptions.second || 'numeric' : undefined,
                hourCycle: !this.isHourFormat24() ? 'h12' : 'h23',
            })
        },
        isMobileNative() {
            return this.mobileNative && this.tzOffset === 0
        },
        isMobile() {
            const isNative = this.isMobileNative && isMobile.any()
            // a server doesn't know the device, and renders the dropdown (#4651)
            return isNative && !this.inline && isLikeServer(this) ? false : isNative
        },
        minDate() {
            if (!this.minDatetime) {
                return this.datepicker ? this.adjustValue(this.datepicker.minDate) : null
            }
            const adjMinDatetime = this.adjustValue(this.minDatetime)!
            return new Date(
                adjMinDatetime.getFullYear(),
                adjMinDatetime.getMonth(),
                adjMinDatetime.getDate(),
                0,
                0,
                0,
                0,
            )
        },
        maxDate() {
            if (!this.maxDatetime) {
                return this.datepicker ? this.adjustValue(this.datepicker.maxDate) : null
            }
            const adjMaxDatetime = this.adjustValue(this.maxDatetime)!
            return new Date(
                adjMaxDatetime.getFullYear(),
                adjMaxDatetime.getMonth(),
                adjMaxDatetime.getDate(),
                0,
                0,
                0,
                0,
            )
        },
        minTime() {
            if (
                !this.minDatetime ||
                this.newValue === null ||
                typeof this.newValue === 'undefined'
            ) {
                return this.timepicker ? this.adjustValue(this.timepicker.minTime) : null
            }
            const adjMinDatetime = this.adjustValue(this.minDatetime)!
            if (
                adjMinDatetime.getFullYear() === this.newValue.getFullYear() &&
                adjMinDatetime.getMonth() === this.newValue.getMonth() &&
                adjMinDatetime.getDate() === this.newValue.getDate()
            ) {
                return adjMinDatetime
            }
            return undefined
        },
        maxTime() {
            if (
                !this.maxDatetime ||
                this.newValue === null ||
                typeof this.newValue === 'undefined'
            ) {
                return this.timepicker ? this.adjustValue(this.timepicker.maxTime) : null
            }
            const adjMaxDatetime = this.adjustValue(this.maxDatetime)!
            if (
                adjMaxDatetime.getFullYear() === this.newValue.getFullYear() &&
                adjMaxDatetime.getMonth() === this.newValue.getMonth() &&
                adjMaxDatetime.getDate() === this.newValue.getDate()
            ) {
                return adjMaxDatetime
            }
            return undefined
        },
        datepickerSize() {
            return this.datepicker && this.datepicker.size ? this.datepicker.size : this.size
        },
        timepickerSize() {
            return this.timepicker && this.timepicker.size ? this.timepicker.size : this.size
        },
        timepickerDisabled() {
            return this.timepicker && this.timepicker.disabled
                ? this.timepicker.disabled
                : this.disabled
        },

        disabledOrUndefined() {
            // On Vue 3, setting a boolean attribute `false` does not remove it,
            // `null` or `undefined` has to be given to remove it.
            return this.disabled || undefined
        },
    },
    watch: {
        modelValue() {
            this.newValue = this.adjustValue(this.modelValue)
        },
        tzOffset() {
            this.newValue = this.adjustValue(this.modelValue)
        },
    },
    methods: {
        buefyClass,
        getItemPartClass(side?: 'left' | 'right') {
            return this.buefyClass('datetimepicker.item', 'level-item has-text-centered', side)
        },
        // from FormElementMixin; `getElement` finds none here
        getLabelTarget() {
            const picker = (this.$refs.datepicker ?? this.$refs.input) as
                BDatepickerInstance | BInputInstance | undefined
            return picker?.getLabelTarget()
        },
        enableSeconds() {
            // an app can have its own timepicker inside, with other defaults
            const timepicker = this.$refs.timepicker as BTimepickerInstance | undefined
            return timepicker?.enableSeconds ?? getTimeOptions(this).enableSeconds
        },
        isHourFormat24() {
            const timepicker = this.$refs.timepicker as BTimepickerInstance | undefined
            return timepicker?.isHourFormat24 ?? getTimeOptions(this).isHourFormat24
        },
        adjustValue(value: Date | null | undefined, reverse: boolean = false) {
            if (!value) return value
            if (reverse) {
                return new Date(value.getTime() - this.tzOffset * 60000)
            } else {
                return new Date(value.getTime() + this.tzOffset * 60000)
            }
        },
        parseTypedText(text: string) {
            const value = this.defaultDatetimeParser(text)
            // a date alone has at most three numbers
            const hasTime = (text.match(/\p{Nd}+/gu) ?? []).length > 3
            this.typedTime = hasTime ? value?.getTime() : undefined
            return value
        },
        defaultDatetimeParser(date: string) {
            const config = getConfig(this.$.appContext)
            if (typeof this.datetimeParser === 'function') {
                return this.datetimeParser(date)
            } else if (typeof config.defaultDatetimeParser === 'function') {
                return config.defaultDatetimeParser(date)
            } else {
                if (this.dtf.formatToParts && typeof this.dtf.formatToParts === 'function') {
                    const plainText = readableText(this.dtf, date)
                    const parts = getPlainParts(this.dtf, new Date())
                    const hasDayPeriod = parts.some((part) => part.type === 'dayPeriod')
                    // "am 7.6.2020" is German for "on 7.6.2020"
                    const start = plainText.match(/^\P{Nd}*/u)![0]
                    const typed = hasDayPeriod
                        ? { dayPeriod: null, rest: plainText }
                        : takeDayPeriod(plainText.slice(start.length), this.locale)
                    const text = typed.dayPeriod ? start + typed.rest : plainText
                    // the seconds and the time can be left out
                    const patterns = [toPattern(parts)]
                    if (!typed.dayPeriod) patterns.push(toDatePattern(parts))
                    // Date.parse knows these time zones
                    if (
                        this.enableSeconds() &&
                        !/(?:\d\s*Z|GMT|UTC|[ECMP][SD]T)\b/i.test(plainText)
                    ) {
                        const format = dateTimeFormat(this.locale, {
                            ...this.dtf.resolvedOptions(),
                            second: undefined,
                        } as Intl.DateTimeFormatOptions)
                        patterns.push(`^\\s*${toPattern(getPlainParts(format, new Date()))}\\s*$`)
                    }
                    const pattern = patterns.find((pattern) => text.match(pattern))
                    const datetimeGroups = pattern
                        ? toUsualDate(this.dtf, matchWithGroups(pattern, text))
                        : {}
                    if (!datetimeGroups) return null

                    // We do a simple validation for the group.
                    // If it is not valid, it may fall back to Date.parse below
                    if (
                        datetimeGroups.year &&
                        datetimeGroups.year.length === 4 &&
                        datetimeGroups.month &&
                        +datetimeGroups.month >= 1 &&
                        +datetimeGroups.month <= 12 &&
                        datetimeGroups.day &&
                        +datetimeGroups.day >= 1 &&
                        +datetimeGroups.day <= 31 &&
                        +(datetimeGroups.hour ?? 0) < 24 &&
                        +(datetimeGroups.minute ?? 0) <= 59
                    ) {
                        const { amString, pmString } =
                            (this.$refs.timepicker as BTimepickerInstance | undefined) ??
                            getDayPeriods(this)
                        const dayPeriod = hasDayPeriod
                            ? findDayPeriod(plainText, amString ?? AM, pmString ?? PM)
                            : typed.dayPeriod
                        const d = new Date(
                            +datetimeGroups.year,
                            +datetimeGroups.month - 1,
                            +datetimeGroups.day,
                            toHour24(+(datetimeGroups.hour ?? 0), dayPeriod),
                            +(datetimeGroups.minute ?? 0),
                            +(datetimeGroups.second || 0),
                        )
                        // new Date() turns June 31 into July 1
                        return d.getDate() === +datetimeGroups.day ? d : null
                    }

                    if (canSwapDayAndMonth(plainText, parts)) {
                        return null
                    }
                }

                return withUsualYear(this.dtf, date, new Date(Date.parse(date)))
            }
        },
        defaultDatetimeFormatter(date: Date | Date[]) {
            const config = getConfig(this.$.appContext)
            // FIXME: BDatepicker.dateFormatter should deal with an array
            // but this function is not ready yet
            date = date as Date
            if (typeof this.datetimeFormatter === 'function') {
                return this.datetimeFormatter(date)
            } else if (typeof config.defaultDatetimeFormatter === 'function') {
                return config.defaultDatetimeFormatter(date)
            } else {
                return this.dtf.format(date)
            }
        },
        /*
         * Parse date from string
         */
        onChangeNativePicker(event: { target: { value: string } }) {
            const date = event.target.value
            const s = date ? date.split(/\D/) : []
            if (s.length >= 5) {
                const year = parseInt(s[0], 10)
                const month = parseInt(s[1], 10) - 1
                const day = parseInt(s[2], 10)
                const hours = parseInt(s[3], 10)
                const minutes = parseInt(s[4], 10)
                // Seconds are omitted intentionally; they are unsupported by input
                // type=datetime-local and cause the control to fail native validation
                const value = new Date(year, month, day, hours, minutes)
                // this field always has a time
                this.typedTime = value.getTime()
                this.computedValue = value
            } else {
                this.computedValue = null
            }
        },
        /*
         * Emit 'active-change' on datepicker active state change
         */
        onActiveChange(value: boolean) {
            this.$emit('active-change', value)
        },
        formatNative(value: Date | null | undefined) {
            const date = new Date(value!)
            if (value && !isNaN(date.valueOf())) {
                const year = date.getFullYear()
                const month = date.getMonth() + 1
                const day = date.getDate()
                const hours = date.getHours()
                const minutes = date.getMinutes()
                const seconds = date.getSeconds()
                return (
                    year +
                    '-' +
                    ((month < 10 ? '0' : '') + month) +
                    '-' +
                    ((day < 10 ? '0' : '') + day) +
                    'T' +
                    ((hours < 10 ? '0' : '') + hours) +
                    ':' +
                    ((minutes < 10 ? '0' : '') + minutes) +
                    ':' +
                    ((seconds < 10 ? '0' : '') + seconds)
                )
            }
            return ''
        },
        /**
         * The input is the one of the datepicker, or the native one on a phone. There is none with
         * `inline`, like in the other pickers. Apps can extend this component with an own template
         * and `_elementRef`, or replace the components inside, for example in tests.
         */
        getElement(): HTMLInputElement {
            const own = FormElementMixin.methods!.getElement.call(this)
            const picker = (this.$refs.datepicker ?? this.$refs.input) as
                { getElement?: () => HTMLInputElement } | undefined
            return (own ?? picker?.getElement?.()) as HTMLInputElement
        },
        /**
         * The datepicker inside validates its input, also with the options from `datepicker`. A
         * second check with only the props from here could show a message that these turn off.
         */
        checkHtml5Validity(): boolean {
            const datepicker = this.$refs.datepicker as Partial<BDatepickerInstance> | undefined
            if (!datepicker?.checkHtml5Validity) {
                return FormElementMixin.methods!.checkHtml5Validity.call(this)
            }
            const result = datepicker.checkHtml5Validity()
            this.isValid = datepicker.isValid!
            return result
        },
        toggle() {
            ;(this.$refs.datepicker as BDatepickerInstance).toggle()
        },
    },
    beforeMount() {
        startTakeover(this)
    },
    mounted() {
        endTakeover(this)
        if (!this.isMobile || this.inline) {
            // $refs attached, it's time to refresh datepicker (input)
            if (this.newValue) {
                ;(this.$refs.datepicker as BDatepickerInstance).$forceUpdate()
            }
        }
    },
})
</script>
