<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { BButton, BField, BInput, BMessage, BNumberinput } from 'buefy'

import type { Throwback } from '../data'

const props = defineProps<{
    record: Throwback
    isSaving: boolean
    hasFailed: boolean
}>()
const emit = defineEmits<{
    save: [changes: { title: string; year: number }]
    cancel: []
}>()

const title = ref(props.record.title)
const year = ref(props.record.year)

const titleInput = ref<InstanceType<typeof BInput>>()
onMounted(() => titleInput.value?.focus())
</script>

<template>
    <form class="box" @submit.prevent="emit('save', { title, year })">
        <h2 class="title is-4">Edit the throwback</h2>

        <b-field label="Title">
            <b-input ref="titleInput" v-model="title" required />
        </b-field>
        <b-field label="Year">
            <b-numberinput
                v-model="year"
                required
                aria-minus-label="One year earlier"
                aria-plus-label="One year later" />
        </b-field>

        <b-message v-if="hasFailed" type="is-danger">
            <p role="alert">
                Your changes could not be saved. They are still here, so you can
                try again.
            </p>
        </b-message>

        <div class="buttons">
            <b-button
                native-type="submit"
                type="is-primary"
                :loading="isSaving">
                Save
            </b-button>
            <b-button :disabled="isSaving" @click="emit('cancel')">
                Cancel
            </b-button>
        </div>
        <p role="status">{{ isSaving ? 'Saving…' : '' }}</p>
    </form>
</template>
