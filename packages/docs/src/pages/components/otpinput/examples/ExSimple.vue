<template>
    <section>
        <b-field label="Verification code">
            <b-otpinput v-model="code" @complete="onComplete" />
        </b-field>
        <p v-if="completedCode" class="help">Entered code: {{ completedCode }}</p>
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BField, BOtpinput } from 'buefy'

export default defineComponent({
    components: {
        BField,
        BOtpinput,
    },
    data() {
        return {
            code: '',
            completedCode: '',
        }
    },
    methods: {
        onComplete(value: string) {
            this.completedCode = value
        },
    },
})
</script>
