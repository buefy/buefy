<template>
    <section>
        <b-field>
            <b-theme-switcher size="is-small" type="is-link" />
        </b-field>
        <b-field>
            <b-theme-switcher />
        </b-field>
        <b-field>
            <b-theme-switcher size="is-medium" type="is-info" />
        </b-field>
        <b-field>
            <b-theme-switcher size="is-large" type="is-success" />
        </b-field>
        <b-field>
            <b-theme-switcher variant="buttons" size="is-small" type="is-info" />
        </b-field>
        <b-field>
            <b-theme-switcher variant="toggle" size="is-medium" type="is-success" />
        </b-field>
        <b-field>
            <b-theme-switcher disabled />
        </b-field>
    </section>
</template>

<script setup lang="ts">
import { BField, BThemeSwitcher } from 'buefy'
</script>
