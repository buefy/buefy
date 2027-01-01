<template>
    <label
        :class="rootPartClass"
        ref="label"
        :disabled="disabledOrUndefined"
        @click="($refs.input as HTMLElement).focus({ focusVisible: false })"
        @keydown.prevent.enter="($refs.label as HTMLElement).click()"
        @mousedown="isMouseDown = true"
        @mouseup="isMouseDown = false"
        @mouseout="isMouseDown = false"
        @blur="isMouseDown = false"
        v-bind="rootAttrs">
        <input
            v-model="computedValue"
            :id="idForInput"
            :aria-label="ariaLabelForInput"
            type="checkbox"
            ref="input"
            v-bind="{ class: inputPartClass }"
            @click.stop
            :disabled="disabledOrUndefined"
            :name="name"
            :required="required"
            :value="nativeValue"
            :true-value="trueValue"
            :false-value="falseValue"
            :aria-labelledby="ariaLabelledby" />
        <span :class="checkPartClass" />
        <span v-if="showControlLabel" :id="ariaLabelledby" :class="labelPartClass">
            <slot />
        </span>
    </label>
</template>

<script lang="ts">
import { currentConfig } from '../../utils/appConfig'
import { defineComponent, type PropType } from 'vue'
import CheckRadioAttrsMixin from '../../utils/CheckRadioAttrsMixin'
import { buefyClass } from '../../utils/cssAdapter'
import FieldControlMixin from '../../utils/FieldControlMixin'
import type { ExtractComponentProps } from '../../utils/helpers'
import { isChecked } from '../../utils/looseEqual'

/**
 * A click focuses the input by script, because Firefox and Safari on macOS don't do it.
 * `focusVisible: false` keeps the outline away then, which is for the keyboard.
 */
const Switch = defineComponent({
    name: 'BSwitch',
    mixins: [FieldControlMixin, CheckRadioAttrsMixin],
    props: {
        modelValue: [String, Number, Boolean, Function, Object, Array, Date],
        nativeValue: [String, Number, Boolean, Function, Object, Array, Date],
        disabled: Boolean,
        type: String as PropType<string | null>,
        passiveType: String as PropType<string | null>,
        name: String,
        required: Boolean,
        size: String,
        ariaLabelledby: String,
        trueValue: {
            type: [String, Number, Boolean, Function, Object, Array, Date],
            default: true,
        },
        falseValue: {
            type: [String, Number, Boolean, Function, Object, Array, Date],
            default: false,
        },
        rounded: {
            type: Boolean,
            default: () => {
                return currentConfig().defaultSwitchRounded
            },
        },
        outlined: {
            type: Boolean,
            default: false,
        },
        leftLabel: {
            type: Boolean,
            default: false,
        },
    },
    emits: ['update:modelValue'],
    data() {
        return {
            newValue: this.modelValue,
            isMouseDown: false,
        }
    },
    computed: {
        isSwitchOn(): boolean {
            return isChecked(this.newValue, this.nativeValue, this.trueValue)
        },
        rootPartClass(): unknown {
            return this.buefyClass('switch', ['switch', this.newClass], () => ({
                size: this.size,
                disabled: this.disabled,
                rounded: this.rounded,
                outlined: this.outlined,
                leftLabel: this.leftLabel,
                checked: this.isSwitchOn,
            }))
        },
        inputPartClass(): unknown {
            return this.buefyClass('switch.input', undefined, () => ({
                type: this.type,
                passiveType: this.passiveType,
                size: this.size,
                rounded: this.rounded,
                outlined: this.outlined,
            }))
        },
        checkPartClass(): unknown {
            return this.buefyClass('switch.check', ['check', this.checkClasses], () => ({
                type: this.type,
                passiveType: this.passiveType,
                checked: this.isSwitchOn,
                pressed: this.isMouseDown && !this.disabled,
            }))
        },
        labelPartClass(): unknown {
            return this.buefyClass('switch.label', 'control-label', () => ({
                disabled: this.disabled,
            }))
        },
        computedValue: {
            get() {
                return this.newValue
            },
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            set(value: any) {
                this.newValue = value
                this.$emit('update:modelValue', value)
            },
        },
        newClass() {
            return [
                this.size,
                {
                    'is-disabled': this.disabled,
                    'is-rounded': this.rounded,
                    'is-outlined': this.outlined,
                    'has-left-label': this.leftLabel,
                },
            ]
        },
        checkClasses() {
            return [
                { 'is-elastic': this.isMouseDown && !this.disabled },
                this.passiveType && `${this.passiveType}-passive`,
                this.type,
            ]
        },
        showControlLabel() {
            return !!this.$slots.default
        },
        disabledOrUndefined() {
            // On Vue 3, setting boolean attribute `false` does not remove it.
            // To do so, `null` or `undefined` has to be specified instead.
            // Setting `disabled="false"` ends up with a grayed out switch.
            return this.disabled || undefined
        },
    },
    watch: {
        /*
         * When v-model change, set internal value.
         */
        modelValue(value) {
            this.newValue = value
        },
    },
    methods: {
        buefyClass,
        // from FieldControlMixin
        getDescribedElements(): HTMLElement[] {
            return [this.$refs.input as HTMLElement]
        },
        focus() {
            // MacOS FireFox and Safari do not focus when clicked
            ;(this.$refs.input as HTMLElement).focus()
        },
    },
})

export type SwitchProps = ExtractComponentProps<typeof Switch>

export default Switch
</script>
