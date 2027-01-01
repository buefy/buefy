<template>
    <div :class="rootPartClass" v-bind="rootAttrs">
        <p
            v-for="control in controlsLeft"
            :key="control"
            :class="getControlPartClass(control)"
            @mouseup="onStopLongPress"
            @mouseleave="onStopLongPress"
            @touchend="onStopLongPress"
            @touchcancel="onStopLongPress">
            <button
                type="button"
                :class="getButtonPartClass(control)"
                :disabled="(isDisabled(control) && !keepsFocus(control)) || undefined"
                :aria-disabled="keepsFocus(control) || undefined"
                :aria-label="
                    control === 'plus'
                        ? (ariaPlusLabel ?? buefyTexts.plus)
                        : (ariaMinusLabel ?? buefyTexts.minus)
                "
                @mousedown="!isDisabled(control) && onStartLongPress($event, control === 'plus')"
                @touchstart.prevent="
                    !isDisabled(control) && onStartLongPress($event, control === 'plus')
                "
                @click="!isDisabled(control) && onControlClick($event, control === 'plus')"
                @blur="onControlBlur">
                <b-icon both :icon="control" :pack="iconPack" :size="iconSize" />
            </button>
        </p>
        <b-input
            type="number"
            ref="input"
            v-model="computedValue"
            v-bind="fallthroughAttrs"
            :compat-fallthrough="false"
            :step="minStepNumber"
            :max="max"
            :min="min"
            :size="size"
            :disabled="disabledOrUndefined"
            :readonly="!editable"
            :loading="loading"
            :status-icon="statusIcon"
            :rounded="rounded"
            :icon="icon"
            :icon-pack="iconPack"
            :autocomplete="autocomplete"
            :expanded="expanded"
            :placeholder="placeholder"
            :use-html5-validation="useHtml5Validation"
            :validation-message="validationMessage"
            @focus="$emit('focus', $event!)"
            @blur="$emit('blur', $event!)" />

        <p
            v-for="control in controlsRight"
            :key="control"
            :class="getControlPartClass(control)"
            @mouseup="onStopLongPress"
            @mouseleave="onStopLongPress"
            @touchend="onStopLongPress"
            @touchcancel="onStopLongPress">
            <button
                type="button"
                :class="getButtonPartClass(control)"
                :disabled="(isDisabled(control) && !keepsFocus(control)) || undefined"
                :aria-disabled="keepsFocus(control) || undefined"
                :aria-label="
                    control === 'plus'
                        ? (ariaPlusLabel ?? buefyTexts.plus)
                        : (ariaMinusLabel ?? buefyTexts.minus)
                "
                @mousedown="!isDisabled(control) && onStartLongPress($event, control === 'plus')"
                @touchstart.prevent="
                    !isDisabled(control) && onStartLongPress($event, control === 'plus')
                "
                @click="!isDisabled(control) && onControlClick($event, control === 'plus')"
                @blur="onControlBlur">
                <b-icon both :icon="control" :pack="iconPack" :size="iconSize" />
            </button>
        </p>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { PropType } from 'vue'

import { getConfig } from '../../utils/appConfig'
import { textsOf, numberinputTexts } from '../../utils/texts'
import type { BuefyTexts } from '../../utils/texts'
import BField from '../field/Field.vue'
import BIcon from '../icon/Icon.vue'
import BInput from '../input/Input.vue'
import CompatFallthroughMixin from '../../utils/CompatFallthroughMixin'
import { buefyClass } from '../../utils/cssAdapter'
import type { PartState } from '../../utils/cssAdapter'
import { localeProp, useFormElementMixin } from '../../utils/FormElementMixin'

type BFieldInstance = InstanceType<typeof BField>
type BInputInstance = InstanceType<typeof BInput>

export const CONTROLS_ALIGNMENTS = ['left', 'right', 'center'] as const
export type ControlsAlignment = (typeof CONTROLS_ALIGNMENTS)[number]

export type ControlOperation = 'plus' | 'minus'

/*
 * Reads `min` or `max`. Like for the native input, `null` and text that isn't
 * a number mean that there is no limit.
 */
function parseLimit(limit: number | string | null | undefined): number | undefined {
    const value = typeof limit === 'string' ? parseFloat(limit) : limit
    return value == null || isNaN(value) ? undefined : value
}

export default defineComponent({
    name: 'BNumberinput',
    // In vue/compat mode, INSTANCE_LISTENERS defaults to true and strips
    // event listeners out of $attrs, breaking the v-bind="fallthroughAttrs" forwarding below.
    compatConfig: { INSTANCE_LISTENERS: false },
    components: {
        BIcon,
        BInput,
    },
    mixins: [CompatFallthroughMixin, useFormElementMixin<HTMLInputElement>()],
    inject: {
        field: {
            from: 'BField',
            default: false,
        },
    },
    props: {
        /** @deprecated Has no effect on this component. */
        maxlength: [Number, String],
        /** @deprecated Has no effect on this component. */
        locale: localeProp,
        modelValue: [Number, null] as PropType<number | null>,
        min: {
            type: [Number, String],
        },
        max: [Number, String],
        step: [Number, String],
        minStep: [Number, String],
        exponential: [Boolean, Number],
        disabled: Boolean,
        type: {
            type: String,
            default: 'is-primary',
        },
        editable: {
            type: Boolean,
            default: true,
        },
        controls: {
            type: Boolean,
            default: true,
        },
        controlsAlignment: {
            type: String as PropType<ControlsAlignment>,
            default: 'center',
            validator: (value: ControlsAlignment) => {
                return CONTROLS_ALIGNMENTS.indexOf(value) >= 0
            },
        },
        controlsRounded: {
            type: Boolean,
            default: false,
        },
        controlsPosition: String,
        placeholder: [Number, String],
        ariaMinusLabel: String,
        ariaPlusLabel: String,
        longPress: {
            type: Boolean,
            default: true,
        },
        // Native options to use in HTML5 validation
        autocomplete: String,
    },
    emits: {
        /* eslint-disable @typescript-eslint/no-unused-vars */
        blur: (_event: Event) => true,
        focus: (_event: Event) => true,
        'update:modelValue': (_value: number | null | undefined) => true,
        /* eslint-enable @typescript-eslint/no-unused-vars */
    },
    data() {
        return {
            newValue: this.modelValue as number | string | null,
            newStep: this.step || 1,
            newMinStep: this.minStep,
            timesPressed: 1,
            /** The button that the keyboard pressed last, while it has the focus. */
            focusedControl: null as ControlOperation | null,
            _elementRef: 'input',
            _$intervalRef: undefined as ReturnType<typeof setTimeout> | undefined,
        }
    },
    computed: {
        rootPartClass(): unknown {
            return this.buefyClass('numberinput', ['b-numberinput field', this.fieldClasses])
        },
        buefyTexts(): BuefyTexts['numberinput'] {
            return textsOf(getConfig(this.$.appContext), 'numberinput', numberinputTexts)
        },
        computedValue: {
            // getter has to include `string` in the return type so that the
            // setter can accept `string`
            get(): number | string | null | undefined {
                return this.newValue
            },
            set(value: number | string | null | undefined) {
                // Preserve the raw string while the user is typing a negative
                // number that currently evaluates to zero (e.g. "-0", "-0.5"
                // mid entry), so the minus sign isn't stripped and typing a
                // negative decimal remains possible. See #4106 and #3170.
                const isNegativeZero =
                    typeof value === 'string' && value.startsWith('-') && Number(value) === 0

                // Parses the number, so that "0" => 0, and "invalid" => null
                let newValue: number | string | null = isNegativeZero
                    ? value
                    : Number(value) === 0
                      ? 0
                      : Number(value) || null
                if (!isNegativeZero && (value === '' || value === undefined || value === null)) {
                    newValue = null
                }
                this.newValue = newValue
                if (!isNegativeZero) {
                    if (newValue === null) {
                        this.$emit('update:modelValue', newValue)
                    } else if (!isNaN(newValue as number)) {
                        this.$emit('update:modelValue', Number(newValue))
                    }
                }
                this.$nextTick(() => {
                    if (this.$refs.input) {
                        ;(this.$refs.input as BInputInstance).checkHtml5Validity()
                    }
                })
            },
        },
        controlsLeft(): ControlOperation[] {
            if (this.controls && this.controlsAlignment !== 'right') {
                return this.controlsAlignment === 'left' ? ['minus', 'plus'] : ['minus']
            }
            return []
        },
        controlsRight(): ControlOperation[] {
            if (this.controls && this.controlsAlignment !== 'left') {
                return this.controlsAlignment === 'right' ? ['minus', 'plus'] : ['plus']
            }
            return []
        },
        fieldClasses() {
            return [
                { 'has-addons': this.controlsPosition === 'compact' },
                { 'is-grouped': this.controlsPosition !== 'compact' },
                { 'is-expanded': this.expanded },
            ]
        },
        buttonClasses() {
            return [this.type, this.size, { 'is-rounded': this.controlsRounded }]
        },
        minNumber() {
            return parseLimit(this.min)
        },
        maxNumber() {
            return parseLimit(this.max)
        },
        stepNumber() {
            if (this.newStep === 'any') {
                return 1
            }
            return typeof this.newStep === 'string' ? parseFloat(this.newStep) : this.newStep
        },
        minStepNumber() {
            if (this.newStep === 'any' && typeof this.newMinStep === 'undefined') {
                return 'any'
            }
            const step = typeof this.newMinStep !== 'undefined' ? this.newMinStep : this.newStep
            return typeof step === 'string' ? parseFloat(step) : step
        },
        disabledMin() {
            return +this.computedValue! - this.stepNumber < this.minNumber!
        },
        disabledMax() {
            return +this.computedValue! + this.stepNumber > this.maxNumber!
        },
        stepDecimals() {
            const step = this.minStepNumber.toString()
            const index = step.indexOf('.')
            if (index >= 0) {
                return step.substring(index + 1).length
            }
            return 0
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
         *   1. Set internal value.
         */
        modelValue: {
            immediate: true,
            handler(value) {
                this.newValue = value
            },
        },
        step(value) {
            this.newStep = value || 1
        },
        minStep(value) {
            this.newMinStep = value
        },
    },
    methods: {
        buefyClass,
        /** For the `cssAdapter` option. */
        getPartState(): PartState<'numberinput'> {
            return {
                type: this.type,
                size: this.size,
                rounded: this.controlsRounded,
                expanded: this.expanded,
                compact: this.controlsPosition === 'compact',
            }
        },
        getControlPartClass(operation: ControlOperation) {
            return this.buefyClass('numberinput.control', ['control', operation], { operation })
        },
        getButtonPartClass(control: ControlOperation) {
            return this.buefyClass('numberinput.button', ['button', this.buttonClasses], {
                operation: control,
                disabled: this.isDisabled(control),
            })
        },
        isDisabled(control: ControlOperation) {
            return this.disabled || (control === 'plus' ? this.disabledMax : this.disabledMin)
        },
        /** A disabled button loses the focus, so it is only marked as disabled until it is left. */
        keepsFocus(control: ControlOperation) {
            return !this.disabled && this.focusedControl === control && this.isDisabled(control)
        },
        decrement() {
            if (this.computedValue === null || typeof this.computedValue === 'undefined') {
                if (typeof this.maxNumber !== 'undefined') {
                    this.computedValue = this.maxNumber
                    return
                }
                this.computedValue = 0
            }
            if (
                typeof this.minNumber === 'undefined' ||
                +this.computedValue - this.stepNumber >= this.minNumber
            ) {
                const value = +this.computedValue - this.stepNumber
                this.computedValue = parseFloat(value.toFixed(this.stepDecimals))
            }
        },
        increment() {
            if (
                this.computedValue === null ||
                typeof this.computedValue === 'undefined' ||
                +this.computedValue < this.minNumber!
            ) {
                if (typeof this.minNumber !== 'undefined') {
                    this.computedValue = this.minNumber
                    return
                }
                this.computedValue = 0
            }
            if (
                typeof this.maxNumber === 'undefined' ||
                +this.computedValue + this.stepNumber <= this.maxNumber
            ) {
                const value = +this.computedValue + this.stepNumber
                this.computedValue = parseFloat(value.toFixed(this.stepDecimals))
            }
        },
        onControlClick(event: MouseEvent, inc: boolean) {
            // IE 11 -> filter click event
            if (event.detail !== 0 || event.type !== 'click') return
            const button = event.currentTarget as HTMLElement
            const { activeElement } = button.getRootNode() as Document | ShadowRoot
            if (button === activeElement) this.focusedControl = inc ? 'plus' : 'minus'
            if (inc) this.increment()
            else this.decrement()
        },
        onControlBlur({ currentTarget }: FocusEvent) {
            const button = currentTarget as HTMLElement
            const { activeElement } = button.getRootNode() as Document | ShadowRoot
            // it keeps the focus when only the window loses it
            if (button !== activeElement) this.focusedControl = null
        },
        longPressTick(inc: boolean) {
            if (inc) this.increment()
            else this.decrement()

            if (!this.longPress) return
            this._$intervalRef = setTimeout(
                () => {
                    this.longPressTick(inc)
                },
                this.exponential ? 250 / (+this.exponential * this.timesPressed++) : 250,
            )
        },
        onStartLongPress(event: MouseEvent | TouchEvent, inc: boolean) {
            if ((event as MouseEvent).button !== 0 && (event as TouchEvent).type !== 'touchstart')
                return
            clearTimeout(this._$intervalRef)
            this.longPressTick(inc)
        },
        onStopLongPress() {
            if (!this._$intervalRef) return
            this.timesPressed = 1
            clearTimeout(this._$intervalRef)
            this._$intervalRef = undefined
        },
    },
    mounted() {
        // tells the field that it is wrapping a number input
        // if the field is the direct parent.
        if (this.field === this.$parent) {
            ;(this.$parent as BFieldInstance).wrapNumberinput({
                controlsPosition: this.controlsPosition,
                size: this.size,
            })
        }
    },

    beforeUnmount() {
        clearTimeout(this._$intervalRef)
    },
})
</script>
