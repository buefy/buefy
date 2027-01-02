<template>
    <div
        :class="rootPartClass"
        role="slider"
        :tabindex="disabled ? undefined : 0"
        :aria-disabled="disabled || undefined"
        aria-valuemin="0"
        :aria-valuemax="max"
        :aria-valuenow="newValue"
        :aria-valuetext="valueText"
        @keydown="onKeydown">
        <div
            v-for="(item, index) in max"
            :class="getItemPartClass(item)"
            :key="index"
            @mousemove="previewRate(item, $event)"
            @mouseleave="resetNewValue"
            @click.prevent="confirmValue(item)">
            <b-icon
                v-bind="getIconPartAttrs(item)"
                :pack="iconPack"
                :icon="icon"
                meaning="star"
                :size="size" />
            <span
                v-if="checkHalf(item)"
                :class="buefyClass('rate.half', 'is-half')"
                :style="halfStyle">
                <b-icon
                    v-bind="halfIconPartAttrs"
                    :pack="iconPack"
                    :icon="icon"
                    meaning="star"
                    :size="size"
                    :style="halfIconStyle" />
            </span>
        </div>
        <div :class="textPartClass" v-if="showText || showScore || customText">
            <span>{{ showMe }}</span>
            <span v-if="customText && !showText">{{ customText }}</span>
        </div>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import FieldControlMixin from '../../utils/FieldControlMixin'
import type { ExtractComponentProps } from '../../utils/helpers'
import { currentConfig } from '../../utils/appConfig'
import { buefyClass, getRootPartAttrs } from '../../utils/cssAdapter'
import type { CssClasses } from '../../utils/cssAdapter'
import { isLaidOutRightToLeft } from '../../utils/direction'
import { numberFormat } from '../../utils/intl'
import BIcon from '../icon/Icon.vue'

const Rate = defineComponent({
    name: 'BRate',
    components: {
        BIcon,
    },
    mixins: [FieldControlMixin],
    props: {
        modelValue: {
            type: Number,
            default: 0,
        },
        max: {
            type: Number,
            default: 5,
        },
        icon: {
            type: String,
            default: 'star',
        },
        iconPack: String,
        size: String,
        spaced: Boolean,
        rtl: Boolean,
        disabled: Boolean,
        showScore: Boolean,
        showText: Boolean,
        customText: String,
        texts: Array<string>,
        locale: {
            type: [String, Array<string>],
            default: () => {
                return currentConfig().defaultLocale
            },
        },
    },
    emits: {
        /* eslint-disable @typescript-eslint/no-unused-vars */
        change: (newValue: number) => true,
        'update:modelValue': (newValue: number) => true,
        /* eslint-enable @typescript-eslint/no-unused-vars */
    },
    data() {
        return {
            newValue: this.modelValue,
            hoverValue: 0,
        }
    },
    computed: {
        rootPartClass(): CssClasses {
            const { disabled, spaced, rtl } = this
            const classes = { 'is-disabled': disabled, 'is-spaced': spaced, 'is-rtl': rtl }
            return this.buefyClass('rate', ['rate', classes])
        },
        halfIconPartAttrs() {
            return getRootPartAttrs(this, 'rate.half-icon', undefined)
        },
        textPartClass(): CssClasses {
            return this.buefyClass('rate.text', ['rate-text', this.size])
        },
        halfStyle() {
            return `width:${this.valueDecimal}%`
        },
        /** As wide as a whole star, so that the box around it cuts the icon off and doesn't shrink it. */
        halfIconStyle() {
            return { width: `${10000 / this.valueDecimal}%` }
        },
        showMe() {
            let result = ''
            if (this.showScore) {
                result = this.disabled ? this.modelValue.toString() : this.newValue.toString()
                if (Number(result) === 0) {
                    result = ''
                } else {
                    result = numberFormat(this!.locale).format(this.modelValue)
                }
            } else if (this.showText && this.texts) {
                result = this.texts[Math.ceil(this.newValue) - 1]
            }
            return result
        },
        // screen readers don't read the content of a slider
        valueText() {
            const customText = this.showText ? undefined : this.customText
            if (customText) return `${this.showMe || this.newValue} ${customText}`
            return this.showMe || undefined
        },
        valueDecimal() {
            return this.modelValue * 100 - Math.floor(this.modelValue) * 100
        },
    },
    watch: {
        // When v-model is changed set the new value.
        modelValue(value: number) {
            this.newValue = value
        },
        // The pointer can still be on a star, such as after a vote. It would hide the value.
        disabled() {
            this.hoverValue = 0
        },
    },
    methods: {
        buefyClass,
        getItemPartClass(index: number) {
            const fill = this.rateClass(index)
            return this.buefyClass('rate.item', ['rate-item', fill], fill)
        },
        getIconPartAttrs(index: number) {
            return getRootPartAttrs(this, 'rate.icon', undefined, this.rateClass(index))
        },
        // from FieldControlMixin; the root is the slider
        getDescribedElements(): HTMLElement[] {
            return [this.$el]
        },
        resetNewValue() {
            if (this.disabled) return
            this.hoverValue = 0
        },
        previewRate(index: number, event: { stopPropagation: () => void }) {
            if (this.disabled) return
            this.hoverValue = index
            event.stopPropagation()
        },
        confirmValue(index: number) {
            if (this.disabled) return
            this.newValue = index
            this.$emit('change', this.newValue)
            this.$emit('update:modelValue', this.newValue)
        },
        // works like a slider; the mouse can't choose 0 either
        onKeydown(event: KeyboardEvent) {
            if (this.disabled || event.ctrlKey || event.altKey || event.metaKey) return
            const more = Math.min(Math.floor(this.newValue) + 1, this.max)
            const less = Math.max(Math.ceil(this.newValue) - 1, 1)
            // the `rtl` prop only moves the text; the page decides the order of the stars
            const reversed = isLaidOutRightToLeft(this.$el)
            const values: Record<string, number> = {
                ArrowUp: more,
                ArrowDown: less,
                ArrowRight: reversed ? less : more,
                ArrowLeft: reversed ? more : less,
                Home: 1,
                End: this.max,
            }
            const value = values[event.key]
            if (value === undefined) return
            // don't scroll the page
            event.preventDefault()
            // the pointer may still be on a star
            this.hoverValue = 0
            if (value !== this.newValue) this.confirmValue(value)
        },
        checkHalf(index: number) {
            const showWhenDisabled =
                this.disabled &&
                this.valueDecimal > 0 &&
                index - 1 < this.modelValue &&
                index > this.modelValue
            return showWhenDisabled
        },
        rateClass(index: number) {
            let output = ''
            const currentValue = this.hoverValue !== 0 ? this.hoverValue : this.newValue
            if (index <= currentValue) {
                output = 'set-on'
            } else if (this.disabled && Math.ceil(this.modelValue) === index) {
                output = 'set-half'
            }
            return output
        },
    },
})

export type RateProps = ExtractComponentProps<typeof Rate>

export default Rate
</script>
