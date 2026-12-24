<template>
    <section>
        <b-theme-switch variant="buttons" label="Farbschema" :themes="themes" />
    </section>
</template>

<script setup lang="ts">
import { BThemeSwitch } from 'buefy'

const themes = [
    { value: 'light', label: 'Hell', icon: 'lightbulb-on' },
    { value: 'dark', label: 'Dunkel', icon: 'weather-night' },
    { value: 'system', label: 'Wie das System', icon: 'laptop' },
]
</script>
