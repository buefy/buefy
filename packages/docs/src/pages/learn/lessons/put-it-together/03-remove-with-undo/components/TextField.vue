<script setup lang="ts">
import { ref } from 'vue'
import { BField, BInput } from 'buefy'

defineOptions({ inheritAttrs: false })

defineProps<{
    label: string
    modelValue: string
    error?: string
}>()

const emit = defineEmits<{
    (event: 'update:modelValue', value: string): void
}>()

const input = ref<InstanceType<typeof BInput>>()
defineExpose({ focus: () => input.value?.focus() })
</script>

<template>
    <b-field :label="label" :type="error ? 'is-danger' : ''" :message="error">
        <b-input
            ref="input"
            v-bind="$attrs"
            :model-value="modelValue"
            @update:model-value="emit('update:modelValue', String($event))" />
        <template #message="{ messages }">
            <template v-if="messages[0]">{{ messages[0] }}</template>
            <slot v-else name="help" />
        </template>
    </b-field>
</template>
