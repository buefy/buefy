<template>
    <section class="is-flex is-flex-direction-row is-flex-wrap-wrap">
        <b-dropdown aria-role="menu">
            <template #trigger="{ active }">
                <b-button
                    label="Click me!"
                    type="is-primary"
                    :icon-right="active ? 'menu-up' : 'menu-down'" />
            </template>

            <b-dropdown-item aria-role="menuitem">Action</b-dropdown-item>
            <b-dropdown-item aria-role="menuitem">Another action</b-dropdown-item>
            <b-dropdown-item aria-role="menuitem">Something else</b-dropdown-item>
        </b-dropdown>

        <b-dropdown :triggers="['hover']" aria-role="menu">
            <template #trigger>
                <b-button label="Hover me!" type="is-info" icon-right="menu-down" />
            </template>

            <b-dropdown-item aria-role="menuitem">Action</b-dropdown-item>
            <b-dropdown-item aria-role="menuitem">Another action</b-dropdown-item>
            <b-dropdown-item aria-role="menuitem">Something else</b-dropdown-item>
        </b-dropdown>

        <b-dropdown disabled aria-role="menu">
            <template #trigger>
                <b-button label="Disabled" icon-right="menu-down" />
            </template>

            <b-dropdown-item aria-role="menuitem">Action</b-dropdown-item>
            <b-dropdown-item aria-role="menuitem">Another action</b-dropdown-item>
            <b-dropdown-item aria-role="menuitem">Something else</b-dropdown-item>
        </b-dropdown>

        <b-dropdown aria-role="menu">
            <template #trigger>
                <p class="tag is-success" role="button">Custom trigger</p>
            </template>

            <b-dropdown-item aria-role="menuitem">Action</b-dropdown-item>
            <b-dropdown-item aria-role="menuitem">Another action</b-dropdown-item>
            <b-dropdown-item aria-role="menuitem">Something else</b-dropdown-item>
        </b-dropdown>

        <b-dropdown :triggers="['contextmenu']" aria-role="menu">
            <template #trigger>
                <b-button type="is-link" label="Right click" />
            </template>

            <b-dropdown-item aria-role="menuitem">Action</b-dropdown-item>
            <b-dropdown-item aria-role="menuitem">Another action</b-dropdown-item>
            <b-dropdown-item aria-role="menuitem">Something else</b-dropdown-item>
        </b-dropdown>
    </section>
</template>

<script setup lang="ts">
import { BButton, BDropdown, BDropdownItem } from 'buefy'
</script>

<style scoped>
.tag {
    cursor: pointer;
}
</style>
