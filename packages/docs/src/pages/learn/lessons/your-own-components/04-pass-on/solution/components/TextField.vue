<script setup lang="ts">
import { BField, BInput } from 'buefy'

defineOptions({ inheritAttrs: false })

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
            v-bind="$attrs"
            :model-value="modelValue"
            @update:model-value="emit('update:modelValue', String($event))" />
    </b-field>
</template>
