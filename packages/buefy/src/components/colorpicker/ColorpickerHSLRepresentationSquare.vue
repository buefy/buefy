<template>
    <div
        :class="buefyClass('colorpicker.square', 'b-colorpicker-square')"
        :style="{ width: `${size}px` }">
        <div
            :class="buefyClass('colorpicker.hue', 'colorpicker-square-slider-hue')"
            @click="clickHue"
            @mousedown.prevent="startMouseCapture"
            @touchstart.prevent="startMouseCapture">
            <div
                ref="hueCursor"
                role="slider"
                :class="buefyClass('colorpicker.hue-thumb', 'hue-range-thumb')"
                tabindex="0"
                :aria-label="buefyTexts.hue"
                aria-valuemin="0"
                :aria-valuenow="hue"
                aria-valuemax="359"
                :style="hueThumbStyle"
                @keydown="hueKeyPress" />
        </div>
        <div
            ref="shade"
            :class="buefyClass('colorpicker.shade', 'colorpicker-square-slider-sl')"
            :style="{
                background: SLBackground,
                margin: `${thickness}px`,
            }"
            @click="clickSL"
            @mousedown.prevent="startMouseCapture"
            @touchstart.prevent="startMouseCapture">
            <div
                ref="slCursor"
                role="slider"
                :class="buefyClass('colorpicker.shade-thumb', 'sl-range-thumb')"
                tabindex="0"
                :aria-label="buefyTexts.saturationAndLightness"
                aria-valuemin="0"
                :aria-valuenow="Math.round(saturation * 100)"
                aria-valuemax="100"
                :aria-valuetext="`${Math.round(saturation * 100)}%, ${Math.round(lightness * 100)}%`"
                :style="slThumbStyle"
                @click="clickSL"
                @keydown="slKeyPress"
                @mousedown.prevent="startMouseCapture"
                @touchstart.prevent="startMouseCapture" />
        </div>
    </div>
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

const precision = (strs: TemplateStringsArray, ...values: (number | string)[]) => {
    const tmp: (number | string)[] = []
    strs.forEach((str, i) => {
        tmp.push(str)

        // FIXME: what if `values[i]` is zero?
        const value = values[i]
        if (value) {
            tmp.push(Number.isNaN(+value / 1) ? value : Math.round(+value * 10) / 10)
        }
    })

    return tmp.join('')
}

export default defineComponent({
    name: 'BColorpickerHSLRepresentationSquare',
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
            debounce: 0,
        }
    },
    computed: {
        buefyTexts(): BuefyTexts['colorpicker'] {
            return textsOf(getConfig(this.$.appContext), 'colorpicker', colorpickerTexts)
        },
        hueThumbStyle() {
            const { hue, size, thickness } = this
            const side = size - thickness
            const offset = size / 2
            const angle = (((hue + 720 + 90) % 360) / 180) * Math.PI
            const ciq = 1 / Math.cos(Math.PI / 4)
            const { x, y } = {
                x: (-Math.min(1, Math.max(-1, ciq * Math.cos(angle))) / 2) * side + offset,
                y: (-Math.min(1, Math.max(-1, ciq * Math.sin(angle))) / 2) * side + offset,
            }
            return {
                background: `hsl(${hue}deg, 100%, 50%)`,
                left: precision`${x}px`,
                top: precision`${y}px`,
                width: precision`${thickness - 2}px`,
            }
        },
        slThumbStyle() {
            let { hue, saturation, lightness } = this
            saturation = Math.max(0, Math.min(1, saturation))
            lightness = Math.max(0, Math.min(1, lightness))
            return {
                background: `hsl(${hue}deg, ${saturation * 100}%, ${lightness * 100}%)`,
                left: `${saturation * 100}%`,
                top: `${(1 - lightness) * 100}%`,
            }
        },
        SLBackground() {
            const { hue } = this
            return `linear-gradient(90deg, hsl(${hue}deg, 0%, 50%), hsl(${hue}deg, 100%, 50%))`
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
                    this.hue = hue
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
                    this.increaseSaturation()
                    handled = true
                    break
                case 'ArrowUp':
                    this.increaseLightness()
                    handled = true
                    break
                case 'ArrowLeft':
                    this.decreaseSaturation()
                    handled = true
                    break
                case 'ArrowDown':
                    this.decreaseLightness()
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
                const saturation =
                    (mouseX - this.clientOffset.cx) /
                        (this.clientOffset.width - this.thickness * 2) +
                    0.5
                const lightness =
                    (mouseY - this.clientOffset.cy) /
                        (this.clientOffset.height - this.thickness * 2) +
                    0.5

                this.saturation = Math.round(Math.min(1, Math.max(0, saturation)) * 1000) / 1000
                this.lightness = 1 - Math.round(Math.min(1, Math.max(0, lightness)) * 1000) / 1000
            } else {
                this.hue = Math.round((angle / Math.PI) * 180 + 90 + 360) % 360
            }
            this.emitColor()
        },
        emitColor() {
            const { hue, saturation, lightness } = this
            this.$emit('input', Color.fromHSL(hue, saturation, lightness))
            window.clearTimeout(this.debounce)
        },
    },
    mounted() {
        // already unmounting: rendered and removed in the same flush (#4402)
        if (isUnmounting(this)) return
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
