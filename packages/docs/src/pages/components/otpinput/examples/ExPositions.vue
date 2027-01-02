<template>
    <section>
        <div class="mb-5">
            <p class="mb-2">Left</p>
            <div class="is-flex is-justify-content-flex-start">
                <b-otpinput v-model="leftCode" aria-label="Verification code" />
            </div>
        </div>

        <div class="mb-5">
            <p class="mb-2">Center</p>
            <div class="is-flex is-justify-content-center">
                <b-otpinput v-model="centerCode" aria-label="Verification code" />
            </div>
        </div>

        <div>
            <p class="mb-2">Right</p>
            <div class="is-flex is-justify-content-flex-end">
                <b-otpinput v-model="rightCode" aria-label="Verification code" />
            </div>
        </div>
    </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { BOtpinput } from 'buefy'

const leftCode = ref('')
const centerCode = ref('')
const rightCode = ref('')
</script>
