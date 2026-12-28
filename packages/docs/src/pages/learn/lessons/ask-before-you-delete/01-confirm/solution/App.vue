<script setup lang="ts">
import { ref } from 'vue'
import { BButton, useDialog } from 'buefy'

import ThrowbackTable from './components/ThrowbackTable.vue'
import { throwbacks } from './data'
import type { Throwback } from './data'

const records = ref(throwbacks)
const table = ref<InstanceType<typeof ThrowbackTable>>()
const dialog = useDialog()

function askToDelete(row: Throwback) {
    dialog.confirm({
        title: 'Delete this throwback?',
        message: [`“${row.title}” will be gone for good.`],
        type: 'is-danger',
        confirmText: 'Delete',
        cancelText: 'Keep',
        focusOn: 'cancel',
        ariaRole: 'alertdialog',
        ariaModal: true,
        onConfirm: () => {
            remove(row)
            table.value?.focusRow(row.id)
        },
        onCancel: () => table.value?.focusRow(row.id),
    })
}

function remove(row: Throwback) {
    records.value = records.value.filter(({ id }) => id !== row.id)
}
</script>

<template>
    <section class="section">
        <h1 class="title">Throwbacks</h1>

        <throwback-table ref="table" :records="records">
            <template #actions="{ row }">
                <b-button
                    icon-left="delete"
                    :aria-label="`Delete ${row.title}`"
                    @click="askToDelete(row)" />
            </template>
        </throwback-table>
    </section>
</template>
