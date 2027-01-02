<template>
    <section>
        <b-field label="Primary">
            <b-slider aria-label="Primary" type="is-primary" :model-value="20"></b-slider>
        </b-field>

        <b-field label="Success">
            <b-slider aria-label="Success" type="is-success" :model-value="20"></b-slider>
        </b-field>

        <b-field label="Error">
            <b-slider aria-label="Error" type="is-danger" :model-value="20"></b-slider>
        </b-field>

        <b-field label="Info">
            <b-slider aria-label="Info" type="is-info" :model-value="20"></b-slider>
        </b-field>

        <b-field label="Warning">
            <b-slider aria-label="Warning" type="is-warning" :model-value="20"></b-slider>
        </b-field>
    </section>
</template>

<script setup lang="ts">
import { BField, BSlider } from 'buefy'
</script>
