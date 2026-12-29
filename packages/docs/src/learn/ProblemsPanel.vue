<template>
    <section v-if="problems.length" class="problems-panel" aria-label="Problems">
        <div v-if="errors.length" class="problems-panel-errors">
            <b-icon aria-hidden="true" icon="alert-circle" size="is-small" />
            <div>
                <p>
                    <strong>{{ title }}</strong>
                </p>
                <p v-for="(problem, index) in errors" :key="index">
                    <template v-if="placeOf(problem)">
                        <button type="button" @click="$emit('select', problem)">
                            {{ placeOf(problem) }}</button>:
                    </template>
                    <code>{{ problem.message }}</code>
                    {{ explain(problem.message) }}
                </p>
            </div>
        </div>
        <details v-if="warnings.length" class="problems-panel-warnings">
            <summary>
                {{ warnings.length === 1 ? '1 warning' : `${warnings.length} warnings` }}
            </summary>
            <p v-for="(problem, index) in warnings" :key="index">
                <template v-if="placeOf(problem)">
                    <button type="button" @click="$emit('select', problem)">
                        {{ placeOf(problem) }}</button>:
                </template>
                <code>{{ problem.message }}</code>
                {{ explain(problem.message) }}
            </p>
        </details>
    </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { BIcon } from 'buefy'

import { explain } from './problems'
import type { Problem } from './problems'
import { shownPath } from './project'

/**
 * What is wrong with the reader's code. It is not announced, because that would happen at every
 * pause in typing. `StatePill` is.
 */
const props = defineProps<{
    problems: Problem[]
    /** Whether an older version of the code is still on screen. */
    isStale: boolean
    /** Names the file of each problem. With only one file that would say nothing. */
    hasFiles: boolean
}>()
defineEmits<{ select: [problem: Problem] }>()

function placeOf({ file, line }: Problem) {
    const name = props.hasFiles && file ? shownPath(file) : undefined
    if (name && line) return `${name}, line ${line}`
    return name ?? (line ? `Line ${line}` : undefined)
}

const errors = computed(() => props.problems.filter(({ kind }) => kind !== 'warning'))
const warnings = computed(() => props.problems.filter(({ kind }) => kind === 'warning'))
const title = computed(() => {
    const kinds = errors.value.map(({ kind }) => kind)
    if (kinds.includes('runtime')) return 'The code ran into an error.'
    if (kinds.includes('missing')) return 'The code runs, but a component in it does not exist.'
    return props.isStale
        ? 'The code has an error, so the result shows the last version that worked.'
        : 'The code has an error, so there is no result yet.'
})
</script>

<style scoped>
.problems-panel {
    flex: none;
    max-height: 9rem;
    overflow: auto;
    border-top: 1px solid var(--bulma-border-weak);
    color: var(--bulma-text-strong);
    font-size: var(--text-sm);
}
.problems-panel-errors {
    display: flex;
    gap: 0.625rem;
    padding: 0.625rem 0.875rem;
    background: hsla(var(--bulma-danger-h), var(--bulma-danger-s), var(--bulma-danger-l), 0.12);
}
.problems-panel-errors .icon {
    flex: none;
    margin-top: 0.2rem;
}
.problems-panel-warnings {
    padding: 0.5rem 0.875rem;
    background: hsla(var(--bulma-warning-h), var(--bulma-warning-s), var(--bulma-warning-l), 0.16);
}
.problems-panel-warnings summary {
    font-weight: 600;
    cursor: pointer;
}
.problems-panel strong {
    color: inherit;
}
.problems-panel button {
    font-weight: 700;
    text-decoration: underline;
    cursor: pointer;
}
/* The text can come from code that somebody else wrote, in any length */
.problems-panel code {
    padding: 0;
    color: inherit;
    background: none;
    font-size: 0.8125rem;
    overflow-wrap: anywhere;
    white-space: pre-wrap;
}
</style>
