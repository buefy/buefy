<template>
    <section>
        <b-field>
            <b-theme-switch size="is-small" type="is-link" />
        </b-field>
        <b-field>
            <b-theme-switch />
        </b-field>
        <b-field>
            <b-theme-switch size="is-medium" type="is-info" />
        </b-field>
        <b-field>
            <b-theme-switch size="is-large" type="is-success" />
        </b-field>
        <b-field>
            <b-theme-switch variant="buttons" size="is-small" type="is-info" />
        </b-field>
        <b-field>
            <b-theme-switch variant="toggle" size="is-medium" type="is-success" />
        </b-field>
        <b-field>
            <b-theme-switch disabled />
        </b-field>
    </section>
</template>

<script setup lang="ts">
import { BField, BThemeSwitch } from 'buefy'
</script>
