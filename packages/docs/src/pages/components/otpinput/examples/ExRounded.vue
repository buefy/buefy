<template>
    <section>
        <b-field label="Rounded verification code">
            <b-otpinput v-model="code" rounded />
        </b-field>
    </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { BField, BOtpinput } from 'buefy'

const code = ref('')
</script>
