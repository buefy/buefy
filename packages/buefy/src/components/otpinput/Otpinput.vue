<template>
    <div class="b-otpinput" :class="rootClasses" v-bind="rootAttrs">
        <div class="b-otpinput-cells" aria-hidden="true">
            <span
                v-for="index in length"
                :key="index"
                class="input b-otpinput-cell"
                :class="[
                    size,
                    statusType,
                    {
                        'is-focused': isFocused && index === normalizedValue.length + 1,
                        'is-rounded': rounded,
                    },
                ]">
                {{ normalizedValue[index - 1] }}
            </span>
        </div>
        <b-input
            ref="input"
            v-bind="fallthroughAttrs"
            type="text"
            :model-value="normalizedValue"
            :maxlength="length"
            autocomplete="one-time-code"
            :pattern="pattern"
            :inputmode="inputmode"
            :size="size"
            :disabled="disabledOrUndefined"
            :readonly="readonly"
            :use-html5-validation="useHtml5Validation"
            :status-icon="false"
            :has-counter="false"
            :compat-fallthrough="false"
            custom-class="b-otpinput-native"
            @update:model-value="onInput"
            @focus="onFocus"
            @blur="onBlur" />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { PropType } from 'vue'

import BInput from '../input/Input.vue'
import CompatFallthroughMixin from '../../utils/CompatFallthroughMixin'
import { useFormElementMixin } from '../../utils/FormElementMixin'

export default defineComponent({
    name: 'BOtpinput',
    components: { BInput },
    mixins: [CompatFallthroughMixin, useFormElementMixin<HTMLInputElement>()],
    props: {
        modelValue: {
            type: String,
            default: '',
        },
        length: {
            type: Number,
            default: 6,
            validator: (value: number) => Number.isInteger(value) && value > 0,
        },
        type: {
            type: String as PropType<'numeric' | 'text'>,
            default: 'numeric',
            validator: (value: string) => ['numeric', 'text'].includes(value),
        },
        disabled: Boolean,
        readonly: Boolean,
        rounded: Boolean,
    },
    emits: {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        'update:modelValue': (value: string) => true,
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        complete: (value: string) => true,
    },
    data() {
        return {
            _elementRef: 'input',
        }
    },
    computed: {
        normalizedValue(): string {
            return this.normalizeValue(this.modelValue)
        },
        pattern(): string | undefined {
            return this.type === 'numeric' ? `[0-9]{${this.length}}` : undefined
        },
        inputmode(): string {
            return this.type === 'numeric' ? 'numeric' : 'text'
        },
        rootClasses() {
            return { 'is-disabled': this.disabled }
        },
        disabledOrUndefined() {
            return this.disabled || undefined
        },
    },
    watch: {
        modelValue(value: string) {
            this.emitNormalizedValue(value)
        },
        length() {
            this.emitNormalizedValue(this.modelValue)
        },
        type() {
            this.emitNormalizedValue(this.modelValue)
        },
    },
    methods: {
        normalizeValue(value: string): string {
            const normalized = this.type === 'numeric' ? value.replace(/\D/g, '') : value
            return normalized.slice(0, this.length)
        },
        emitNormalizedValue(value: string) {
            const normalized = this.normalizeValue(value)
            if (normalized !== value) {
                this.$emit('update:modelValue', normalized)
            }
        },
        onInput(value: string | number | undefined) {
            const normalized = this.normalizeValue(String(value ?? ''))
            if (normalized !== this.normalizedValue) {
                this.$emit('update:modelValue', normalized)
                if (normalized.length === this.length) {
                    this.$emit('complete', normalized)
                }
            }
        },
    },
})
</script>
