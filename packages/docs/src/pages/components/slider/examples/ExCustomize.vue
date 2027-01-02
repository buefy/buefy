<template>
    <section>
        <b-field label="Tooltip type">
            <b-slider
                aria-label="Tooltip type"
                v-model="sliderValue"
                :tooltip-type="sliderType"></b-slider>
        </b-field>

        <b-field label="Tooltip Always">
            <b-slider aria-label="Tooltip Always" tooltip-always></b-slider>
        </b-field>

        <b-field label="Hide tooltip">
            <b-slider aria-label="Hide tooltip" :tooltip="false"></b-slider>
        </b-field>

        <b-field label="Custom tooltip label">
            <b-slider
                aria-label="Custom tooltip label"
                :custom-formatter="(val) => val + '%'"></b-slider>
        </b-field>

        <b-field label="Rounded thumb">
            <b-slider aria-label="Rounded thumb" rounded></b-slider>
        </b-field>
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BField, BSlider } from 'buefy'

export default defineComponent({
    components: {
        BField,
        BSlider,
    },
    data() {
        return {
            sliderValue: 0,
        }
    },
    computed: {
        sliderType() {
            if (this.sliderValue > 25 && this.sliderValue < 75) {
                return 'is-warning'
            } else if (this.sliderValue >= 75) {
                return 'is-success'
            }
            return 'is-danger'
        },
    },
})
</script>
