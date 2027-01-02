<template>
    <div :class="rootPartClass" v-bind="rootAttrs">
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
                        :readonly="!editable || undefined"
                        :rounded="rounded"
                        v-bind="inputAttrs"
                        :compat-fallthrough="false"
                        :validation-message="validationMessage"
                        :use-html5-validation="useHtml5Validation"
                        @click="onInputClick"
                        @keydown.enter="startEnter"
                        @keyup.enter="endEnter($event) && toggle(true)"
                        @change="onChange($event.target.value)"
                        @focus="handleOnFocus" />
                </slot>
            </template>

            <b-dropdown-item
                v-bind="panelPartAttrs"
                :disabled="disabledOrUndefined"
                :focusable="focusable"
                custom>
                <b-field v-bind="fieldsPartAttrs" grouped position="is-centered">
                    <b-select
                        v-bind="getSelectPartAttrs('hour')"
                        v-model="hoursSelected"
                        :aria-label="buefyTexts.hours"
                        @change="onHoursChange($event.target.value)"
                        :disabled="disabledOrUndefined"
                        placeholder="00">
                        <option
                            v-for="hour in hours"
                            :value="hour.value"
                            :key="hour.value"
                            :disabled="isHourDisabled(hour.value) || undefined">
                            {{ hour.label }}
                        </option>
                    </b-select>
                    <span :class="separatorPartClass">{{ hourLiteral }}</span>
                    <b-select
                        v-bind="getSelectPartAttrs('minute')"
                        v-model="minutesSelected"
                        :aria-label="buefyTexts.minutes"
                        @change="onMinutesChange($event.target.value)"
                        :disabled="disabledOrUndefined"
                        placeholder="00">
                        <option
                            v-for="minute in minutes"
                            :value="minute.value"
                            :key="minute.value"
                            :disabled="isMinuteDisabled(minute.value) || undefined">
                            {{ minute.label }}
                        </option>
                    </b-select>
                    <template v-if="enableSeconds">
                        <span :class="separatorPartClass">{{ minuteLiteral }}</span>
                        <b-select
                            v-bind="getSelectPartAttrs('second')"
                            v-model="secondsSelected"
                            :aria-label="buefyTexts.seconds"
                            @change="onSecondsChange($event.target.value)"
                            :disabled="disabledOrUndefined"
                            placeholder="00">
                            <option
                                v-for="second in seconds"
                                :value="second.value"
                                :key="second.value"
                                :disabled="isSecondDisabled(second.value) || undefined">
                                {{ second.label }}
                            </option>
                        </b-select>
                        <span :class="separatorPartClass">{{ secondLiteral }}</span>
                    </template>
                    <b-select
                        v-bind="getSelectPartAttrs('period')"
                        v-model="meridienSelected"
                        :aria-label="buefyTexts.period"
                        @change="onMeridienChange($event.target.value)"
                        v-if="!isHourFormat24"
                        :disabled="disabledOrUndefined">
                        <option v-for="meridien in meridiens" :value="meridien" :key="meridien">
                            {{ meridien }}
                        </option>
                    </b-select>
                </b-field>

                <footer
                    v-if="$slots.default !== undefined"
                    :class="buefyClass('timepicker.footer', 'timepicker-footer')">
                    <slot />
                </footer>
            </b-dropdown-item>
        </b-dropdown>

        <b-input
            v-else
            ref="input"
            type="time"
            :step="nativeStep"
            autocomplete="off"
            :model-value="formatHHMMSS(computedValue)"
            :placeholder="placeholder"
            :size="size"
            :icon="icon"
            :icon-pack="iconPack"
            :rounded="rounded"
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
            @change="onChange($event.target.value)"
            @focus="handleOnFocus"
            @blur="onBlur() && checkHtml5Validity()" />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import { getConfig } from '../../utils/appConfig'
import { buefyClass, getAdapters, getRootPartAttrs } from '../../utils/cssAdapter'
import type { CssClasses } from '../../utils/cssAdapter'
import { textsOf, timepickerTexts } from '../../utils/texts'
import type { BuefyTexts } from '../../utils/texts'
import { endEnter, startEnter } from '../../utils/enterKey'
import TimepickerMixin from '../../utils/TimepickerMixin'
import BDropdown from '../dropdown/Dropdown.vue'
import BDropdownItem from '../dropdown/DropdownItem.vue'
import BInput from '../input/Input.vue'
import BField from '../field/Field.vue'
import BSelect from '../select/Select.vue'

export default defineComponent({
    name: 'BTimepicker',
    // In vue/compat mode, INSTANCE_LISTENERS defaults to true and strips
    // event listeners out of $attrs, breaking the v-bind="inputAttrs" forwarding below.
    compatConfig: { INSTANCE_LISTENERS: false },
    components: {
        BInput,
        BField,
        BSelect,
        BDropdown,
        BDropdownItem,
    },
    mixins: [TimepickerMixin],
    props: {
        /** @deprecated Has no effect on this component. */
        maxlength: [Number, String],
        /** @deprecated Has no effect on this component. Only BDatetimepicker reads it. */
        tzOffset: {
            type: Number,
            default: 0,
        },
    },
    data() {
        return {
            _isTimepicker: true,
        }
    },
    computed: {
        rootPartClass(): CssClasses {
            const classes = ['timepicker control', this.size, { 'is-expanded': this.expanded }]
            return this.buefyClass('timepicker', classes)
        },
        panelPartAttrs(): object {
            return getRootPartAttrs(this, 'timepicker.panel', undefined)
        },
        fieldsPartAttrs(): object {
            return getRootPartAttrs(
                this,
                'timepicker.fields',
                this.nameForStyles('b-timepicker-fields'),
            )
        },
        separatorPartClass(): CssClasses {
            return this.buefyClass('timepicker.separator', 'control is-colon')
        },
        buefyTexts(): BuefyTexts['timepicker'] {
            return textsOf(getConfig(this.$.appContext), 'timepicker', timepickerTexts)
        },
        nativeStep() {
            if (this.enableSeconds) {
                return '1'
            } else {
                return undefined
            }
        },
    },
    methods: {
        buefyClass,
        /**
         * A class that is only there with an adapter. The styles find these elements by their place
         * and by classes of Bulma otherwise. Without an adapter, apps have the HTML in snapshots.
         */
        nameForStyles(name: string | undefined) {
            return getAdapters(this).length > 0 ? name : undefined
        },
        getSelectPartAttrs(unit: 'hour' | 'minute' | 'second' | 'period'): object {
            const name = unit === 'period' ? 'b-timepicker-period' : undefined
            return getRootPartAttrs(this, 'timepicker.select', this.nameForStyles(name), unit)
        },
        startEnter,
        endEnter,

        // The focus already opened it, so the dropdown must not close it again
        onInputClick(event: MouseEvent) {
            const dropdown = this.$refs.dropdown as InstanceType<typeof BDropdown>
            if (this.openOnFocus && dropdown.isActive) event.stopPropagation()
        },
    },
})
</script>
