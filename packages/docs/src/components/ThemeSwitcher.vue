<template>
    <b-theme-switcher
        class="theme-switcher"
        icon-pack="fas"
        :themes="siteThemes"
        @update:model-value="onThemeChange" />
</template>

<script setup lang="ts">
import { BThemeSwitcher } from 'buefy'

import { siteThemes, useTheme } from '@/composables/useTheme'

const { onThemeChange } = useTheme()
</script>

<style scoped>
/* The full size doesn't fit next to the links in the narrowest desktop navbar */
@media (min-width: 1024px) and (max-width: 1099px) {
    .theme-switcher {
        --bulma-theme-switcher-option-size: 1.625em;
    }
}
</style>
