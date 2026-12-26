<template>
    <section>
        <b-field label="Numeric code">
            <b-otpinput v-model="numericCode" />
        </b-field>

        <b-field label="Text code">
            <b-otpinput v-model="textCode" type="text" />
        </b-field>
    </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { BField, BOtpinput } from 'buefy'

const numericCode = ref('')
const textCode = ref('')
</script>
