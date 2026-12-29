<template>
    <div class="undo-note" @keydown.esc.stop="$emit('close')">
        <p :id="id">{{ message }}</p>
        <b-button
            ref="button"
            size="is-small"
            label="Undo"
            :aria-describedby="id"
            @click="$emit('undo')" />
        <b-button
            type="is-ghost"
            size="is-small"
            icon-left="close"
            title="Close"
            aria-label="Close"
            @click="$emit('close')" />
    </div>
</template>

<script setup lang="ts">
import { getCurrentInstance, onMounted, ref } from 'vue'
import { BButton } from 'buefy'

/**
 * Says what has just been done, and takes it back. It stays, unlike a snackbar, and is next to
 * the code. The focus goes to the button, which brings the message with it for screen readers.
 */
defineProps<{ message: string }>()
defineEmits<{ undo: []; close: [] }>()

const id = `undo-note-${getCurrentInstance()!.uid}`
const button = ref<InstanceType<typeof BButton>>()
onMounted(() => (button.value!.$el as HTMLElement).focus())
</script>

<style scoped>
.undo-note {
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.5rem;
    padding: 0.375rem 0.5rem 0.375rem 0.875rem;
    border-bottom: 1px solid var(--bulma-border-weak);
    color: var(--bulma-text-strong);
    background: hsla(var(--bulma-info-h), var(--bulma-info-s), var(--bulma-info-l), 0.14);
    font-size: 0.8125rem;
}
.undo-note p {
    margin-right: auto;
}
</style>
