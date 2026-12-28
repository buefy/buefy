<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import AppButton from './components/AppButton.vue'
import SettingsPanel from './components/SettingsPanel.vue'
import TextField from './components/TextField.vue'
import { useConfirm } from './composables/useConfirm'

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

const ask = useConfirm()

async function deleteAccount() {
    if (await ask('Delete your account?')) {
        message.value = 'Account deleted.'
    }
}
</script>

<template>
    <section class="section">
        <h1 class="title">Account</h1>

        <form @submit.prevent="save">
            <SettingsPanel>
                <template #title>Profile</template>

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

                <template #actions>
                    <AppButton native-type="submit" icon-left="check">
                        Save
                    </AppButton>
                    <AppButton kind="quiet" @click="clear">Clear</AppButton>
                    <AppButton kind="danger" @click="deleteAccount">
                        Delete account
                    </AppButton>
                </template>
            </SettingsPanel>
        </form>

        <p class="my-4" role="status">{{ message }}</p>

        <SettingsPanel>
            <template #title>Form data</template>
            <pre>{{ form }}</pre>
        </SettingsPanel>
    </section>
</template>
