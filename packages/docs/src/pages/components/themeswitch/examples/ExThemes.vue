<template>
    <section>
        <b-theme-switch variant="dropdown" :themes="themes" storage-key="" />
    </section>
</template>

<script setup lang="ts">
import { BThemeSwitch } from 'buefy'

const themes = [
    'light',
    'dark',
    { value: 'ocean', label: 'Ocean', icon: 'waves' },
    { value: 'night', label: 'Night', icon: 'star' },
    'system',
]
</script>
