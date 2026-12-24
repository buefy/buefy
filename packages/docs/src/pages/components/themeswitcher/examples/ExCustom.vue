<template>
    <section>
        <b-theme-switcher variant="buttons" label="Tema" :themes="themes" />
    </section>
</template>

<script setup lang="ts">
import { BThemeSwitcher } from 'buefy'

const themes = [
    { value: 'light', label: 'Claro', icon: 'lightbulb-on' },
    { value: 'dark', label: 'Oscuro', icon: 'weather-night' },
    { value: 'system', label: 'Igual que el sistema', icon: 'laptop' },
]
</script>
