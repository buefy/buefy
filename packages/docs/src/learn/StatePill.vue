<template>
    <span role="status" class="state-pill" :class="`is-${shown}`">{{ TEXTS[shown] }}</span>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'

import type { LiveState } from './useSfcCompiler'

/** How the result stands. The only part of the workbench that screen readers announce. */
const props = defineProps<{ state: LiveState }>()

const TEXTS: Record<LiveState, string> = {
    loading: 'Loading…',
    held: 'Not run yet',
    current: 'Up to date',
    flawed: 'Runs with a mistake',
    stale: 'Last version that worked',
    error: 'Stopped by an error',
    unavailable: 'Not loaded',
}
/** Typing can change the state several times in a row, and each one would be read out. */
const PAUSE = 2000

const shown = ref(props.state)
let lastChange = -Infinity
let timer: number | undefined

function show() {
    if (shown.value === props.state) return
    shown.value = props.state
    lastChange = performance.now()
}
watch(
    () => props.state,
    () => {
        window.clearTimeout(timer)
        const wait = lastChange + PAUSE - performance.now()
        if (wait > 0) timer = window.setTimeout(show, wait)
        else show()
    },
)
onBeforeUnmount(() => window.clearTimeout(timer))
</script>

<style scoped>
.state-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    padding: 0.125rem 0.5rem;
    border-radius: 99px;
    color: var(--color-text-muted);
    font-size: var(--text-xs);
    font-weight: 600;
    white-space: nowrap;
}
.state-pill::before {
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    background: var(--bulma-border);
    content: '';
}
.state-pill.is-current::before {
    background: var(--bulma-success);
}
.state-pill:is(.is-stale, .is-flawed) {
    color: var(--bulma-text-strong);
    background: hsla(var(--bulma-warning-h), var(--bulma-warning-s), var(--bulma-warning-l), 0.25);
}
.state-pill:is(.is-stale, .is-flawed)::before {
    background: var(--bulma-warning);
}
.state-pill:is(.is-error, .is-unavailable) {
    color: var(--bulma-text-strong);
    background: hsla(var(--bulma-danger-h), var(--bulma-danger-s), var(--bulma-danger-l), 0.16);
}
.state-pill:is(.is-error, .is-unavailable)::before {
    background: var(--bulma-danger);
}
</style>
