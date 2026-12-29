<script setup lang="ts">
import { nextTick, ref } from 'vue'
import { BTable, BTableColumn, BTag } from 'buefy'

import type { Throwback } from '../data'

defineProps<{ records: Throwback[] }>()

function ratingType(rating: number) {
    if (rating >= 9) return 'is-success'
    if (rating < 7) return 'is-warning'
}

const root = ref<HTMLElement>()
let lastPlace = 0

const findRows = () => [
    ...root.value!.querySelectorAll<HTMLElement>('[data-row]'),
]

function rememberPlace(event: MouseEvent) {
    const button = event.target as Node
    const place = findRows().findIndex((row) => row.contains(button))
    if (place >= 0) lastPlace = place
}

// Puts the focus on the first button of a row. If the row is gone,
// the row in its place gets it, and an empty table gets it itself.
async function focusRow(id?: number) {
    await nextTick()
    const rows = findRows()
    const row =
        rows.find((row) => row.dataset.row === String(id)) ??
        rows[Math.min(lastPlace, rows.length - 1)]
    const target = row?.querySelector('button') ?? root.value
    target?.focus()
}

defineExpose({ focusRow })
</script>

<template>
    <div
        ref="root"
        role="group"
        aria-label="Throwbacks"
        tabindex="-1"
        @click.capture="rememberPlace">
        <b-table :data="records" custom-row-key="id" :mobile-cards="false">
            <b-table-column v-slot="{ row }" field="title" label="Title">
                {{ row.title }}
            </b-table-column>
            <b-table-column
                v-slot="{ row }"
                field="year"
                label="Year"
                numeric
                sortable>
                {{ row.year }}
            </b-table-column>
            <b-table-column
                v-slot="{ row }"
                field="rating"
                label="Rating"
                numeric
                sortable>
                <b-tag :type="ratingType(row.rating)">{{ row.rating }}</b-tag>
            </b-table-column>
            <b-table-column
                v-if="$slots.actions"
                v-slot="{ row }"
                label="Actions">
                <div
                    class="buttons are-small is-flex-wrap-nowrap"
                    :data-row="row.id">
                    <slot name="actions" :row="row" />
                </div>
            </b-table-column>

            <template #empty>There are no throwbacks.</template>
        </b-table>
    </div>
</template>
