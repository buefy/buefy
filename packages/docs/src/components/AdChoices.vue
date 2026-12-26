<template>
    <div class="box">
        <p role="status">
            <template v-if="isGpcEnabled">
                Your browser sends a Global Privacy Control signal, so ads are <strong>off</strong>.
            </template>
            <template v-else-if="consent === 'granted'">
                You have <strong>allowed</strong> ads.
            </template>
            <template v-else-if="consent === 'denied'">
                You have <strong>turned ads off</strong>.
            </template>
            <template v-else> You have not chosen yet, so ads are <strong>off</strong>. </template>
        </p>
        <div v-if="!isGpcEnabled" class="buttons">
            <button
                type="button"
                class="button"
                :aria-pressed="consent === 'granted'"
                @click="setConsent('granted')">
                Allow ads
            </button>
            <button
                type="button"
                class="button"
                :aria-pressed="consent === 'denied'"
                @click="setConsent('denied')">
                No ads
            </button>
        </div>
    </div>
</template>

<script setup lang="ts">
import { useAdConsent } from '@/composables/useAdConsent'

const { consent, isGpcEnabled, setConsent } = useAdConsent()
</script>
