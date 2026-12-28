<script setup lang="ts">
import { reactive, ref } from 'vue'
import { BButton, BCheckbox, BField, BInput, BSelect } from 'buefy'

const form = reactive({
    name: '',
    email: '',
    frequency: 'weekly',
    events: false,
})
const isSending = ref(false)

async function subscribe() {
    if (isSending.value) return

    isSending.value = true
    // Your request to the server goes here. This only waits two seconds.
    await new Promise((resolve) => setTimeout(resolve, 2000))
    isSending.value = false
}
</script>

<template>
    <section class="section">
        <h1 class="title">Newsletter</h1>

        <form @submit.prevent="subscribe">
            <b-field label="Name" label-for="name">
                <b-input id="name" v-model="form.name" autocomplete="name" />
            </b-field>

            <b-field label="Email (required)" label-for="email">
                <b-input
                    id="email"
                    v-model="form.email"
                    autocomplete="email"
                    type="email"
                    required
                    validation-message="Enter an address like kofi@example.com."
                    aria-describedby="email-message" />
                <template #message="{ messages }">
                    <span id="email-message" role="status">
                        {{ messages[0] }}
                    </span>
                </template>
            </b-field>

            <b-field label="How often" label-for="frequency">
                <b-select id="frequency" v-model="form.frequency">
                    <option value="weekly">Every week</option>
                    <option value="monthly">Every month</option>
                </b-select>
            </b-field>

            <b-field>
                <b-checkbox v-model="form.events">
                    Also tell me about events
                </b-checkbox>
            </b-field>

            <b-button
                native-type="submit"
                type="is-primary"
                :loading="isSending">
                Subscribe
            </b-button>
            <p role="status">{{ isSending ? 'Sending…' : '' }}</p>
        </form>

        <h2 class="subtitle mt-5">Form data</h2>
        <pre>{{ form }}</pre>
    </section>
</template>
