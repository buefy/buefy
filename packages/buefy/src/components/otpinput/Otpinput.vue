<template>
    <div :class="rootPartClass" v-bind="rootAttrs">
        <input
            ref="input"
            :class="buefyClass('otpinput.input', 'b-otpinput-native')"
            autocomplete="one-time-code"
            autocapitalize="none"
            spellcheck="false"
            :inputmode="mode === 'numeric' ? 'numeric' : 'text'"
            :pattern="pattern"
            v-bind="fallthroughAttrs"
            type="text"
            :value="(composedText ?? newValue) || undefined"
            :disabled="disabled || undefined"
            :readonly="readonly || undefined"
            @input="onInput"
            @compositionend="onInput"
            @keydown="onKeydown"
            @mousedown="onMousedown"
            @focus="onNativeFocus"
            @blur="onNativeBlur" />
        <div
            ref="cells"
            :class="buefyClass('otpinput.cells', 'b-otpinput-cells')"
            aria-hidden="true">
            <span v-for="(cell, index) in cells" :key="index" :class="getCellPartClass(cell)">
                {{ cell.char }}
            </span>
        </div>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { PropType } from 'vue'

import CompatFallthroughMixin from '../../utils/CompatFallthroughMixin'
import { buefyClass } from '../../utils/cssAdapter'
import type { CssClasses, CssPartDetails } from '../../utils/cssAdapter'
import { localeProp, statusIconProp, useFormElementMixin } from '../../utils/FormElementMixin'
import { isUnmounting } from '../../utils/unmountGuard'
import { trackElement } from '../../utils/knownElements'

/**
 * Displays a one-time code as individual boxes backed by one native input.
 *
 * @remarks
 * The native input provides autofill, forms and assistive technology; the
 * boxes only mirror its filtered value.
 */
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
        /** @deprecated Has no effect on this component. */
        icon: String,
        /** @deprecated Has no effect on this component. */
        iconPack: String,
        /** @deprecated Has no effect on this component. `length` limits the code. */
        maxlength: [Number, String],
        /** @deprecated Has no effect on this component. */
        locale: localeProp,
        /** @deprecated Has no effect on this component. */
        statusIcon: statusIconProp,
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
            // What an input method has typed so far, or `null`. A render has to write the same
            // text back: anything else ends the composition, and the text is lost.
            composedText: null as string | null,
            // A full code that `complete` still has to tell about, or `null`
            completedCode: null as string | null,
            // Where `reset` events of the form arrive. They don't leave a shadow root.
            resetRoot: null as Document | ShadowRoot | null,
            _elementRef: 'input',
        }
    },
    computed: {
        pattern(): string {
            const characters = this.mode === 'numeric' ? '0-9' : '0-9A-Za-z'
            return `[${characters}]{${this.length}}`
        },
        rootClasses() {
            return [
                this.size,
                {
                    'is-expanded': this.expanded,
                    'is-loading': this.loading,
                },
            ]
        },
        rootPartClass(): CssClasses {
            return this.buefyClass('otpinput', ['control b-otpinput', this.rootClasses])
        },
        cells() {
            const { selectionStart: start, selectionEnd: end, isFocused, length } = this
            // the input is transparent, so only the boxes can show unfinished text
            const text = this.composedText === null ? this.newValue : this.clean(this.composedText)
            const hasRange = isFocused && end > start
            const caret = Math.min(start, length - 1)

            return Array.from({ length }, (_, index) => ({
                char: text[index],
                filled: index < text.length,
                focused: isFocused && !hasRange && index === caret,
                selected: hasRange && index >= start && index < end,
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
        buefyClass,
        getCellPartClass(cell: CssPartDetails['otpinput.cell']) {
            const classes = [
                'input b-otpinput-cell',
                this.size,
                this.statusType,
                {
                    'is-rounded': this.rounded,
                    'is-filled': cell.filled,
                    'is-focused': cell.focused,
                    'is-caret-after': this.selectionStart === this.length,
                    'is-selected': cell.selected,
                },
            ]
            return this.buefyClass('otpinput.cell', classes, cell)
        },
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
            this.$nextTick(() => {
                this.readSelection()
                this.revalidate()
            })
        },
        setValue(value: unknown) {
            const normalized = this.clean(value)
            this.newValue = normalized
            this.composedText = null
            if (normalized !== value) {
                this.$emit('update:modelValue', normalized)
            }
            this.$nextTick(() => {
                const input = this.getElement()
                if (input) input.value = normalized
                this.readSelection()
                this.revalidate()
            })
        },
        onInput(event: Event) {
            const input = event.target as HTMLInputElement
            if ((event as InputEvent).isComposing) {
                this.composedText = input.value
                return
            }
            this.composedText = null

            const value = this.clean(input.value)
            if (input.value !== value) {
                // Setting the value moves the caret to the end.
                const before = input.value.slice(0, input.selectionStart ?? undefined)
                const caret = this.clean(before).length
                input.value = value
                if (this.isFocused) input.setSelectionRange(caret, caret)
            }
            this.readSelection()
            if (value === this.newValue) return

            this.newValue = value
            this.$emit('update:modelValue', value)
            if (value.length === this.length) {
                // Not at once: if the listener clears the model before it got the code, the prop
                // never changes, and the boxes keep the code.
                this.completedCode = value
                this.$nextTick(this.emitComplete)
            }
            this.$nextTick(this.revalidate)
        },
        /** Only removes or updates an error. A new one waits until the user leaves the input. */
        revalidate() {
            if (!this.isValid) this.checkHtml5Validity()
        },
        emitComplete() {
            const code = this.completedCode
            this.completedCode = null
            if (code !== null) this.$emit('complete', code)
        },
        onKeydown(event: KeyboardEvent) {
            // an input method uses the keys for its own list
            if (event.isComposing) return
            if (event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return
            const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
            if (!step) return

            event.preventDefault()
            const input = this.getElement()
            const { length } = this.newValue
            const start = input.selectionStart ?? length
            const end = input.selectionEnd ?? start
            // Like in any input, the first press only leaves a selection, at the side of the key.
            const to = start === end ? start + step : step < 0 ? start : end
            const at = Math.max(0, Math.min(length, to))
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
        /**
         * Resetting a form changes its native inputs without an `input` event, so the boxes and the
         * model would keep a code that the form no longer has.
         */
        onReset(event: Event) {
            const input = this.getElement()
            if (!input?.form || event.target !== input.form) return
            const code = this.newValue
            // The browser resets after the event, and only if no later listener prevents it
            setTimeout(() => {
                if (event.defaultPrevented) return
                // The app has set another code in its own listener. After a click on a reset
                // button, Vue renders that before the browser empties the input.
                if (this.newValue !== code) {
                    this.composedText = null
                    input.value = this.newValue
                    return
                }
                // Not to `input.defaultValue`: Vue 3.5 keeps the current code in it
                this.setValue('')
                if (code) this.$emit('update:modelValue', '')
            })
        },
        trackSelection(on: boolean) {
            // Reflect native caret movement in the active visual cell.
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
    created() {
        trackElement(this, { kind: 'control' })
    },
    beforeUnmount() {
        // the app may remove the input as soon as the model has the full code
        this.emitComplete()
        this.trackSelection(false)
        this.resetRoot?.removeEventListener('reset', this.onReset, true)
    },
    mounted() {
        // Older Vue versions set unknown text attributes as properties, where
        // the text "off" is interpreted as enabled.
        this.getElement().setAttribute('autocorrect', 'off')

        if (isUnmounting(this)) return
        // Not on the form, because the input can get another one at any time. Capturing, so that
        // `@reset.stop` in the app doesn't hide the event.
        const root = this.getElement().getRootNode()
        this.resetRoot = root instanceof ShadowRoot ? root : document
        this.resetRoot.addEventListener('reset', this.onReset, true)
    },
})
</script>
