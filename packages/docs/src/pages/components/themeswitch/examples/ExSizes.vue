<template>
    <section>
        <b-field>
            <b-theme-switch size="is-small" />
        </b-field>
        <b-field>
            <b-theme-switch />
        </b-field>
        <b-field>
            <b-theme-switch size="is-medium" />
        </b-field>
        <b-field>
            <b-theme-switch size="is-large" />
        </b-field>
        <b-field>
            <b-theme-switch disabled />
        </b-field>
    </section>
</template>

<script setup lang="ts">
import { BField, BThemeSwitch } from 'buefy'
</script>
