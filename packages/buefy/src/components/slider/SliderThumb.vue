<template>
    <div :class="boxPartClass" :style="wrapperStyle" v-bind="rootAttrs">
        <b-tooltip
            :label="formattedValue"
            :type="type"
            :always="dragging || isFocused || tooltipAlways"
            :active="!disabled && tooltip">
            <div
                :class="buefyClass('slider.thumb', 'b-slider-thumb')"
                :tabindex="disabled ? undefined : 0"
                v-bind="fallthroughAttrs"
                @mousedown="onButtonDown"
                @touchstart="onButtonDown"
                @focus="onFocus"
                @blur="onBlur"
                @keydown.left.prevent="onLeftKeyDown"
                @keydown.right.prevent="onRightKeyDown"
                @keydown.down.prevent="decrease"
                @keydown.up.prevent="increase"
                @keydown.home.prevent="onHomeKeyDown"
                @keydown.end.prevent="onEndKeyDown">
                <span v-if="indicator">{{ formattedValue }}</span>
            </div>
        </b-tooltip>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { PropType } from 'vue'

import BTooltip from '../tooltip/Tooltip.vue'
import { currentConfig } from '../../utils/appConfig'
import CompatFallthroughMixin from '../../utils/CompatFallthroughMixin'
import { buefyClass } from '../../utils/cssAdapter'
import type { CssClasses } from '../../utils/cssAdapter'
import { isMirrored } from '../../utils/direction'
import { numberFormat } from '../../utils/intl'

import { DISPLAY_FORMATS } from './types'
import type { CustomFormatter, DisplayFormat, ISlider } from './types'

export default defineComponent({
    name: 'BSliderThumb',
    // In vue/compat mode, INSTANCE_LISTENERS defaults to true and strips
    // event listeners out of $attrs, breaking the v-bind="fallthroughAttrs" forwarding below.
    compatConfig: { INSTANCE_LISTENERS: false },
    components: {
        BTooltip,
    },
    mixins: [CompatFallthroughMixin],
    props: {
        modelValue: {
            type: Number,
            default: 0,
        },
        type: {
            type: String,
            default: '',
        },
        tooltip: {
            type: Boolean,
            default: true,
        },
        indicator: {
            type: Boolean,
            default: false,
        },
        customFormatter: Function as PropType<CustomFormatter>,
        format: {
            type: String as PropType<DisplayFormat>,
            default: 'raw',
            validator: (value: DisplayFormat) => {
                return DISPLAY_FORMATS.indexOf(value) >= 0
            },
        },
        locale: {
            type: [String, Array<string>],
            default: () => {
                return currentConfig().defaultLocale
            },
        },
        tooltipAlways: {
            type: Boolean,
            default: false,
        },
    },
    emits: {
        dragend: () => true,
        dragstart: () => true,
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        'update:modelValue': (_value: number) => true,
    },
    data() {
        return {
            isFocused: false,
            dragging: false,
            startX: 0,
            isDragReversed: false,
            startPosition: 0,
            newPosition: null as number | null,
            oldValue: this.modelValue,
        }
    },
    computed: {
        parent() {
            return this.$parent as unknown as ISlider
        },
        disabled() {
            return this.parent.disabled
        },
        max() {
            return this.parent.max
        },
        min() {
            return this.parent.min
        },
        step() {
            return this.parent.step
        },
        precision() {
            return this.parent.precision
        },
        boxPartClass(): CssClasses {
            const classes = { 'is-dragging': this.dragging, 'has-indicator': this.indicator }
            return this.buefyClass('slider.thumb-box', ['b-slider-thumb-wrapper', classes])
        },
        currentPosition() {
            return `${((this.modelValue - this.min) / (this.max - this.min)) * 100}%`
        },
        wrapperStyle() {
            // the styles use the variable in right-to-left pages
            return { left: this.currentPosition, '--b-slider-start': this.currentPosition }
        },
        formattedValue() {
            if (typeof this.customFormatter !== 'undefined') {
                return this.customFormatter(this.modelValue)
            }

            if (this.format === 'percent') {
                return numberFormat(this.locale, {
                    style: 'percent',
                }).format((this.modelValue - this.min) / (this.max - this.min))
            }

            return numberFormat(this.locale).format(this.modelValue)
        },
    },
    methods: {
        buefyClass,
        onFocus() {
            this.isFocused = true
        },
        onBlur() {
            this.isFocused = false
        },
        onButtonDown(event: MouseEvent | TouchEvent) {
            if (this.disabled) return
            event.preventDefault()
            this.onDragStart(event)
            if (typeof window !== 'undefined') {
                document.addEventListener('mousemove', this.onDragging)
                document.addEventListener('touchmove', this.onDragging)
                document.addEventListener('mouseup', this.onDragEnd)
                document.addEventListener('touchend', this.onDragEnd)
                document.addEventListener('contextmenu', this.onDragEnd)
            }
        },
        moveByKey() {
            const oldValue = this.modelValue
            // rounding to `step` can give the same value again
            if (this.setPosition(this.newPosition) !== oldValue) {
                this.parent.emitValue('change')
            }
        },
        onLeftKeyDown() {
            if (isMirrored(this.$el)) this.increase()
            else this.decrease()
        },
        onRightKeyDown() {
            if (isMirrored(this.$el)) this.decrease()
            else this.increase()
        },
        decrease() {
            if (this.disabled || this.modelValue === this.min) return
            this.newPosition =
                parseFloat(this.currentPosition) - (this.step / (this.max - this.min)) * 100
            this.moveByKey()
        },
        increase() {
            if (this.disabled || this.modelValue === this.max) return
            this.newPosition =
                parseFloat(this.currentPosition) + (this.step / (this.max - this.min)) * 100
            this.moveByKey()
        },
        onHomeKeyDown() {
            if (this.disabled || this.modelValue === this.min) return
            this.newPosition = 0
            this.moveByKey()
        },
        onEndKeyDown() {
            if (this.disabled || this.modelValue === this.max) return
            this.newPosition = 100
            this.moveByKey()
        },
        onDragStart(event: MouseEvent | TouchEvent) {
            // a second finger on the thumb doesn't start a new drag
            if (!this.dragging) this.oldValue = this.modelValue
            this.dragging = true
            this.$emit('dragstart')
            this.startX =
                event.type === 'touchstart'
                    ? (event as TouchEvent).touches[0].clientX
                    : (event as MouseEvent).clientX
            this.isDragReversed = isMirrored(this.$el)
            this.startPosition = parseFloat(this.currentPosition)
            this.newPosition = this.startPosition
        },
        onDragging(event: MouseEvent | TouchEvent) {
            if (this.dragging) {
                const clientX =
                    event.type === 'touchmove'
                        ? (event as TouchEvent).touches[0].clientX
                        : (event as MouseEvent).clientX
                const distance = this.isDragReversed ? this.startX - clientX : clientX - this.startX
                const diff = (distance / this.parent.sliderSize()) * 100
                this.newPosition = this.startPosition + diff
                this.setPosition(this.newPosition)
            }
        },
        onDragEnd() {
            this.dragging = false
            this.$emit('dragend')
            const isChanged = this.modelValue !== this.oldValue
            if (isChanged) {
                this.parent.emitValue('change')
            }
            const value = this.setPosition(this.newPosition)
            // a press without a move still rounds a value that doesn't fit `step`
            if (!isChanged && this.newPosition === this.startPosition && value !== this.oldValue) {
                this.parent.emitValue('change')
            }
            if (typeof window !== 'undefined') {
                document.removeEventListener('mousemove', this.onDragging)
                document.removeEventListener('touchmove', this.onDragging)
                document.removeEventListener('mouseup', this.onDragEnd)
                document.removeEventListener('touchend', this.onDragEnd)
                document.removeEventListener('contextmenu', this.onDragEnd)
            }
        },
        setPosition(percent: number | null) {
            if (percent === null || isNaN(percent)) return undefined
            if (percent < 0) {
                percent = 0
            } else if (percent > 100) {
                percent = 100
            }
            const stepLength = 100 / ((this.max - this.min) / this.step)
            const steps = Math.round(percent / stepLength)
            let value = ((steps * stepLength) / 100) * (this.max - this.min) + this.min
            // the last step can end after `max`
            value = Math.min(parseFloat(value.toFixed(this.precision)), this.max)
            this.$emit('update:modelValue', value)
            return value
        },
    },

    beforeUnmount() {
        document.removeEventListener('mousemove', this.onDragging)
        document.removeEventListener('touchmove', this.onDragging)
        document.removeEventListener('mouseup', this.onDragEnd)
        document.removeEventListener('touchend', this.onDragEnd)
        document.removeEventListener('contextmenu', this.onDragEnd)
    },
})
</script>
