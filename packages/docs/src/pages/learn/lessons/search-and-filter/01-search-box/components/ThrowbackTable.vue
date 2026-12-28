<script setup lang="ts">
import { ref, watch } from 'vue'
import { BTable, BTableColumn } from 'buefy'

import type { Throwback } from '../data'

const props = defineProps<{ records: Throwback[] }>()

// Other records start on their first page, wherever people were before.
const page = ref(1)
watch(
    () => props.records,
    () => (page.value = 1),
)

const dateFormat = new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeZone: 'UTC',
})
</script>

<template>
    <b-table
        v-model:current-page="page"
        :data="records"
        :mobile-cards="false"
        default-sort="released"
        paginated
        :per-page="10"
        aria-pagination-label="Pages of the table"
        aria-previous-label="Previous page"
        aria-next-label="Next page"
        aria-page-label="Page">
        <b-table-column v-slot="{ row }" field="title" label="Title">
            {{ row.title }}
        </b-table-column>
        <b-table-column
            v-slot="{ row }"
            field="maintainer"
            label="Maintainer"
            sortable>
            {{ row.maintainer }}
        </b-table-column>
        <b-table-column
            v-slot="{ row }"
            field="released"
            label="Released"
            sortable>
            {{ dateFormat.format(new Date(row.released)) }}
        </b-table-column>

        <template #empty>No throwback matches your filters.</template>
    </b-table>
</template>
