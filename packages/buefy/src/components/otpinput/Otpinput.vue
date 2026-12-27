<template>
    <div class="control b-otpinput" v-bind="rootAttrs">
        <input
            ref="input"
            class="b-otpinput-native"
            v-bind="fallthroughAttrs"
            autocomplete="one-time-code"
            autocapitalize="none"
            autocorrect="off"
            spellcheck="false"
            :inputmode="mode === 'numeric' ? 'numeric' : 'text'"
            :pattern="pattern"
            type="text"
            :value="newValue || undefined"
            :disabled="disabled || undefined"
            :readonly="readonly || undefined"
            @input="onInput"
            @compositionend="onInput"
            @keydown="onKeydown"
            @mousedown="onMousedown"
            @focus="onNativeFocus"
            @blur="onNativeBlur" />
        <div ref="cells" class="b-otpinput-cells" aria-hidden="true">
            <span
                v-for="(cell, index) in cells"
                :key="index"
                class="input b-otpinput-cell"
                :class="[size, statusType, cell.classes]">
                {{ cell.char }}
            </span>
        </div>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { PropType } from 'vue'

import CompatFallthroughMixin from '../../utils/CompatFallthroughMixin'
import { useFormElementMixin } from '../../utils/FormElementMixin'

export default defineComponent({
    name: 'BOtpinput',
    compatConfig: { INSTANCE_LISTENERS: false },
    mixins: [CompatFallthroughMixin, useFormElementMixin<HTMLInputElement>()],
    props: {
        modelValue: {
            type: String as PropType<string | null>,
            default: '',
        },
        length: {
            type: Number,
            default: 6,
            validator: (value: number) => Number.isInteger(value) && value > 0,
        },
        mode: {
            type: String as PropType<'numeric' | 'alphanumeric'>,
            default: 'numeric',
            validator: (value: string) => ['numeric', 'alphanumeric'].includes(value),
        },
        disabled: Boolean,
        readonly: Boolean,
    },
    emits: {
        /* eslint-disable @typescript-eslint/no-unused-vars */
        'update:modelValue': (value: string) => true,
        complete: (value: string) => true,
        /* eslint-enable @typescript-eslint/no-unused-vars */
    },
    data() {
        return {
            newValue: '',
            selectionStart: 0,
            selectionEnd: 0,
            _elementRef: 'input',
        }
    },
    computed: {
        pattern(): string {
            const characters = this.mode === 'numeric' ? '0-9' : '0-9A-Za-z'
            return `[${characters}]{${this.length}}`
        },
        cells() {
            const { newValue, selectionStart: start, selectionEnd: end, isFocused, length } = this
            const hasRange = isFocused && end > start
            const caret = Math.min(start, length - 1)

            return Array.from({ length }, (_, index) => ({
                char: newValue[index],
                classes: {
                    'is-rounded': this.rounded,
                    'is-filled': index < newValue.length,
                    'is-focused': isFocused && !hasRange && index === caret,
                    'is-caret-after': start === length,
                    'is-selected': hasRange && index >= start && index < end,
                },
            }))
        },
    },
    watch: {
        modelValue: { handler: 'setFromOutside', immediate: true },
        length() {
            this.setValue(this.newValue)
        },
        mode() {
            this.setValue(this.newValue)
        },
    },
    methods: {
        clean(value: unknown): string {
            const text = String(value ?? '').normalize('NFKC')
            const invalidCharacters = this.mode === 'numeric' ? /[^0-9]/g : /[^0-9a-z]/gi
            return text.replace(invalidCharacters, '').slice(0, this.length)
        },
        setFromOutside() {
            const value = this.clean(this.modelValue)
            this.newValue = value
            if (value !== (this.modelValue ?? '')) {
                this.$emit('update:modelValue', value)
            }
            this.$nextTick(this.readSelection)
        },
        setValue(value: unknown) {
            const normalized = this.clean(value)
            this.newValue = normalized
            if (normalized !== value) {
                this.$emit('update:modelValue', normalized)
            }
            this.$nextTick(() => {
                const input = this.getElement()
                if (input) input.value = normalized
                this.readSelection()
            })
        },
        onInput(event: Event) {
            if ((event as InputEvent).isComposing) return

            const input = event.target as HTMLInputElement
            const value = this.clean(input.value)
            if (input.value !== value) input.value = value
            this.readSelection()
            if (value === this.newValue) return

            this.newValue = value
            this.$emit('update:modelValue', value)
            if (value.length === this.length) this.$emit('complete', value)
            if (!this.isValid) this.$nextTick(this.checkHtml5Validity)
        },
        onKeydown(event: KeyboardEvent) {
            if (event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return
            const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
            if (!step) return

            event.preventDefault()
            const input = this.getElement()
            const from = input.selectionStart ?? this.newValue.length
            const at = Math.max(0, Math.min(this.newValue.length, from + step))
            input.setSelectionRange(at, at)
            this.readSelection()
        },
        onMousedown(event: MouseEvent) {
            if (event.button !== 0 || event.detail > 1) return

            const boxes = Array.from((this.$refs.cells as HTMLElement).children)
            const index = boxes.findIndex(
                (box) => event.clientX < box.getBoundingClientRect().right,
            )
            const at = Math.min(index < 0 ? this.length : index, this.newValue.length)
            const input = this.getElement()
            event.preventDefault()
            input.focus()
            input.setSelectionRange(at, at)
            this.readSelection()
        },
        onNativeFocus(event: Event) {
            this.trackSelection(true)
            this.readSelection()
            this.onFocus(event)
        },
        onNativeBlur(event: Event) {
            this.trackSelection(false)
            this.onBlur(event)
        },
        trackSelection(on: boolean) {
            document[on ? 'addEventListener' : 'removeEventListener'](
                'selectionchange',
                this.readSelection,
            )
        },
        readSelection() {
            const input = this.getElement()
            if (!input) return
            this.selectionStart = input.selectionStart ?? this.newValue.length
            this.selectionEnd = input.selectionEnd ?? this.selectionStart
        },
    },
    beforeUnmount() {
        this.trackSelection(false)
    },
})
</script>
