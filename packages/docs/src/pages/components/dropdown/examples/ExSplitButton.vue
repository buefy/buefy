<template>
    <section>
        <b-field>
            <p class="control">
                <b-button type="is-primary" label="Save" @click="status = 'Saved'" />
            </p>
            <div class="control">
                <!-- The button is the Tab stop, not the box around it -->
                <b-dropdown aria-role="menu" :trigger-tabindex="-1">
                    <template #trigger="{ active }">
                        <b-button
                            type="is-primary"
                            :icon-right="active ? 'menu-up' : 'menu-down'"
                            aria-label="More ways to save"
                            aria-haspopup="menu"
                            :aria-expanded="active" />
                    </template>

                    <b-dropdown-item aria-role="menuitem" @click="status = 'Saved as a draft'">
                        Save as a draft
                    </b-dropdown-item>
                    <b-dropdown-item aria-role="menuitem" @click="status = 'Saved as a copy'">
                        Save as a copy
                    </b-dropdown-item>
                </b-dropdown>
            </div>
        </b-field>
        <p role="status">{{ status }}</p>
    </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { BButton, BDropdown, BDropdownItem, BField } from 'buefy'

const status = ref('')
</script>

<style scoped>
/* A line between the two buttons. Bulma gives colored buttons no border. */
:deep(.dropdown-trigger .button) {
    border-inline-start: 1px solid currentcolor;
}
</style>
