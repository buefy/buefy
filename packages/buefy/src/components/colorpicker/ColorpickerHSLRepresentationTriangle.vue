<template>
    <svg :viewBox="viewBox" :class="buefyClass('colorpicker.triangle', 'b-colorpicker-triangle')">
        <defs>
            <linearGradient
                :id="`cp-triangle-gradient-ligthness-${idSuffix}`"
                x1="0"
                y1="0"
                x2="1"
                y2="0">
                <stop offset="0%" stop-color="#fff" />
                <stop offset="100%" stop-color="#000" />
            </linearGradient>
            <linearGradient
                :id="`cp-triangle-gradient-saturation-${idSuffix}`"
                x1="0"
                y1="0"
                x2="0"
                y2="1">
                <stop offset="0%" :stop-color="`hsl(${hue}deg, 100%, 50%)`" stop-opacity="1" />
                <stop offset="100%" :stop-color="`hsl(${hue}deg, 100%, 50%)`" stop-opacity="0" />
            </linearGradient>
            <clipPath :id="`cp-triangle-clip-${idSuffix}`">
                <path :d="haloPath" />
            </clipPath>
        </defs>
        <g :class="buefyClass('colorpicker.hue-group', 'colorpicker-triangle-slider-hue')">
            <foreignObject
                :x="0"
                :y="0"
                :width="size"
                :height="size"
                :clip-path="`url(#cp-triangle-clip-${idSuffix})`">
                <div
                    :class="buefyClass('colorpicker.hue', 'colorpicker-triangle-hue')"
                    @click="clickHue"
                    @mousedown.prevent="startMouseCapture"
                    @touchstart.prevent="startMouseCapture" />
            </foreignObject>
            <g :style="`transform: rotate(${hue}deg)`">
                <foreignObject :x="size / 2 - 4" :y="0" width="8" :height="thickness + 4">
                    <div
                        ref="hueCursor"
                        :class="buefyClass('colorpicker.hue-thumb', 'hue-range-thumb')"
                        :style="`background-color: hsl(${hue}deg, 100%, 50%)`"
                        role="slider"
                        tabindex="0"
                        :aria-label="buefyTexts.hue"
                        aria-valuemin="0"
                        :aria-valuenow="hue"
                        aria-valuemax="360"
                        @click="clickHue"
                        @keydown="hueKeyPress"
                        @mousedown.prevent="startMouseCapture"
                        @touchstart.prevent="startMouseCapture" />
                </foreignObject>
            </g>
        </g>
        <g
            ref="shade"
            :class="buefyClass('colorpicker.shade', 'colorpicker-triangle-slider-sl')"
            :style="`transform: rotate(${hue}deg) translate(50%, 50%)`">
            <path :d="trianglePath" :fill="`url(#cp-triangle-gradient-ligthness-${idSuffix})`" />
            <path
                :d="trianglePath"
                :fill="`url(#cp-triangle-gradient-saturation-${idSuffix})`"
                style="mix-blend-mode: overlay"
                @click="clickSL"
                @mousedown.prevent="startMouseCapture"
                @touchstart.prevent="startMouseCapture" />
            <foreignObject
                :x="(internalRadius - 3) * cos30 * (-lightness + 0.5) * 2 - 6"
                :y="-internalRadius + (1 - saturation) * (internalRadius - 3) * 1.5 - 3"
                width="12"
                height="12">
                <div
                    ref="slCursor"
                    :class="buefyClass('colorpicker.shade-thumb', 'sl-range-thumb')"
                    :style="{
                        backgroundColor: `hsl(${hue}deg, ${saturation * 100}%, ${lightness * 100}%)`,
                    }"
                    tabindex="0"
                    role="slider"
                    :aria-label="buefyTexts.saturationAndLightness"
                    aria-valuemin="0"
                    :aria-valuenow="Math.round(saturation * 100)"
                    aria-valuemax="100"
                    :aria-valuetext="`${Math.round(saturation * 100)}%, ${Math.round(lightness * 100)}%`"
                    @click="clickSL"
                    @keydown="slKeyPress"
                    @mousedown.prevent="startMouseCapture"
                    @touchstart.prevent="startMouseCapture" />
            </foreignObject>
        </g>
    </svg>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { PropType } from 'vue'

import { getConfig } from '../../utils/appConfig'
import { buefyClass } from '../../utils/cssAdapter'
import { textsOf, colorpickerTexts } from '../../utils/texts'
import type { BuefyTexts } from '../../utils/texts'
import Color from '../../utils/color'
import type { Hsl } from '../../utils/color'
import { isUnmounting, markUnmounting } from '../../utils/unmountGuard'

const cos30 = 0.86602540378
const sin30 = 0.5

let id = 0

// The number of triangles created in each app. Starts again for each request on a server.
// The keys are app contexts, because the app itself is null in a custom element.
const createdIn = new WeakMap<object, number>()

export default defineComponent({
    name: 'BColorpickerHSLRepresentationTriangle',
    inject: {
        // for the `cssAdapter` option
        $colorpicker: { default: false },
    },
    props: {
        value: {
            type: Object as PropType<Hsl>,
            required: true,
            validator(value: Hsl) {
                return (
                    typeof value.hue === 'number' &&
                    typeof value.saturation === 'number' &&
                    typeof value.lightness === 'number'
                )
            },
        },
        size: {
            type: Number,
            default: 200,
        },
        thickness: {
            type: Number,
            default: 20,
        },
    },
    emits: {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        input: (_value: Color) => true,
    },
    data() {
        return {
            // set when mounted, because this counter differs between the server and the browser
            id: null as number | null,
            // the same on both, but not unique if a page has several apps
            order: 0,
            hue: this.value.hue,
            saturation: this.value.saturation,
            lightness: this.value.lightness,
            captureMouse: false,
            captureType: 'hue',
            clientOffset: {
                cx: -1,
                cy: -1,
                width: 0,
                height: 0,
            },
            cos30,
            sin30,
            debounce: 0,
        }
    },
    computed: {
        buefyTexts(): BuefyTexts['colorpicker'] {
            return textsOf(getConfig(this.$.appContext), 'colorpicker', colorpickerTexts)
        },
        /*
         * Ends in the hue and size before mounting. If the order differs in the
         * browser, for example with lazy hydration, a triangle can then only
         * use the colors of another one if they are the same.
         */
        idSuffix(): string {
            const { id, order, hue, size, thickness } = this
            return id !== null ? `${id}` : `${order}-${hue}-${size}-${thickness}`
        },
        viewBox() {
            const { size } = this
            return `0 0 ${size} ${size}`
        },
        internalRadius() {
            return this.size / 2 - this.thickness
        },
        haloPath() {
            const { size, thickness } = this
            const radius = size / 2 - 2 // 2px padding
            const thicknessRadius = radius - thickness
            const center = size / 2

            return (
                `M${center - radius} ${center}a${radius}  ${radius}  0 1 1 ${2 * radius} 0` +
                `h${-thickness}` +
                `a${-thicknessRadius}  ${thicknessRadius}  0 1 0 ${-2 * thicknessRadius} 0` +
                `a${thicknessRadius}  ${thicknessRadius}  0 1 0 ${2 * thicknessRadius} 0` +
                `h${thickness}` +
                `a${radius}  ${radius}  0 1 1 ${-2 * radius} 0z`
            )
        },
        trianglePath() {
            const { size, thickness } = this
            const radius = size - 4
            const thicknessRadius = (radius - 2 * thickness) / 2

            return (
                `M0 ${-thicknessRadius}` +
                `L${cos30 * thicknessRadius} ${sin30 * thicknessRadius}` +
                `H${-cos30 * thicknessRadius}z`
            )
        },
    },
    watch: {
        captureMouse(newValue, oldValue) {
            if (oldValue === false && newValue !== false) {
                const rect = this.$el.getBoundingClientRect()
                // Caching offset
                this.clientOffset.cx = rect.x + rect.width / 2
                this.clientOffset.cy = rect.y + rect.height / 2
                this.clientOffset.width = rect.width
                this.clientOffset.height = rect.height
            }
        },
        value: {
            deep: true,
            handler(newColor) {
                const { hue, saturation, lightness } = newColor

                window.clearTimeout(this.debounce)
                this.debounce = window.setTimeout(() => {
                    if (lightness >= 0.03 && lightness <= 0.97 && saturation > 0) {
                        this.hue = hue
                    }
                    this.saturation = saturation
                    this.lightness = lightness
                }, 200)
            },
        },
    },
    methods: {
        buefyClass,
        increaseHue(value = 1) {
            this.hue = (this.hue + value) % 360
        },
        decreaseHue(value = 1) {
            this.hue = (360 + this.hue - value) % 360
        },
        increaseSaturation(value = 0.01) {
            this.saturation = Math.min(1, Math.max(0, this.saturation + value))
            this.lightness = Math.min(
                0.5 + (1 - this.saturation) * 0.5,
                Math.max(0.5 - (1 - this.saturation) * 0.5, this.lightness),
            )
        },
        decreaseSaturation(value = 0.01) {
            this.saturation = Math.min(1, Math.max(0, this.saturation - value))
            this.lightness = Math.min(
                0.5 + (1 - this.saturation) * 0.5,
                Math.max(0.5 - (1 - this.saturation) * 0.5, this.lightness),
            )
        },
        increaseLightness(value = 0.01) {
            this.lightness = Math.min(
                0.5 + (1 - this.saturation) * 0.5,
                Math.max(0.5 - (1 - this.saturation) * 0.5, this.lightness + value),
            )
        },
        decreaseLightness(value = 0.01) {
            this.lightness = Math.min(
                0.5 + (1 - this.saturation) * 0.5,
                Math.max(0.5 - (1 - this.saturation) * 0.5, this.lightness - value),
            )
        },
        hueKeyPress(event: KeyboardEvent) {
            let handled = false
            switch (event.key) {
                case 'ArrowRight':
                case 'ArrowUp':
                    this.increaseHue()
                    handled = true
                    break
                case 'ArrowLeft':
                case 'ArrowDown':
                    this.decreaseHue()
                    handled = true
                    break
                case 'Home':
                    this.increaseHue(360 - this.hue)
                    handled = true
                    break
                case 'End':
                    this.decreaseHue(this.hue)
                    handled = true
                    break
                case 'PageUp':
                    this.increaseHue(60 - (this.hue % 60))
                    handled = true
                    break
                case 'PageDown':
                    this.decreaseHue(this.hue % 60 || 60)
                    handled = true
                    break
            }
            if (handled) {
                event.preventDefault()
                event.stopPropagation()
                this.emitColor()
            }
        },
        slKeyPress(event: KeyboardEvent) {
            let handled = false
            switch (event.key) {
                case 'ArrowRight':
                    this.decreaseLightness()
                    handled = true
                    break
                case 'ArrowUp':
                    this.increaseSaturation()
                    handled = true
                    break
                case 'ArrowLeft':
                    this.increaseLightness()
                    handled = true
                    break
                case 'ArrowDown':
                    this.decreaseSaturation()
                    handled = true
                    break
                case 'Home':
                    this.increaseLightness(1 - this.lightness)
                    handled = true
                    break
                case 'End':
                    this.decreaseLightness(this.lightness)
                    handled = true
                    break
                case 'PageUp':
                    this.increaseSaturation(1 - this.saturation)
                    handled = true
                    break
                case 'PageDown':
                    this.decreaseSaturation(this.saturation)
                    handled = true
                    break
            }
            if (handled) {
                event.preventDefault()
                event.stopPropagation()
                this.emitColor()
            }
        },
        clickHue(event: MouseEvent) {
            this.startMouseCapture(event)
            this.trackMouse(event)
            this.stopMouseCapture(event)
            ;(this.$refs.hueCursor as HTMLElement).focus()
        },
        clickSL(event: MouseEvent) {
            this.startMouseCapture(event)
            this.trackMouse(event)
            this.stopMouseCapture(event)
            ;(this.$refs.slCursor as HTMLElement).focus()
        },
        trackMouse(event: MouseEvent | TouchEvent) {
            if (this.captureMouse === false) {
                return
            }
            event.preventDefault()
            event.stopPropagation()

            const touches = (event as TouchEvent).touches
            let mouseX: number, mouseY: number
            if (typeof touches !== 'undefined' && touches.length) {
                ;[mouseX, mouseY] = [touches[0].clientX, touches[0].clientY]
            } else {
                ;[mouseX, mouseY] = [(event as MouseEvent).clientX, (event as MouseEvent).clientY]
            }
            const angle = Math.atan2(mouseY - this.clientOffset.cy, mouseX - this.clientOffset.cx)

            if (this.captureType === 'sl') {
                const d = Math.sqrt(
                    Math.pow(mouseX - this.clientOffset.cx, 2) +
                        Math.pow(mouseY - this.clientOffset.cy, 2),
                )
                const ratio = this.size / this.clientOffset.width
                const dx = d * Math.cos(angle - (this.hue / 180) * Math.PI) * ratio
                const dy = d * Math.sin(angle - (this.hue / 180) * Math.PI) * ratio
                const radius = this.internalRadius
                const saturation =
                    1 -
                    (Math.min(radius * sin30, Math.max(-radius, dy)) + radius) /
                        (radius + radius * sin30)
                const lightness =
                    (Math.min(
                        radius * cos30 * (1 - saturation),
                        Math.max(-radius * cos30 * (1 - saturation), dx),
                    ) +
                        radius * cos30) /
                    (radius * 2 * cos30)

                this.saturation = Math.round(saturation * 1000) / 1000
                this.lightness = 1 - Math.round(lightness * 1000) / 1000
            } else {
                this.hue = Math.round((angle / Math.PI) * 180 + 90 + 360) % 360
            }
            this.emitColor()
        },
        startMouseCapture(event: Event) {
            event.stopPropagation()

            this.captureMouse = true
            if ((this.$refs.shade as Element).contains(event.target as Element)) {
                this.captureType = 'sl'
            } else {
                this.captureType = 'hue'
            }
        },
        stopMouseCapture(event: Event) {
            if (this.captureMouse !== false) {
                event.preventDefault()
                event.stopPropagation()
                ;(
                    this.$refs[this.captureType === 'sl' ? 'slCursor' : 'hueCursor'] as HTMLElement
                ).focus()
            }
            this.captureMouse = false
        },
        emitColor() {
            const { hue, saturation, lightness } = this
            this.$emit('input', Color.fromHSL(hue, saturation, lightness))
            window.clearTimeout(this.debounce)
        },
    },
    created() {
        const { appContext } = this.$
        this.order = createdIn.get(appContext) ?? 0
        createdIn.set(appContext, this.order + 1)
    },
    mounted() {
        // already unmounting: rendered and removed in the same flush (#4402)
        if (isUnmounting(this)) return
        this.id = id++
        window.addEventListener('mousemove', this.trackMouse)
        window.addEventListener('touchmove', this.trackMouse, { passive: false })
        window.addEventListener('mouseup', this.stopMouseCapture)
        window.addEventListener('touchend', this.stopMouseCapture)
    },
    beforeUnmount() {
        markUnmounting(this)
        window.removeEventListener('mousemove', this.trackMouse)
        window.removeEventListener('touchmove', this.trackMouse)
        window.removeEventListener('mouseup', this.stopMouseCapture)
        window.removeEventListener('touchend', this.stopMouseCapture)

        clearTimeout(this.debounce)
    },
})
</script>
