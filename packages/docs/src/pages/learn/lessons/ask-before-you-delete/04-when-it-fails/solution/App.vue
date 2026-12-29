<script setup lang="ts">
import { computed, h, nextTick, ref } from 'vue'
import { BButton, BModal, useSnackbar } from 'buefy'

import EditForm from './components/EditForm.vue'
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

const edited = ref<Throwback>()
const isEditing = ref(false)
const isSaving = ref(false)
const hasFailed = ref(false)

function edit(row: Throwback) {
    edited.value = row
    hasFailed.value = false
    isEditing.value = true
}

let tries = 0

// Stands in for your server. It fails every second time.
async function sendToServer() {
    await new Promise((resolve) => setTimeout(resolve, 1000))
    tries += 1
    if (tries % 2 === 0) {
        throw new Error('The server sent an error')
    }
}

async function save(changes: Partial<Throwback>) {
    if (isSaving.value) return

    isSaving.value = true
    hasFailed.value = false
    try {
        await sendToServer()
        records.value = records.value.map((record) =>
            record.id === edited.value?.id ? { ...record, ...changes } : record,
        )
        isEditing.value = false
    } catch {
        hasFailed.value = true
    }
    isSaving.value = false
}
</script>

<template>
    <section class="section">
        <h1 class="title">Throwbacks</h1>

        <throwback-table ref="table" :records="shown">
            <template #actions="{ row }">
                <b-button
                    icon-left="pencil"
                    :aria-label="`Edit ${row.title}`"
                    @click="edit(row)" />
                <b-button
                    icon-left="delete"
                    :aria-label="`Delete ${row.title}`"
                    @click="remove(row)" />
            </template>
        </throwback-table>

        <b-modal
            v-model="isEditing"
            :width="480"
            :auto-focus="false"
            :can-cancel="!isSaving"
            aria-role="dialog"
            aria-modal
            aria-label="Edit the throwback"
            close-button-aria-label="Close"
            @after-leave="table?.focusRow(edited?.id)">
            <edit-form
                v-if="edited"
                :record="edited"
                :is-saving="isSaving"
                :has-failed="hasFailed"
                @save="save"
                @cancel="isEditing = false" />
        </b-modal>
    </section>
</template>
