<template>
    <section>
        <b-theme-switcher variant="dropdown" :themes="themes" />
    </section>
</template>

<script setup lang="ts">
import { BThemeSwitcher } from 'buefy'

const themes = [
    'light',
    'dark',
    { value: 'ocean', label: 'Ocean', icon: 'waves' },
    { value: 'night', label: 'Night', icon: 'star' },
    'system',
]
</script>
