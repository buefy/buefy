<template>
    <section>
        <b-field label="Error" type="is-danger" message="This code has expired">
            <b-otpinput v-model="code" />
        </b-field>

        <b-field label="Disabled">
            <b-otpinput v-model="code" disabled />
        </b-field>

        <b-field label="Read-only">
            <b-otpinput v-model="code" readonly />
        </b-field>
    </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { BField, BOtpinput } from 'buefy'

const code = ref('123456')
</script>
