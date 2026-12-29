<template>
    <button type="button" class="copy-btn" @click="copy(text)">
        {{ result ? { copied: '✓ Copied', failed: 'Could not copy' }[result] : 'Copy' }}
    </button>
    <span class="is-sr-only" role="status">{{ result && COPY_STATUS[result] }}</span>
</template>

<script setup lang="ts">
import { COPY_STATUS, useCopy } from '@/composables/useCopy'

defineProps<{ text: string }>()

const { result, copy } = useCopy()
</script>
