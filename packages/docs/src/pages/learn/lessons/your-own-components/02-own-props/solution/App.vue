<script setup lang="ts">
import { reactive, ref } from 'vue'
import { BField, BInput } from 'buefy'
import AppButton from './components/AppButton.vue'

const form = reactive({ name: '', email: '' })
const message = ref('')

function save() {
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
            <b-field label="Name">
                <b-input v-model="form.name" autocomplete="name" />
            </b-field>

            <b-field label="Email (required)">
                <b-input
                    v-model="form.email"
                    type="email"
                    autocomplete="email"
                    placeholder="you@example.com"
                    required />
            </b-field>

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
