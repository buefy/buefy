<script setup lang="ts">
import { BProgress } from 'buefy'
</script>

<template>
    <section>
        <b-progress aria-label="Upload" :value="20" show-value></b-progress>

        <b-progress aria-label="Upload" type="is-danger" :value="40" show-value></b-progress>

        <b-progress aria-label="Upload" type="is-success" :value="60" show-value></b-progress>

        <b-progress aria-label="Upload" type="is-info" :value="80" show-value></b-progress>

        <b-progress aria-label="Upload" type="is-warning" :value="100" show-value></b-progress>
    </section>
</template>
