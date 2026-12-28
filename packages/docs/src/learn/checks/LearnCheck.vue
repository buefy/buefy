<template>
    <li class="learn-check" :class="{ 'is-checked': isChecked }">
        <b-checkbox v-model="isChecked" type="is-success"><slot /></b-checkbox>
    </li>
</template>

<script setup lang="ts">
import { inject, onBeforeUnmount, ref } from 'vue'
import { BCheckbox } from 'buefy'

import { CHECKS } from './lesson'

/**
 * One thing to try in a `LearnChecks` list. The spec of the track finds its test by the text, so
 * change both together.
 */
const isChecked = ref(false)

const checks = inject(CHECKS, null)
checks?.push(isChecked)
onBeforeUnmount(() => checks?.splice(checks.indexOf(isChecked), 1))
</script>

<style scoped>
.learn-check {
    margin: 0 0 0.5rem;
    border: 1px solid var(--bulma-border);
    border-radius: var(--bulma-radius);
}
.learn-check.is-checked {
    border-color: var(--bulma-success);
    background: hsla(var(--bulma-success-h), var(--bulma-success-s), var(--bulma-success-l), 0.08);
}
.learn-check .b-checkbox {
    display: flex;
    align-items: flex-start;
    margin: 0;
    padding: 0.625rem 0.75rem;
}
.learn-check .b-checkbox :deep(.check) {
    flex: none;
    margin-top: 0.125rem;
}
</style>
