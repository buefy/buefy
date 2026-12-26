<template>
    <section>
        <b-field>
            <b-theme-switcher v-model="theme" />
        </b-field>
        <p>
            Selected: <strong>{{ theme }}</strong>
        </p>
    </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { BField, BThemeSwitcher } from 'buefy'

const theme = ref('system')
</script>
