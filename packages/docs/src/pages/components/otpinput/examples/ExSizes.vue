<template>
    <section>
        <b-field label="Small">
            <b-otpinput v-model="smallCode" size="is-small" />
        </b-field>

        <b-field label="Default">
            <b-otpinput v-model="defaultCode" />
        </b-field>

        <b-field label="Medium">
            <b-otpinput v-model="mediumCode" size="is-medium" />
        </b-field>

        <b-field label="Large">
            <b-otpinput v-model="largeCode" size="is-large" />
        </b-field>
    </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { BField, BOtpinput } from 'buefy'

const smallCode = ref('')
const defaultCode = ref('')
const mediumCode = ref('')
const largeCode = ref('')
</script>
