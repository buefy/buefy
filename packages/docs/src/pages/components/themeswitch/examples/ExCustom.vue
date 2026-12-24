<template>
    <section>
        <b-theme-switch
            label="Farbschema"
            light-label="Hell"
            dark-label="Dunkel"
            system-label="Wie das System"
            light-icon="lightbulb-on"
            dark-icon="weather-night"
            system-icon="laptop" />
    </section>
</template>

<script setup lang="ts">
import { BThemeSwitch } from 'buefy'
</script>
