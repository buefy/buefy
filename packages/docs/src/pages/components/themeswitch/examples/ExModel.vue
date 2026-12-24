<template>
    <section>
        <b-field>
            <b-theme-switch v-model="theme" />
        </b-field>
        <p>
            Selected: <strong>{{ theme }}</strong>
        </p>
    </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { BField, BThemeSwitch } from 'buefy'

const theme = ref<'light' | 'dark' | 'system'>('system')
</script>
