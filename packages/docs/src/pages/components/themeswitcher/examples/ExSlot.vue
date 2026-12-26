<template>
    <section>
        <b-theme-switcher v-slot="{ theme, setTheme, themes }" label="Select a theme">
            <b-select
                :model-value="theme"
                aria-label="Theme"
                icon="palette"
                @update:model-value="setTheme">
                <option v-for="{ value, label } in themes" :key="value" :value="value">
                    {{ label }}
                </option>
            </b-select>
        </b-theme-switcher>
    </section>
</template>

<script setup lang="ts">
import { BSelect, BThemeSwitcher } from 'buefy'
</script>
