<script setup lang="ts">
import { computed, h, nextTick, ref } from 'vue'
import { BButton, useSnackbar } from 'buefy'

import ThrowbackTable from './components/ThrowbackTable.vue'
import { throwbacks } from './data'
import type { Throwback } from './data'

const records = ref(throwbacks)
const table = ref<InstanceType<typeof ThrowbackTable>>()
const snackbar = useSnackbar()

const deleted = ref<number[]>([])
const shown = computed(() =>
    records.value.filter(({ id }) => !deleted.value.includes(id)),
)

async function remove(row: Throwback) {
    deleted.value.push(row.id)

    let undo: HTMLElement | null = null
    snackbar.open({
        message: h('div', { class: 'text' }, `Deleted “${row.title}”`),
        actionText: 'Undo',
        duration: 10000,
        queue: false,
        onAction: () => {
            deleted.value = deleted.value.filter((id) => id !== row.id)
        },
        onClose: () => {
            if (document.activeElement !== undo) return
            table.value?.focusRow(row.id)
        },
    })

    await nextTick()
    undo = document.querySelector('.snackbar .action button')
    undo?.focus()
}
</script>

<template>
    <section class="section">
        <h1 class="title">Throwbacks</h1>

        <throwback-table ref="table" :records="shown">
            <template #actions="{ row }">
                <b-button
                    icon-left="delete"
                    :aria-label="`Delete ${row.title}`"
                    @click="remove(row)" />
            </template>
        </throwback-table>
    </section>
</template>
