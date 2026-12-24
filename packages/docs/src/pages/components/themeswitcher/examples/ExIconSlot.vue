<template>
    <section>
        <b-field>
            <b-theme-switcher :themes="themes">
                <template #icon="{ value }">
                    <span :style="{ ...swatch, background: colors[value] }" />
                </template>
            </b-theme-switcher>
        </b-field>
        <b-field>
            <b-theme-switcher variant="dropdown" :themes="themes">
                <template #icon="{ value }">
                    <span :style="{ ...swatch, background: colors[value] }" />
                </template>
            </b-theme-switcher>
        </b-field>
    </section>
</template>

<script setup lang="ts">
import { BField, BThemeSwitcher } from 'buefy'

const themes = [
    'light',
    'dark',
    { value: 'ocean', label: 'Ocean' },
    { value: 'night', label: 'Night' },
    'system',
]

const colors: Record<string, string> = {
    light: '#fff',
    dark: '#14161a',
    ocean: '#086391',
    night: '#e68ae6',
    system: 'linear-gradient(135deg, #fff 50%, #14161a 50%)',
}

const swatch = {
    flex: 'none',
    width: '1em',
    height: '1em',
    border: '1px solid #888',
    borderRadius: '50%',
}
</script>
