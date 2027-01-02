<script setup lang="ts">
import { BProgress } from 'buefy'
</script>

<template>
    <section>
        <b-progress
            aria-label="Upload"
            :rounded="false"
            :value="40"
            type="is-success"
            show-value></b-progress>

        <b-progress
            aria-label="Upload"
            :rounded="false"
            :value="80"
            type="is-success"
            show-value
            format="percent"></b-progress>
    </section>
</template>
