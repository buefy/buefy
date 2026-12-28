<script setup lang="ts">
import { ref } from 'vue'
import { BButton } from 'buefy'

const isSending = ref(false)
</script>

<template>
    <section class="section">
        <h1 class="title">Was this page helpful?</h1>

        <div class="buttons">
            <b-button
                type="is-primary"
                icon-left="send"
                rounded
                :loading="isSending">
                Send feedback
            </b-button>
            <b-button :disabled="isSending"> Start over </b-button>
        </div>
    </section>
</template>
