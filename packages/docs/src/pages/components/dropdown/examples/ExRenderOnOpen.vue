<template>
    <section>
        <b-dropdown render-on-open aria-role="menu" @active-change="onActiveChange">
            <template #trigger>
                <b-button label="Open me" type="is-primary" icon-right="menu-down" />
            </template>

            <b-dropdown-item v-for="n in 20" :key="n" ref="items">Action {{ n }}</b-dropdown-item>
        </b-dropdown>
        <p class="mt-4">Items on the page: {{ count }}</p>
    </section>
</template>

<script>
import { nextTick } from 'vue'
import { BButton, BDropdown, BDropdownItem } from 'buefy'

export default {
    components: {
        BButton,
        BDropdown,
        BDropdownItem,
    },
    data() {
        return {
            count: 0,
        }
    },
    methods: {
        async onActiveChange() {
            // the items are rendered with the next update
            await nextTick()
            this.count = (this.$refs.items ?? []).length
        },
    },
}
</script>
