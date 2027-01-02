<script setup lang="ts">
import { BProgress } from 'buefy'
</script>

<template>
    <section>
        <b-progress aria-label="Upload" :value="75" size="is-medium" show-value>
            Custom display with <span style="color: red">HTML</span>
        </b-progress>
        <b-progress aria-label="Upload" :value="75" size="is-medium" show-value>
            75 / 100
        </b-progress>
        <b-progress aria-label="Upload" :value="75" size="is-medium" show-value>
            3 out of 4
        </b-progress>
    </section>
</template>
