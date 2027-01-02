<template>
    <div
        :class="buefyClass('colorpicker.alpha', 'b-colorpicker-alpha-slider')"
        :style="style"
        @click="clickAlpha"
        @keydown="alphaKeyPress"
        @mousedown="startMouseCapture"
        @touchstart.prevent="startMouseCapture">
        <div
            ref="alphaCursor"
            role="slider"
            :class="buefyClass('colorpicker.alpha-thumb', 'alpha-range-thumb')"
            tabindex="0"
            :aria-label="buefyTexts.transparency"
            aria-valuemin="0"
            :aria-valuenow="percent"
            aria-valuemax="100"
            :style="{ left: `${percent}%` }">
            <b-tooltip :label="`${percent}%`" :always="captureMouse" position="is-top">
                &nbsp;
            </b-tooltip>
        </div>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import { getConfig } from '../../utils/appConfig'
import { buefyClass } from '../../utils/cssAdapter'
import { textsOf, colorpickerTexts } from '../../utils/texts'
import type { BuefyTexts } from '../../utils/texts'
import Color from '../../utils/color'
import BTooltip from '../tooltip/Tooltip.vue'
import { isUnmounting, markUnmounting } from '../../utils/unmountGuard'

export default defineComponent({
    name: 'BColorpickerAlphaSlider',
    components: {
        BTooltip,
    },
    inject: {
        // for the `cssAdapter` option
        $colorpicker: { default: false },
    },
    props: {
        value: {
            type: Number,
            validator: (value: number) => value >= 0 && value < 256,
        },
        color: [String, Object],
    },
    emits: {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        input: (_value: number) => true,
    },
    data() {
        const color = Color.parse(this.color)

        color.alpha = 0
        return {
            startColor: color.toString('hex'),
            endColor: color.toString('hexa'),
            percent: Math.round((1 - this.value! / 255) * 100),
            captureMouse: false,
            clientOffset: {
                cx: -1,
                cy: -1,
                width: 0,
                height: 0,
            },
        }
    },
    computed: {
        buefyTexts(): BuefyTexts['colorpicker'] {
            return textsOf(getConfig(this.$.appContext), 'colorpicker', colorpickerTexts)
        },
        style() {
            return {
                backgroundImage: `linear-gradient(90deg, ${this.startColor} 0%, ${this.endColor} 100%),
                    linear-gradient(45deg, #c7c7c7 25%, transparent 25%, transparent 75%, #c7c7c7 75%, #c7c7c7),
                    linear-gradient(45deg, #c7c7c7 25%, transparent 25%, transparent 75%, #c7c7c7 75%, #c7c7c7)`,
                backgroundSize: '100% 100%, 1em 1em, 1em 1em',
                backgroundPosition: '0 0, .5em .5em, 0 0',
            }
        },
    },
    watch: {
        value(newValue, oldValue) {
            if (newValue !== oldValue) {
                this.percent = Math.round((1 - newValue / 255) * 100)
            }
        },
        color(newColor) {
            const color = Color.parse(newColor)

            color.alpha = 0
            this.startColor = color.toString('hex')
            this.endColor = color.toString('hexa')
        },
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
    },
    methods: {
        buefyClass,
        increaseAlpha(value = 1) {
            this.percent = Math.max(0, Math.min(100, this.percent + value))
        },
        decreaseAlpha(value = 1) {
            this.increaseAlpha(-value)
        },
        alphaKeyPress(event: KeyboardEvent) {
            let handled = false
            switch (event.key) {
                case 'ArrowRight':
                case 'ArrowUp':
                    this.increaseAlpha()
                    handled = true
                    break
                case 'ArrowLeft':
                case 'ArrowDown':
                    this.decreaseAlpha()
                    handled = true
                    break
                case 'Home':
                    this.decreaseAlpha(this.percent)
                    handled = true
                    break
                case 'End':
                    this.increaseAlpha(100 - this.percent)
                    handled = true
                    break
                case 'PageUp':
                    this.increaseAlpha(10 - (this.percent % 10))
                    handled = true
                    break
                case 'PageDown':
                    this.decreaseAlpha(this.percent % 10 || 10)
                    handled = true
                    break
            }
            if (handled) {
                event.preventDefault()
                event.stopPropagation()
                this.emitAlpha()
            }
        },
        clickAlpha(event: MouseEvent) {
            this.startMouseCapture(event)
            this.trackMouse(event)
            this.stopMouseCapture(event)
            ;(this.$refs.alphaCursor as HTMLElement).focus()
        },
        startMouseCapture(event: Event) {
            event.stopPropagation()

            this.captureMouse = true
        },
        trackMouse(event: MouseEvent | TouchEvent) {
            if (this.captureMouse === false) {
                return
            }
            event.preventDefault()
            event.stopPropagation()

            let mouseX: number
            const touches = (event as TouchEvent).touches
            if (typeof touches !== 'undefined' && touches.length) {
                ;[mouseX] = [touches[0].clientX]
            } else {
                ;[mouseX] = [(event as MouseEvent).clientX]
            }

            const ratio = 0.5 + (this.clientOffset.cx - mouseX) / this.clientOffset.width
            this.percent = Math.round(100 - Math.max(0, Math.min(1, ratio)) * 100)
            this.emitAlpha()
        },
        stopMouseCapture(event: Event) {
            if (this.captureMouse !== false) {
                event.preventDefault()
                event.stopPropagation()
                ;(this.$refs.alphaCursor as HTMLElement).focus()
            }
            this.captureMouse = false
        },
        emitAlpha() {
            this.$emit('input', (1 - this.percent / 100) * 255)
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
    },
})
</script>
