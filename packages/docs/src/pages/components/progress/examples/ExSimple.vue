<script setup lang="ts">
import { BProgress } from 'buefy'
</script>

<template>
    <section>
        <b-progress aria-label="Upload"></b-progress>

        <b-progress aria-label="Upload" :value="20"></b-progress>

        <b-progress aria-label="Upload" :value="40" show-value></b-progress>

        <b-progress aria-label="Upload" :value="80" show-value format="percent"></b-progress>
    </section>
</template>
