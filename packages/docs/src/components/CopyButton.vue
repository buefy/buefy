<template>
    <button type="button" class="copy-btn" @click="copy">
        {{ copied ? '✓ Copied' : 'Copy' }}
    </button>
    <span class="is-sr-only" role="status">{{ copied ? 'Copied to clipboard' : '' }}</span>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{ text: string }>()

const copied = ref(false)

async function copy() {
    await navigator.clipboard.writeText(props.text)
    copied.value = true
    setTimeout(() => {
        copied.value = false
    }, 2000)
}
</script>
