<template>
    <section>
        <b-dropdown v-model="selected" aria-role="listbox" aria-label="Fruit">
            <template #trigger>
                <b-button :label="selected" type="is-primary" icon-right="menu-down" />
            </template>

            <b-dropdown-item value="Apple"> Apple </b-dropdown-item>
            <b-dropdown-item value="Banana"> Banana </b-dropdown-item>
            <b-dropdown-item value="Cherry"> Cherry </b-dropdown-item>
        </b-dropdown>
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BButton, BDropdown, BDropdownItem } from 'buefy'

export default defineComponent({
    components: {
        BButton,
        BDropdown,
        BDropdownItem,
    },
    data() {
        return {
            selected: 'Apple',
        }
    },
})
</script>
