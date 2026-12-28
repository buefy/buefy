<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { BButton, BField, BSelect } from 'buefy'
import TextField from './TextField.vue'
import type { Member } from '../data'

type NewMember = Pick<Member, 'name' | 'email' | 'role'>

const emit = defineEmits<{
    (event: 'save', member: NewMember): void
    (event: 'cancel'): void
}>()

const member = reactive<NewMember>({ name: '', email: '', role: 'Host' })

const nameField = ref<InstanceType<typeof TextField>>()
onMounted(() => nameField.value?.focus())
</script>

<template>
    <form class="box" @submit.prevent="emit('save', { ...member })">
        <h2 class="title is-4">Add to the crew</h2>

        <TextField
            ref="nameField"
            v-model="member.name"
            label="Name (required)"
            autocomplete="off"
            required />
        <TextField
            v-model="member.email"
            label="Email (required)"
            type="email"
            autocomplete="off"
            required />
        <b-field label="Role">
            <b-select v-model="member.role">
                <option>Host</option>
                <option>Producer</option>
                <option>Engineer</option>
            </b-select>
        </b-field>

        <div class="buttons mt-5">
            <b-button native-type="submit" type="is-link">Save</b-button>
            <b-button @click="emit('cancel')">Cancel</b-button>
        </div>
    </form>
</template>
