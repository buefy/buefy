<template>
    <section>
        <b-field grouped>
            <b-input v-model="value" type="number" aria-label="Value"></b-input>
        </b-field>
        <b-field>
            <b-slider v-model="value" aria-label="Value" lazy></b-slider>
        </b-field>
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BField, BInput, BSlider } from 'buefy'

export default defineComponent({
    components: {
        BField,
        BInput,
        BSlider,
    },
    data() {
        return {
            value: 20,
        }
    },
})
</script>
