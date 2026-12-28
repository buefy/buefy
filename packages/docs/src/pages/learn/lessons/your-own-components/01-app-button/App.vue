<script setup lang="ts">
import { reactive, ref } from 'vue'
import { BButton, BField, BInput } from 'buefy'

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
                <b-button
                    type="is-primary"
                    rounded
                    native-type="submit"
                    icon-left="check">
                    Save
                </b-button>
                <b-button type="is-primary" rounded @click="clear">
                    Clear
                </b-button>
                <b-button type="is-primary" rounded @click="deleteAccount">
                    Delete account
                </b-button>
            </div>
        </form>

        <p class="my-4" role="status">{{ message }}</p>

        <h2 class="subtitle">Form data</h2>
        <pre>{{ form }}</pre>
    </section>
</template>
