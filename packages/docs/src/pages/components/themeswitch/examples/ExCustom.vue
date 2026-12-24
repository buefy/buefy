<template>
    <section>
        <b-theme-switch variant="buttons" label="Tema" :themes="themes" />
    </section>
</template>

<script setup lang="ts">
import { BThemeSwitch } from 'buefy'

const themes = [
    { value: 'light', label: 'Claro', icon: 'lightbulb-on' },
    { value: 'dark', label: 'Oscuro', icon: 'weather-night' },
    { value: 'system', label: 'Igual que el sistema', icon: 'laptop' },
]
</script>
