<script setup lang="ts">
import type { Throwback } from '../data'

const props = defineProps<{ record: Throwback }>()
const emit = defineEmits<{
    save: [changes: { title: string; year: number }]
    cancel: []
}>()
</script>

<template>
    <form class="box">
        <h2 class="title is-4">Edit the throwback</h2>
    </form>
</template>
