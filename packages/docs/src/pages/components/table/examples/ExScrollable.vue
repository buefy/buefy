<template>
    <section>
        <b-table :data="orders" scrollable :mobile-cards="false">
            <b-table-column v-slot="{ row }" field="id" label="Order">{{ row.id }}</b-table-column>

            <b-table-column label="Actions">
                <b-dropdown append-to-body aria-role="menu">
                    <template #trigger>
                        <b-button label="Actions" size="is-small" />
                    </template>
                    <b-dropdown-item aria-role="menuitem">Send again</b-dropdown-item>
                    <b-dropdown-item aria-role="menuitem">Cancel</b-dropdown-item>
                </b-dropdown>
            </b-table-column>

            <b-table-column
                v-for="month in months"
                :key="month"
                v-slot="{ row }"
                :label="month"
                numeric>
                {{ row.amount }}
            </b-table-column>
        </b-table>
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BButton, BDropdown, BDropdownItem, BTable, BTableColumn } from 'buefy'

export default defineComponent({
    components: {
        BButton,
        BDropdown,
        BDropdownItem,
        BTable,
        BTableColumn,
    },
    data() {
        return {
            months: [
                'January',
                'February',
                'March',
                'April',
                'May',
                'June',
                'July',
                'August',
                'September',
                'October',
                'November',
                'December',
            ],
            orders: [
                { id: 'A-1001', amount: 120 },
                { id: 'A-1002', amount: 85 },
                { id: 'A-1003', amount: 240 },
            ],
        }
    },
})
</script>
