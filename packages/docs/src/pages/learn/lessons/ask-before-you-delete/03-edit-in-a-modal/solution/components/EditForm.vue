<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { BButton, BField, BInput, BNumberinput } from 'buefy'

import type { Throwback } from '../data'

const props = defineProps<{ record: Throwback }>()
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

        <div class="buttons">
            <b-button native-type="submit" type="is-primary">Save</b-button>
            <b-button @click="emit('cancel')">Cancel</b-button>
        </div>
    </form>
</template>
