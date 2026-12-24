<template>
    <div class="theme-switcher" role="radiogroup" aria-label="Color theme" @click.stop>
        <button
            v-for="(option, index) in options"
            :key="option.value"
            ref="buttons"
            type="button"
            role="radio"
            :aria-checked="preference === option.value"
            :aria-label="option.label"
            :title="option.label"
            :tabindex="preference === option.value ? 0 : -1"
            @click="setPreference(option.value)"
            @keydown="onKeydown($event, index)">
            <b-icon :icon="option.icon" size="is-small" />
        </button>
    </div>
</template>

<script setup lang="ts">
// Clicks stop at the group, because the navbar closes its mobile menu when a button is clicked
import { ref } from 'vue'
import { BIcon } from 'buefy'

import { useTheme } from '@/composables/useTheme'
import type { ThemePreference } from '@/composables/useTheme'

const options: { value: ThemePreference; label: string; icon: string }[] = [
    { value: 'light', label: 'Light theme', icon: 'white-balance-sunny' },
    { value: 'dark', label: 'Dark theme', icon: 'moon-waning-crescent' },
    { value: 'system', label: 'Match system theme', icon: 'monitor' },
]
const steps: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

const { preference, setPreference } = useTheme()
const buttons = ref<HTMLButtonElement[]>([])

function onKeydown(event: KeyboardEvent, index: number) {
    const step = steps[event.key]
    // With a modifier key, arrows belong to the browser, like Alt+Left to go back
    if (!step || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return

    event.preventDefault()
    const next = (index + step + options.length) % options.length
    setPreference(options[next].value)
    buttons.value[next].focus()
}
</script>

<style scoped>
.theme-switcher {
    display: inline-flex;
    gap: 2px;
    padding: 3px;
    border: 1px solid var(--color-border-strong);
    border-radius: 100px;
    background: var(--color-bg);
}

button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: none;
    border-radius: 50%;
    background: none;
    color: var(--color-text-muted);
    cursor: pointer;
    transition:
        background var(--duration-fast) var(--ease-out),
        color var(--duration-fast) var(--ease-out);

    &:hover {
        background: var(--color-bg-subtle);
        color: var(--color-text);
    }

    &:focus-visible {
        outline: 2px solid var(--color-link-text);
        outline-offset: 1px;
    }

    &[aria-checked='true'] {
        background: var(--color-brand);
        color: var(--color-text-on-dark);
    }

    /* Forced colors remove the background that marks the selected option */
    @media (forced-colors: active) {
        &[aria-checked='true'] {
            forced-color-adjust: none;
            background: Highlight;
            color: HighlightText;
        }

        &:focus-visible {
            outline-color: CanvasText;
        }
    }
}
</style>
