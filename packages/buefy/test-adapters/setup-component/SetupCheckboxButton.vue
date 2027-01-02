<template>
    <label :class="buttonPartClass">
        <slot />
        <input
            v-model="value"
            type="checkbox"
            :class="inputPartClass"
            @focus="isFocused = true"
            @blur="isFocused = false" />
    </label>
</template>

<script setup lang="ts">
// Only for `setup.spec.ts`. No component of Buefy has a `setup()` yet.
import { computed, ref } from 'vue'

import type { CheckboxButtonValues } from '../../src/utils/cssStates'
import { useBuefyClass } from '../../src/utils/useBuefyClass'

const props = defineProps<{ type: string; size?: string; expanded?: boolean }>()

const value = ref(false)
const isFocused = ref(false)

const buefyClass = useBuefyClass<CheckboxButtonValues>(() => ({
    ...props,
    checked: value.value,
    isFocused: isFocused.value,
}))
const buttonPartClass = computed(() =>
    buefyClass('checkbox-button', [
        'b-checkbox button',
        value.value && props.type,
        { 'is-focused': isFocused.value },
    ]),
)
const inputPartClass = computed(() => buefyClass('checkbox-button.input'))
</script>
