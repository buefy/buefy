<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import AppButton from './components/AppButton.vue'
import TextField from './components/TextField.vue'

const form = reactive({ name: '', email: '' })
const message = ref('')

const nameError = computed(() =>
    form.name === 'noor' ? 'This name is taken.' : '',
)

function save() {
    if (nameError.value) {
        message.value = 'Not saved. Please check the name.'
        return
    }
    // Your request to the server goes here
    message.value = 'Saved.'
}

function clear() {
    form.name = ''
    form.email = ''
    message.value = ''
}

function deleteAccount() {
    message.value = 'Account deleted.'
}
</script>

<template>
    <section class="section">
        <h1 class="title">Account</h1>

        <form @submit.prevent="save">
            <TextField
                v-model="form.name"
                label="Name"
                autocomplete="name"
                :error="nameError">
                <template #help>Shown on your profile.</template>
            </TextField>

            <TextField
                v-model="form.email"
                label="Email (required)"
                type="email"
                autocomplete="email"
                placeholder="you@example.com"
                required />

            <div class="buttons mt-5">
                <AppButton native-type="submit" icon-left="check">
                    Save
                </AppButton>
                <AppButton kind="quiet" @click="clear">Clear</AppButton>
                <AppButton kind="danger" @click="deleteAccount">
                    Delete account
                </AppButton>
            </div>
        </form>

        <p class="my-4" role="status">{{ message }}</p>

        <h2 class="subtitle">Form data</h2>
        <pre>{{ form }}</pre>
    </section>
</template>
