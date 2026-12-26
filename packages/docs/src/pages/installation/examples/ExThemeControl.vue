<template>
    <section>
        <b-theme-switcher v-slot="{ theme, setTheme, themes }" :themes="choices">
            <b-button icon-left="palette" @click="setTheme(nextOf(theme, themes))">
                Theme: {{ labelOf(theme, themes) }}
            </b-button>
        </b-theme-switcher>
    </section>
</template>

<script setup lang="ts">
import { BButton, BThemeSwitcher } from 'buefy'

type Choice = { value: string; label: string }

const choices: Choice[] = [
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
    { value: 'system', label: 'System' },
]

// A theme that this control doesn't list is shown by its name
function labelOf(theme: string, themes: Choice[]): string {
    return themes.find(({ value }) => value === theme)?.label ?? theme
}

function nextOf(theme: string, themes: Choice[]): string {
    const index = themes.findIndex(({ value }) => value === theme)
    return themes[(index + 1) % themes.length].value
}
</script>
