<template>
    <section>
        <b-field label="Small">
            <b-slider aria-label="Small" size="is-small" :model-value="20"> </b-slider>
        </b-field>

        <b-field label="Default">
            <b-slider aria-label="Default" :model-value="20"> </b-slider>
        </b-field>

        <b-field label="Medium">
            <b-slider aria-label="Medium" size="is-medium" :model-value="20"> </b-slider>
        </b-field>

        <b-field label="Large">
            <b-slider aria-label="Large" size="is-large" :model-value="20"> </b-slider>
        </b-field>
    </section>
</template>

<script setup lang="ts">
import { BField, BSlider } from 'buefy'
</script>
