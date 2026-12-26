<template>
    <div
        class="b-clockpicker control"
        :class="[size, type, { 'is-expanded': expanded }]"
        v-bind="rootAttrs">
        <b-dropdown
            v-if="!isMobile || inline"
            ref="dropdown"
            :position="position"
            :disabled="disabledOrUndefined"
            :inline="inline"
            :mobile-modal="mobileModal"
            :append-to-body="appendToBody"
            append-to-body-copy-parent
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
                        @keyup.enter="toggle(true)"
                        @change="onChange($event.target.value)"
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
                                @click="isSelectingHour = true"
                                >{{ hoursDisplay }}</span
                            >
                            <span>{{ hourLiteral }}</span>
                            <span
                                class="b-clockpicker-btn"
                                :class="{ active: !isSelectingHour }"
                                @click="isSelectingHour = false"
                                >{{ minutesDisplay }}</span
                            >
                        </div>
                        <div v-if="!isHourFormat24" class="b-clockpicker-period">
                            <div
                                class="b-clockpicker-btn"
                                :class="{
                                    active:
                                        meridienSelected === amString || meridienSelected === AM,
                                }"
                                @click="onMeridienClick(amString)">
                                {{ amString }}
                            </div>
                            <div
                                class="b-clockpicker-btn"
                                :class="{
                                    active:
                                        meridienSelected === pmString || meridienSelected === PM,
                                }"
                                @click="onMeridienClick(pmString)">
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
                                @click="isSelectingHour = true">
                                {{ hoursLabel }}
                            </div>
                            <span
                                class="b-clockpicker-btn"
                                :class="{ active: !isSelectingHour }"
                                @click="isSelectingHour = false"
                                >{{ minutesLabel }}</span
                            >
                        </div>
                        <div v-if="!isHourFormat24 && !inline" class="b-clockpicker-period">
                            <div
                                class="b-clockpicker-btn"
                                :class="{
                                    active:
                                        meridienSelected === amString || meridienSelected === AM,
                                }"
                                @click="onMeridienClick(amString)">
                                {{ amString }}
                            </div>
                            <div
                                class="b-clockpicker-btn"
                                :class="{
                                    active:
                                        meridienSelected === pmString || meridienSelected === PM,
                                }"
                                @click="onMeridienClick(pmString)">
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
                            :value="
                                isSelectingHour
                                    ? (hoursSelected ?? undefined)
                                    : (minutesSelected ?? undefined)
                            "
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
            @keyup.enter="toggle(true)"
            @change="onChangeNativePicker"
            @focus="handleOnFocus"
            @blur="onBlur() && checkHtml5Validity()" />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import TimepickerMixin from '../../utils/TimepickerMixin'
import { currentConfig } from '../../utils/appConfig'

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
            default: () => currentConfig().defaultClockpickerHoursLabel || 'Hours',
        },
        minutesLabel: {
            type: String,
            default: () => currentConfig().defaultClockpickerMinutesLabel || 'Min',
        },
    },
    data() {
        return {
            isSelectingHour: true,
            isDragging: false,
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
                this.toggle(false)
            }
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
        onMeridienClick(value: string) {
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
