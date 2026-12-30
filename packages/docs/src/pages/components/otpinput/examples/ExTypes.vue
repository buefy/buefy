<template>
    <section>
        <b-field label="Numeric code">
            <b-otpinput v-model="numericCode" />
        </b-field>

        <b-field label="Alphanumeric code">
            <b-otpinput v-model="alphanumericCode" mode="alphanumeric" />
        </b-field>
    </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { BField, BOtpinput } from 'buefy'

const numericCode = ref('')
const alphanumericCode = ref('')
</script>
