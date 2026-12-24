<template>
    <section>
        <b-field grouped group-multiline>
            <b-dropdown position="is-auto-right">
                <template #trigger>
                    <b-button label="is-auto-right" type="is-primary" icon-right="menu-down" />
                </template>

                <b-dropdown-item v-for="n in 5" :key="n">Item {{ n }}</b-dropdown-item>
            </b-dropdown>

            <b-dropdown position="is-auto-left">
                <template #trigger>
                    <b-button label="is-auto-left" type="is-primary" icon-right="menu-down" />
                </template>

                <b-dropdown-item v-for="n in 5" :key="n">Item {{ n }}</b-dropdown-item>
            </b-dropdown>
        </b-field>
    </section>
</template>

<script>
import { BButton, BDropdown, BDropdownItem, BField } from 'buefy'

export default {
    components: {
        BButton,
        BDropdown,
        BDropdownItem,
        BField,
    },
}
</script>
