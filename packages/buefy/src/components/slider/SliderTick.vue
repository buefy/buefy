<template>
    <div :class="tickPartClass" :style="getTickStyle(position)">
        <span v-if="$slots.default" :class="buefyClass('slider.tick-label', 'b-slider-tick-label')">
            <slot />
        </span>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import { buefyClass } from '../../utils/cssAdapter'
import type { CssClasses } from '../../utils/cssAdapter'
import type { ISlider } from './types'

export default defineComponent({
    name: 'BSliderTick',
    props: {
        value: {
            type: Number,
            default: 0,
        },
    },
    computed: {
        parent() {
            return this.$parent as unknown as ISlider
        },
        position() {
            const pos = ((this.value - this.parent.min) / (this.parent.max - this.parent.min)) * 100
            return pos >= 0 && pos <= 100 ? pos : 0
        },
        tickPartClass(): CssClasses {
            const classes = ['b-slider-tick', { 'is-tick-hidden': this.hidden }]
            return this.buefyClass('slider.tick', classes)
        },
        hidden() {
            return this.value === this.parent.min || this.value === this.parent.max
        },
    },
    methods: {
        buefyClass,
        getTickStyle(position: number) {
            // the styles use the variable in right-to-left pages
            return { left: position + '%', '--b-slider-start': position + '%' }
        },
    },
    created() {
        if (!this.parent.$data._isSlider) {
            throw new Error('You should wrap bSliderTick on a bSlider')
        }
    },
})
</script>
