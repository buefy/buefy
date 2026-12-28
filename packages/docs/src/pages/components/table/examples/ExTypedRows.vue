<template>
    <section>
        <b-table :data="users" hoverable @click="(row: User) => (clicked = row.name)">
            <b-table-column v-slot="{ row }: { row: User }" field="name" label="Name">
                {{ row.name }}
            </b-table-column>

            <b-table-column v-slot="{ row }: { row: User }" field="address.city" label="City">
                {{ row.address?.city ?? 'Unknown' }}
            </b-table-column>
        </b-table>

        <p>Clicked: {{ clicked ?? 'nobody' }}</p>
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BTable, BTableColumn } from 'buefy'

interface User {
    id: number
    name: string
    address?: { city: string }
}

export default defineComponent({
    components: {
        BTable,
        BTableColumn,
    },
    data() {
        const users: User[] = [
            { id: 1, name: 'Jesse Simmons', address: { city: 'Lisbon' } },
            { id: 2, name: 'Tina Gilbert' },
        ]

        return {
            users,
            clicked: undefined as string | undefined,
        }
    },
})
</script>
