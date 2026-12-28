<script setup lang="ts">
import { BButton, BTable, BTableColumn } from 'buefy'
import type { Throwback } from '../data'

defineProps<{ records: Throwback[] }>()
defineEmits<{ (event: 'delete', id: number): void }>()
</script>

<template>
    <b-table :data="records">
        <b-table-column v-slot="{ row }" label="Title">
            {{ row.title }}
        </b-table-column>
        <b-table-column v-slot="{ row }" label="Year" numeric>
            {{ row.year }}
        </b-table-column>
        <b-table-column v-slot="{ row }" label="Rating" numeric>
            {{ row.rating }}
        </b-table-column>
        <b-table-column v-slot="{ row }" label="Delete">
            <b-button size="is-small" @click="$emit('delete', row.id)">
                Delete
            </b-button>
        </b-table-column>
    </b-table>
</template>
