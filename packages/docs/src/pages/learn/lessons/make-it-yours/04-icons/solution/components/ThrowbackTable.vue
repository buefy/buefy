<script setup lang="ts">
import { BButton, BTable, BTableColumn, BTooltip } from 'buefy'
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
            <b-tooltip
                :label="`Delete ${row.title}`"
                position="is-left"
                :triggers="['hover', 'focus']">
                <b-button
                    size="is-small"
                    icon-left="delete"
                    :aria-label="`Delete ${row.title}`"
                    @click="$emit('delete', row.id)" />
            </b-tooltip>
        </b-table-column>
    </b-table>
</template>
