<template>
    <section>
        <b-field>
            <b-theme-switcher icon-pack="fas" :themes="themes" />
        </b-field>
        <b-field>
            <b-theme-switcher variant="buttons" icon-pack="fas" :themes="themes" />
        </b-field>
    </section>
</template>

<script setup lang="ts">
import { BField, BThemeSwitcher } from 'buefy'

const themes = [
    { value: 'light', icon: 'sun' },
    { value: 'dark', icon: 'moon' },
    { value: 'ocean', label: 'Ocean', icon: 'water' },
    // A single icon can come from another pack
    { value: 'night', label: 'Night', icon: 'star', iconPack: 'far' },
    { value: 'system', icon: 'desktop' },
]
</script>
