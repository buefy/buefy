<script setup lang="ts">
import { BField, BInput } from 'buefy'

defineProps<{
    label: string
    modelValue: string
}>()

const emit = defineEmits<{
    (event: 'update:modelValue', value: string): void
}>()
</script>

<template>
    <b-field :label="label">
        <b-input
            :model-value="modelValue"
            @update:model-value="emit('update:modelValue', String($event))" />
    </b-field>
</template>
