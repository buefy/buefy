<template>
    <div
        class="b-clockpicker control"
        :class="[size, type, { 'is-expanded': expanded }]"
        v-bind="rootAttrs"
        @click="onTriggerPress"
        @keydown.enter.space="onTriggerPress">
        <b-dropdown
            v-if="!isMobile || inline"
            ref="dropdown"
            :position="position"
            :disabled="disabledOrUndefined"
            :inline="inline"
            :mobile-modal="mobileModal"
            :append-to-body="appendToBody"
            :render-on-open="renderOnOpen"
            append-to-body-copy-parent
            :keyboard-navigation="false"
            :trigger-tabindex="$slots.trigger ? 0 : -1"
            @active-change="onActiveChange">
            <template #trigger v-if="!inline">
                <slot name="trigger">
                    <b-input
                        ref="input"
                        autocomplete="off"
                        :model-value="formatValue(computedValue)"
                        :placeholder="placeholder"
                        :size="size"
                        :icon="icon"
                        :icon-pack="iconPack"
                        :loading="loading"
                        :status-icon="statusIcon"
                        :disabled="disabledOrUndefined"
                        :readonly="!editable"
                        :rounded="rounded"
                        v-bind="inputAttrs"
                        :compat-fallthrough="false"
                        :use-html5-validation="useHtml5Validation"
                        :validation-message="validationMessage"
                        @click="onInputClick"
                        @keydown.enter="onEnterDown"
                        @keyup.enter="endEnter($event) && openWithKeyboard()"
                        @change="onTextChange($event.target.value)"
                        @focus="handleOnFocus"
                        @blur="checkHtml5Validity()" />
                </slot>
            </template>
            <div class="card" :disabled="disabledOrUndefined" custom>
                <header v-if="inline" class="card-header">
                    <div class="b-clockpicker-header card-header-title">
                        <div class="b-clockpicker-time">
                            <span
                                class="b-clockpicker-btn"
                                :class="{ active: isSelectingHour }"
                                v-bind="buttonAttrs"
                                :aria-pressed="isSelectingHour"
                                :aria-label="getSwitchLabel(hoursLabel, hoursDisplay)"
                                @click="selectFace(true)"
                                @keydown.enter.space.prevent="selectFace(true)"
                                >{{ hoursDisplay }}</span
                            >
                            <span>{{ hourLiteral }}</span>
                            <span
                                class="b-clockpicker-btn"
                                :class="{ active: !isSelectingHour }"
                                v-bind="buttonAttrs"
                                :aria-pressed="!isSelectingHour"
                                :aria-label="getSwitchLabel(minutesLabel, minutesDisplay)"
                                @click="selectFace(false)"
                                @keydown.enter.space.prevent="selectFace(false)"
                                >{{ minutesDisplay }}</span
                            >
                        </div>
                        <div v-if="!isHourFormat24" class="b-clockpicker-period">
                            <div
                                class="b-clockpicker-btn"
                                :class="{
                                    active: isAmSelected,
                                }"
                                v-bind="buttonAttrs"
                                :aria-pressed="isAmSelected"
                                @click="onMeridienClick(amString)"
                                @keydown.enter.space.prevent="onMeridienClick(amString)">
                                {{ amString }}
                            </div>
                            <div
                                class="b-clockpicker-btn"
                                :class="{
                                    active: isPmSelected,
                                }"
                                v-bind="buttonAttrs"
                                :aria-pressed="isPmSelected"
                                @click="onMeridienClick(pmString)"
                                @keydown.enter.space.prevent="onMeridienClick(pmString)">
                                {{ pmString }}
                            </div>
                        </div>
                    </div>
                </header>
                <div class="card-content">
                    <div
                        class="b-clockpicker-body"
                        :style="{ width: faceSize + 'px', height: faceSize + 'px' }">
                        <div v-if="!inline" class="b-clockpicker-time">
                            <div
                                class="b-clockpicker-btn"
                                :class="{ active: isSelectingHour }"
                                v-bind="buttonAttrs"
                                :aria-pressed="isSelectingHour"
                                @click="isSelectingHour = true"
                                @keydown.enter.space.prevent="isSelectingHour = true">
                                {{ hoursLabel }}
                            </div>
                            <span
                                class="b-clockpicker-btn"
                                :class="{ active: !isSelectingHour }"
                                v-bind="buttonAttrs"
                                :aria-pressed="!isSelectingHour"
                                @click="isSelectingHour = false"
                                @keydown.enter.space.prevent="isSelectingHour = false"
                                >{{ minutesLabel }}</span
                            >
                        </div>
                        <div v-if="!isHourFormat24 && !inline" class="b-clockpicker-period">
                            <div
                                class="b-clockpicker-btn"
                                :class="{
                                    active: isAmSelected,
                                }"
                                v-bind="buttonAttrs"
                                :aria-pressed="isAmSelected"
                                @click="onMeridienClick(amString)"
                                @keydown.enter.space.prevent="onMeridienClick(amString)">
                                {{ amString }}
                            </div>
                            <div
                                class="b-clockpicker-btn"
                                :class="{
                                    active: isPmSelected,
                                }"
                                v-bind="buttonAttrs"
                                :aria-pressed="isPmSelected"
                                @click="onMeridienClick(pmString)"
                                @keydown.enter.space.prevent="onMeridienClick(pmString)">
                                {{ pmString }}
                            </div>
                        </div>
                        <b-clockpicker-face
                            ref="clockpickerFace"
                            :picker-size="faceSize"
                            :min="minFaceValue"
                            :max="maxFaceValue"
                            :face-numbers="isSelectingHour ? hours : minutes"
                            :disabled-values="faceDisabledValues"
                            :double="isSelectingHour && isHourFormat24"
                            :only-numbers="isSelectingHour"
                            :value="
                                isSelectingHour
                                    ? (hoursSelected ?? undefined)
                                    : (minutesSelected ?? undefined)
                            "
                            :disabled="disabled"
                            :label="isSelectingHour ? hoursLabel : minutesLabel"
                            :value-text="getFaceValueText"
                            @input="onClockInput"
                            @change="onClockChange" />
                    </div>
                </div>
                <footer
                    v-if="$slots.default !== undefined && $slots.default([]).length"
                    class="b-clockpicker-footer card-footer">
                    <slot />
                </footer>
            </div>
        </b-dropdown>
        <b-input
            v-else
            ref="input"
            type="time"
            autocomplete="off"
            :model-value="formatHHMMSS(computedValue)"
            :placeholder="placeholder"
            :size="size"
            :icon="icon"
            :icon-pack="iconPack"
            :loading="loading"
            :status-icon="statusIcon"
            :max="formatHHMMSS(maxTime)"
            :min="formatHHMMSS(minTime)"
            :disabled="disabledOrUndefined"
            :readonly="false"
            v-bind="inputAttrs"
            :compat-fallthrough="false"
            :use-html5-validation="useHtml5Validation"
            :validation-message="validationMessage"
            @click.stop="toggle(true)"
            @keydown.enter="startEnter"
            @keyup.enter="endEnter($event) && toggle(true)"
            @change="onChangeNativePicker"
            @focus="handleOnFocus"
            @blur="onBlur() && checkHtml5Validity()" />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { ComponentPublicInstance } from 'vue'

import TimepickerMixin from '../../utils/TimepickerMixin'
import { currentConfig } from '../../utils/appConfig'
import { endEnter, startEnter } from '../../utils/enterKey'
import { returnFocus } from '../../utils/returnFocus'
import { clockpickerTexts, textsOf } from '../../utils/texts'

import BDropdown from '../dropdown/Dropdown.vue'
import BInput from '../input/Input.vue'

import BClockpickerFace from './ClockpickerFace.vue'

type BDropdownInstance = InstanceType<typeof BDropdown>

const outerPadding = 12

export default defineComponent({
    name: 'BClockpicker',
    // In vue/compat mode, INSTANCE_LISTENERS defaults to true and strips
    // event listeners out of $attrs, breaking the v-bind="inputAttrs" forwarding below.
    compatConfig: { INSTANCE_LISTENERS: false },
    components: {
        BClockpickerFace,
        BInput,
        BDropdown,
    },
    mixins: [TimepickerMixin],
    props: {
        /** @deprecated Has no effect on this component. */
        maxlength: [Number, String],
        /** @deprecated Has no effect on this component. Use the `tz-offset` of BDatetimepicker. */
        tzOffset: {
            type: Number,
            default: 0,
        },
        /** @deprecated Has no effect on this component. */
        focusable: {
            type: Boolean,
            default: true,
        },
        /** @deprecated Has no effect on this component: the clock can't choose seconds. */
        incrementSeconds: {
            type: Number,
            default: 1,
        },
        pickerSize: {
            type: Number,
            default: 290,
        },
        incrementMinutes: {
            type: Number,
            default: 5,
        },
        type: {
            type: String,
            default: 'is-primary',
        },
        hoursLabel: {
            type: String,
            default: () => {
                const config = currentConfig()
                return (
                    config.defaultClockpickerHoursLabel ||
                    textsOf(config, 'clockpicker', clockpickerTexts).hours
                )
            },
        },
        minutesLabel: {
            type: String,
            default: () => {
                const config = currentConfig()
                return (
                    config.defaultClockpickerMinutesLabel ||
                    textsOf(config, 'clockpicker', clockpickerTexts).minutes
                )
            },
        },
    },
    data() {
        return {
            isSelectingHour: true,
            isDragging: false,
            isTextApplied: false,
            _isClockpicker: true,
        }
    },
    computed: {
        hoursDisplay() {
            if (this.hoursSelected == null) return '--'
            if (this.isHourFormat24) return this.pad(this.hoursSelected)

            let display = this.hoursSelected
            if (this.meridienSelected === this.pmString) {
                display -= 12
            }
            if (display === 0) display = 12
            return display
        },
        minutesDisplay() {
            return this.minutesSelected == null ? '--' : this.pad(this.minutesSelected)
        },
        minFaceValue() {
            return this.isSelectingHour &&
                !this.isHourFormat24 &&
                this.meridienSelected === this.pmString
                ? 12
                : 0
        },
        maxFaceValue() {
            return this.isSelectingHour
                ? !this.isHourFormat24 && this.meridienSelected === this.amString
                    ? 11
                    : 23
                : 59
        },
        faceSize() {
            return this.pickerSize - outerPadding * 2
        },
        faceDisabledValues() {
            return this.isSelectingHour ? this.isHourDisabled : this.isMinuteDisabled
        },
        isAmSelected() {
            return this.meridienSelected === this.amString || this.meridienSelected === this.AM
        },
        isPmSelected() {
            return this.meridienSelected === this.pmString || this.meridienSelected === this.PM
        },
        /** Of the hour and minute switches, and of AM and PM. */
        buttonAttrs() {
            return {
                role: 'button',
                tabindex: this.disabled ? undefined : 0,
                'aria-disabled': this.disabled || undefined,
            }
        },
    },
    watch: {
        isSelectingHour() {
            // the hour and the minute are separate sliders, and the one with the focus goes away
            if (this.hasFaceFocus()) this.$nextTick(this.focusFace)
        },
    },
    methods: {
        onClockInput(value: number) {
            if (this.isSelectingHour) {
                this.hoursSelected = value
                this.onHoursChange(value)
            } else {
                this.minutesSelected = value
                this.onMinutesChange(value)
            }
        },
        onClockChange() {
            if (this.isSelectingHour) {
                this.isSelectingHour = !this.isSelectingHour
            } else {
                // Minutes selected, let's close the clockpicker
                if (this.hasFaceFocus()) returnFocus(this.$refs.dropdown as BDropdownInstance)
                this.toggle(false)
            }
        },
        /** The visible text is a part of the name, so that voice control finds the switch. */
        getSwitchLabel(label: string, display: string | number) {
            return display === '--' ? label : `${label} ${display}`
        },
        getFaceValueText(value: number) {
            if (!this.isSelectingHour || this.isHourFormat24) return this.pad(value)
            return `${value % 12 || 12} ${value >= 12 ? this.pmString : this.amString}`
        },
        hasFaceFocus(): boolean {
            const face = (this.$refs.clockpickerFace as ComponentPublicInstance | undefined)?.$el
            if (!face) return false
            // in a custom element, the document only knows that the focus is somewhere in there
            return face.contains((face.getRootNode() as Document | ShadowRoot).activeElement)
        },
        focusFace() {
            const face = (this.$refs.clockpickerFace as ComponentPublicInstance | undefined)?.$el
            face?.querySelector('[role="slider"]')?.focus()
        },
        onTextChange(value: string) {
            this.isTextApplied = true
            this.onChange(value)
        },
        startEnter,
        endEnter,

        onEnterDown(event: KeyboardEvent) {
            startEnter(event)
            this.isTextApplied = event.repeat && this.isTextApplied
        },

        /**
         * Only Enter moves the focus into the clock. A click and `open-on-focus` leave it in the
         * input, where the user may want to type. So does an Enter that applies what was typed, or
         * rejects it: the `change` event comes between its `keydown` and `keyup`.
         */
        openWithKeyboard() {
            this.toggle(true)
            if (!this.isTextApplied) this.$nextTick(this.focusFace)
        },
        /**
         * Moves the focus into the clock when the keyboard opens it with a trigger of the app. Tab
         * doesn't lead there from the trigger if the menu is in the body.
         */
        onTriggerPress(event: MouseEvent | KeyboardEvent) {
            const dropdown = this.$refs.dropdown as BDropdownInstance | undefined
            if (!this.$slots.trigger || !dropdown || dropdown.isActive) return
            // a button turns the key into a click without detail, the trigger itself does not
            const isKeyboard =
                event.type === 'click'
                    ? event.detail === 0
                    : event.target === dropdown.$refs.trigger
            if (!isKeyboard) return
            // the dropdown opens after a timeout too, which it started before this one
            setTimeout(() => {
                if (dropdown.isActive) this.focusFace()
            })
        },
        /*
         * Toggle clockpicker
         */
        toggle(active: boolean) {
            if (this.$refs.dropdown) {
                const dropdown = this.$refs.dropdown as BDropdownInstance
                dropdown.isActive = active ?? !dropdown.isActive
                if (dropdown.isActive) {
                    // When opening the clockpicker, we always select the hour first
                    this.isSelectingHour = true
                }
            }
        },
        /** A fieldset around the clock can also disable it, which no prop tells. */
        isInactive(): boolean {
            return this.disabled || this.$el.closest('fieldset:disabled') !== null
        },
        /** For the switches of an inline clock, which stay visible when it is disabled. */
        selectFace(isHour: boolean) {
            if (!this.isInactive()) this.isSelectingHour = isHour
        },
        onMeridienClick(value: string) {
            if (this.isInactive()) return
            if (this.meridienSelected !== value) {
                this.meridienSelected = value
                this.onMeridienChange(value)
            }
        },
        /*
         * Avoid dropdown toggle when is already visible
         */
        onInputClick(event: MouseEvent) {
            if ((this.$refs.dropdown as BDropdownInstance).isActive) {
                event.stopPropagation()
            }
        },
    },
})
</script>
