<template>
    <div
        :class="buefyClass('clockpicker.face', 'b-clockpicker-face')"
        @mousedown="onMouseDown"
        @mouseup="onMouseUp"
        @mousemove="onDragMove"
        @touchstart="onMouseDown"
        @touchend="onMouseUp"
        @touchmove="onDragMove">
        <div
            :key="label"
            :class="buefyClass('clockpicker.slider', 'b-clockpicker-face-slider')"
            role="slider"
            :tabindex="disabled ? undefined : 0"
            :aria-label="label"
            :aria-valuemin="Math.min(displayedValue, ...selectableValues)"
            :aria-valuemax="Math.max(displayedValue, ...selectableValues)"
            :aria-valuenow="displayedValue"
            :aria-valuetext="valueText?.(displayedValue)"
            :aria-disabled="disabled || undefined"
            @keydown="onKeydown"
            @keyup.enter="onEnterUp" />
        <div
            :class="buefyClass('clockpicker.dial', 'b-clockpicker-face-outer-ring')"
            ref="clock"
            aria-hidden="true">
            <div
                :class="buefyClass('clockpicker.hand', 'b-clockpicker-face-hand')"
                :style="handStyle" />
            <span
                v-for="(num, index) of faceNumbers"
                :key="index"
                :class="getNumberPartClass(num)"
                :style="{ transform: getNumberTranslate(num.value) }">
                <span>{{ num.label }}</span>
            </span>
        </div>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { PropType } from 'vue'

import { buefyClass } from '../../utils/cssAdapter'

// These should match the variables in clockpicker.scss
const indicatorSize = 40
const paddingInner = 5

export interface FaceNumber {
    value: number
    label: string
}

interface Point {
    x: number
    y: number
}

/**
 * The clock face, for the hour or for the minute. The mouse uses the numbers. The keyboard and
 * screen readers use a slider that lies over them, because its content would have no meaning for
 * them.
 */
export default defineComponent({
    name: 'BClockpickerFace',
    inject: {
        // for the `cssAdapter` option
        $clockpicker: { default: false },
    },
    props: {
        pickerSize: Number,
        min: Number,
        max: Number,
        double: Boolean,
        value: Number,
        faceNumbers: Array<FaceNumber>,
        disabledValues: Function,
        disabled: Boolean,
        /** Whether the mouse can't choose a value between two numbers, such as 7 minutes. */
        onlyNumbers: Boolean,
        /** Name of the slider. A new name makes a new slider, which screen readers announce. */
        label: String,
        valueText: Function as PropType<(value: number) => string>,
    },
    emits: {
        /* eslint-disable @typescript-eslint/no-unused-vars */
        change: (_value: number | undefined) => true,
        input: (_value: number) => true,
        /* eslint-enable @typescript-eslint/no-unused-vars */
    },
    data() {
        return {
            isDragging: false,
            inputValue: this.value,
            prevAngle: 720,
            isEnterDown: false,
        }
    },
    computed: {
        /*
         * How many number indicators are shown on the face
         */
        count() {
            return this.max! - this.min! + 1
        },
        /*
         * How many number indicators are shown per ring on the face
         */
        countPerRing() {
            return this.double ? this.count / 2 : this.count
        },
        /*
         * Radius of the clock face
         */
        radius() {
            return this.pickerSize! / 2
        },
        /*
         * Radius of the outer ring of number indicators
         */
        outerRadius() {
            return this.radius - paddingInner - indicatorSize / 2
        },
        /*
         * Radius of the inner ring of number indicators
         */
        innerRadius() {
            return Math.max(this.outerRadius * 0.6, this.outerRadius - paddingInner - indicatorSize)
            // 48px gives enough room for the outer ring of numbers
        },
        /*
         * The angle for each selectable value
         * For hours this ends up being 30 degrees, for minutes 6 degrees
         */
        degreesPerUnit() {
            return 360 / this.countPerRing
        },
        /*
         * Used for calculating x/y grid location based on degrees
         */
        degrees() {
            return (this.degreesPerUnit * Math.PI) / 180
        },
        /*
         * Calculates the angle the clock hand should be rotated for the
         * selected value
         */
        handRotateAngle() {
            let currentAngle = this.prevAngle
            while (currentAngle < 0) currentAngle += 360
            const targetAngle = this.calcHandAngle(this.displayedValue)
            const degreesDiff = this.shortestDistanceDegrees(currentAngle, targetAngle)
            const angle = this.prevAngle + degreesDiff
            return angle
        },
        /*
         * Determines how long the selector hand is based on if the
         * selected value is located along the outer or inner ring
         */
        handScale() {
            return this.calcHandScale(this.displayedValue)
        },
        handStyle() {
            return {
                transform: `rotate(${this.handRotateAngle}deg) scaleY(${this.handScale})`,
                transition: '.3s cubic-bezier(.25,.8,.50,1)',
            }
        },
        /*
         * The value the hand should be pointing at
         */
        displayedValue() {
            return this.inputValue == null ? this.min! : this.inputValue
        },
        /** In the order of time. The 12 of a 12 hour clock comes first. */
        selectableValues() {
            return (this.faceNumbers ?? [])
                .map(({ value }) => value)
                .filter((value) => !this.isDisabled(value))
                .sort((a, b) => a - b)
        },
    },
    watch: {
        value(value) {
            if (value !== this.inputValue) {
                this.prevAngle = this.handRotateAngle
            }
            this.inputValue = value
        },
    },
    methods: {
        buefyClass,
        getNumberPartClass(num: FaceNumber) {
            const classes = this.getFaceNumberClasses(num)
            return this.buefyClass(
                'clockpicker.number',
                ['b-clockpicker-face-number', classes],
                classes,
            )
        },
        /** A fieldset around the clock can also disable it, which no prop tells. */
        isInactive(): boolean {
            return this.disabled || this.$el.closest('fieldset:disabled') !== null
        },
        isDisabled(value: number) {
            return this.disabledValues && this.disabledValues(value)
        },
        /*
         * Calculates the distance between two points
         */
        euclidean(p0: Point, p1: Point) {
            const dx = p1.x - p0.x
            const dy = p1.y - p0.y

            return Math.sqrt(dx * dx + dy * dy)
        },
        shortestDistanceDegrees(start: number, stop: number) {
            const modDiff = (stop - start) % 360
            const shortestDistance = 180 - Math.abs(Math.abs(modDiff) - 180)
            return (modDiff + 360) % 360 < 180 ? shortestDistance * 1 : shortestDistance * -1
        },
        /*
         * Calculates the angle of the line from the center point
         * to the given point.
         */
        coordToAngle(center: Point, p1: Point) {
            const value =
                2 * Math.atan2(p1.y - center.y - this.euclidean(center, p1), p1.x - center.x)
            return Math.abs((value * 180) / Math.PI)
        },
        /*
         * Generates the inline style translate() property for a
         * number indicator, which determines it's location on the
         * clock face
         */
        getNumberTranslate(value: number) {
            const { x, y } = this.getNumberCoords(value)
            return `translate(${x}px, ${y}px)`
        },
        /*
         * Calculates the coordinates on the clock face for a number
         * indicator value
         */
        getNumberCoords(value: number) {
            const radius = this.isInnerRing(value) ? this.innerRadius : this.outerRadius
            return {
                x: Math.round(radius * Math.sin((value - this.min!) * this.degrees)),
                y: Math.round(-radius * Math.cos((value - this.min!) * this.degrees)),
            }
        },
        getFaceNumberClasses(num: FaceNumber) {
            return {
                active: num.value === this.displayedValue,
                disabled: this.isDisabled(num.value),
            }
        },
        /*
         * Determines if a value resides on the inner ring
         */
        isInnerRing(value: number) {
            return this.double && value - this.min! >= this.countPerRing
        },
        calcHandAngle(value: number) {
            let angle = this.degreesPerUnit * (value - this.min!)
            if (this.isInnerRing(value)) angle -= 360
            return angle
        },
        calcHandScale(value: number) {
            return this.isInnerRing(value) ? this.innerRadius / this.outerRadius : 1
        },
        onMouseDown(e: MouseEvent | TouchEvent) {
            if (this.isInactive()) return
            e.preventDefault()
            this.isDragging = true
            this.onDragMove(e)
        },
        onMouseUp() {
            this.isDragging = false
            if (this.isInactive()) return
            if (!this.isDisabled(this.inputValue!)) {
                this.$emit('change', this.inputValue)
            }
        },
        onDragMove(e: MouseEvent | TouchEvent) {
            if (this.isInactive()) return
            e.preventDefault()
            if (!this.isDragging && e.type !== 'click') return

            const { width, top, left } = (this.$refs.clock as HTMLElement).getBoundingClientRect()
            const { clientX, clientY } = 'touches' in e ? e.touches[0] : e
            const center = { x: width / 2, y: -width / 2 }
            const coords = { x: clientX - left, y: top - clientY }
            const exactAngle = this.coordToAngle(center, coords)
            const handAngle = Math.round(exactAngle + 360) % 360
            const insideClick =
                this.double &&
                this.euclidean(center, coords) < (this.outerRadius + this.innerRadius) / 2 - 16

            let value =
                Math.round(handAngle / this.degreesPerUnit) +
                this.min! +
                (insideClick ? this.countPerRing : 0)

            // Necessary to fix edge case when selecting left part of max value
            if (handAngle >= 360 - this.degreesPerUnit / 2) {
                value = insideClick ? this.max! : this.min!
            }
            this.update(this.onlyNumbers ? this.getNearestNumber(value, exactAngle) : value)
        },
        /**
         * The number that is closest to the pointer, in the same ring as the value. Needs the angle
         * of the pointer, because the value is rounded and can be in the middle of two numbers.
         */
        getNearestNumber(value: number, angle: number) {
            const distance = (number: number) =>
                Math.abs(this.shortestDistanceDegrees(angle, this.calcHandAngle(number)))
            const numbers = (this.faceNumbers ?? [])
                .map((number) => number.value)
                .filter((number) => this.isInnerRing(number) === this.isInnerRing(value))
            if (numbers.length === 0 || numbers.includes(value)) return value
            return numbers.reduce((a, b) => (distance(b) < distance(a) ? b : a))
        },
        /**
         * The nearest selectable value that is at least `distance` away, or else the last one in
         * that direction. The hand can also be between two numbers, or at one that is disabled.
         */
        getValueAt(distance: number) {
            const current = this.displayedValue
            const goal = current + distance
            if (distance > 0) {
                const later = this.selectableValues.filter((value) => value > current)
                return later.find((value) => value >= goal) ?? later[later.length - 1]
            }
            const earlier = this.selectableValues.filter((value) => value < current).reverse()
            return earlier.find((value) => value <= goal) ?? earlier[earlier.length - 1]
        },
        /** Right is later in every language, because a clock always runs clockwise. */
        getValueForKey(key: string) {
            const quarter = this.countPerRing / 4
            switch (key) {
                case 'ArrowRight':
                case 'ArrowUp':
                    return this.getValueAt(1)
                case 'ArrowLeft':
                case 'ArrowDown':
                    return this.getValueAt(-1)
                case 'PageUp':
                    return this.getValueAt(quarter)
                case 'PageDown':
                    return this.getValueAt(-quarter)
                case 'Home':
                    return this.selectableValues[0]
                case 'End':
                    return this.selectableValues[this.selectableValues.length - 1]
                default:
                    return null
            }
        },
        onKeydown(event: KeyboardEvent) {
            // such as Alt and an arrow, which goes back in the browser
            if (this.isInactive() || event.altKey || event.ctrlKey || event.metaKey) return
            if (event.key === 'Enter') {
                event.preventDefault()
                if (!event.repeat) this.isEnterDown = true
                return
            }
            const value = this.getValueForKey(event.key)
            if (value === null) return
            event.preventDefault()
            // undefined at the first and the last value
            if (value !== undefined) this.update(value)
        },
        /**
         * Confirms the value, like a release of the mouse. Not at the `keydown`: the focus moves,
         * and the `keyup` of the same press would confirm the minute too, or open the menu again.
         */
        onEnterUp() {
            if (!this.isEnterDown) return
            this.isEnterDown = false
            if (this.isDisabled(this.displayedValue)) return
            // the hand already points at a value before the user chooses one
            this.update(this.displayedValue)
            // The mouse chooses with the press and confirms with the release. In one tick, `value`
            // would go from empty to the hour and then to the empty minute, without a change.
            this.$nextTick(() => this.$emit('change', this.inputValue))
        },
        update(value: number) {
            if (this.inputValue !== value && !this.isDisabled(value)) {
                this.prevAngle = this.handRotateAngle
                this.inputValue = value
                this.$emit('input', value)
            }
        },
    },
})
</script>
