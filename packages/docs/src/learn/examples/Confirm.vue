<script setup lang="ts">
import { ref } from 'vue'
import { BButton, useDialog, useToast } from 'buefy'

const dialog = useDialog()
const toast = useToast()
const files = ref(['notes.txt', 'photo.jpg', 'budget.xlsx'])

function askToDelete(file: string) {
    dialog.confirm({
        title: 'Delete the file',
        message: [`Do you want to delete ${file}?`],
        confirmText: 'Delete',
        type: 'is-danger',
        onConfirm: () => {
            files.value = files.value.filter((name) => name !== file)
            toast.open('The file is deleted.')
        },
    })
}
</script>

<template>
    <section class="section">
        <h1 class="title">Files</h1>

        <div v-for="file in files" :key="file" class="level is-mobile">
            <span>{{ file }}</span>
            <b-button
                icon-left="delete"
                :aria-label="`Delete ${file}`"
                @click="askToDelete(file)" />
        </div>
        <p v-if="!files.length">No files left.</p>
    </section>
</template>
