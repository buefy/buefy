<template>
    <div :class="rootPartClass" v-bind="rootAttrs">
        <progress
            v-if="isNative"
            ref="progress"
            :class="nativePartClass"
            :max="max"
            :value="value"
            v-bind="progressAttrs">
            {{ newValue }}
        </progress>
        <slot v-else name="bar" />
        <p v-if="isNative && showValue" :class="buefyClass('progress.value', 'progress-value')">
            <slot>{{ newValue }}</slot>
        </p>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { PropType } from 'vue'
import type { ExtractComponentProps } from '../../utils/helpers'
import { currentConfig } from '../../utils/appConfig'
import { buefyClass } from '../../utils/cssAdapter'
import type { CssClasses, CssRootPart } from '../../utils/cssAdapter'
import { numberFormat } from '../../utils/intl'
import { canMoveAttrs, setInheritAttrs } from '../../utils/inheritAttrs'

export const PROGRESS_INJECTION_KEY = Symbol('bprogress')

/** Attributes that only mean something on an element with a role, as `<progress>` has. */
const PROGRESS_ATTRS = ['aria-label', 'aria-labelledby', 'aria-describedby', 'aria-valuetext']

const Progress = defineComponent({
    name: 'BProgress',
    provide() {
        return {
            [PROGRESS_INJECTION_KEY]: this,
        }
    },
    props: {
        type: {
            type: [String, Object],
            default: 'is-darkgrey',
        },
        size: {
            type: String,
        },
        rounded: {
            type: Boolean,
            default: true,
        },
        value: {
            type: Number,
            default: undefined,
        },
        max: {
            type: Number,
            default: 100,
        },
        showValue: {
            type: Boolean,
            default: false,
        },
        format: {
            type: String,
            default: 'raw',
            validator: (value: string) => {
                return ['raw', 'percent'].indexOf(value) >= 0
            },
        },
        precision: {
            type: Number,
            default: 2,
        },
        keepTrailingZeroes: {
            type: Boolean,
            default: false,
        },
        locale: {
            type: [String, Array<string>],
            default: () => {
                return currentConfig().defaultLocale
            },
            validator: (value) => {
                if (Array.isArray(value)) {
                    return value.every((item) => typeof item === 'string')
                }
                return typeof value === 'string'
            },
        },
        /** @internal Only for components of Buefy, see `getRootPartAttrs()`. */
        cssPart: Object as PropType<CssRootPart>,
    },
    computed: {
        rootPartClass(): CssClasses {
            return this.buefyClass(this.cssPart ?? 'progress', [
                'progress-wrapper',
                this.wrapperClasses,
                { 'is-squared': !this.rounded },
            ])
        },
        nativePartClass(): CssClasses {
            return this.buefyClass('progress.native', [
                'progress',
                this.newType,
                { 'is-squared': !this.rounded },
            ])
        },
        isIndeterminate() {
            return this.value === undefined || this.value === null
        },
        newType() {
            return [
                this.size,
                this.type,
                {
                    'is-more-than-half': this.value && this.value > this.max / 2,
                },
            ]
        },
        newValue() {
            return this.calculateValue(this.value)
        },
        isNative() {
            return this.$slots.bar === undefined
        },
        /**
         * The names of the attributes that go to `<progress>`. Everything else stays on the wrapper,
         * where apps style it and listen to it, and where `aria-hidden` also hides the value. With a
         * `role`, the app has made the wrapper the element to name, and with the `bar` slot there is
         * no `<progress>`.
         */
        movedAttrs(): string[] {
            if (!this.isNative || this.$attrs.role) return []
            const names = PROGRESS_ATTRS.filter((name) => this.$attrs[name] != null)
            return names.length && canMoveAttrs(this) ? names : []
        },
        progressAttrs(): Record<string, unknown> {
            return Object.fromEntries(this.movedAttrs.map((name) => [name, this.$attrs[name]]))
        },
        /** `undefined` while Vue puts the attributes on the root. */
        rootAttrs(): Record<string, unknown> | undefined {
            if (!this.movedAttrs.length) return undefined
            const none = Object.fromEntries(this.movedAttrs.map((name) => [name, undefined]))
            return { ...this.$attrs, ...none }
        },
        wrapperClasses() {
            return {
                'is-not-native': !this.isNative,
                [this.size === undefined ? '' : this.size]:
                    typeof this.size === 'string' && !this.isNative,
            }
        },
    },
    watch: {
        /*
         * When value is changed back to undefined, value of native progress get reset to 0.
         * Need to add and remove the value attribute to have the indeterminate or not.
         */
        isIndeterminate(indeterminate) {
            this.$nextTick(() => {
                if (this.$refs.progress) {
                    if (indeterminate) {
                        ;(this.$refs.progress as HTMLProgressElement).removeAttribute('value')
                    } else {
                        ;(this.$refs.progress as HTMLProgressElement).setAttribute(
                            'value',
                            this.value!.toString(),
                        )
                    }
                }
            })
        },
    },
    methods: {
        buefyClass,
        calculateValue(value: number | undefined) {
            if (value === undefined || value === null || isNaN(value)) {
                return undefined
            }

            const minimumFractionDigits = this.keepTrailingZeroes ? this.precision : 0
            const maximumFractionDigits = this.precision
            if (this.format === 'percent') {
                return numberFormat(this.locale, {
                    style: 'percent',
                    minimumFractionDigits,
                    maximumFractionDigits,
                }).format(value / this.max)
            }

            return numberFormat(this.locale, {
                minimumFractionDigits,
                maximumFractionDigits,
            }).format(value)
        },
    },
    created() {
        setInheritAttrs(this, this.rootAttrs === undefined)
    },
    beforeUpdate() {
        setInheritAttrs(this, this.rootAttrs === undefined)
    },
})

export type ProgressProps = ExtractComponentProps<typeof Progress>

export default Progress
</script>
