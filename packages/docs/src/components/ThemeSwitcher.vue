<template>
    <b-theme-switcher
        class="theme-switcher"
        variant="dropdown"
        position="is-bottom-left"
        :themes="siteThemes"
        @update:model-value="onThemeChange" />
</template>

<script setup lang="ts">
import { BThemeSwitcher } from 'buefy'

import { siteThemes, useTheme } from '@/composables/useTheme'

const { onThemeChange } = useTheme()
</script>

<style scoped>
/* The desktop navbar has only room for the icon. The button keeps its accessible name. */
@media (min-width: 1024px) {
    .theme-switcher :deep(.dropdown-trigger .button > span > span:not(.icon)) {
        display: none;
    }
}
</style>
