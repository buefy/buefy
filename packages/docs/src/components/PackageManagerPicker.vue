<template>
    <div class="package-managers" role="group" aria-label="Package manager">
        <button
            v-for="name in packageManagers"
            :key="name"
            type="button"
            class="package-manager"
            :aria-pressed="name === manager"
            @click="choose(name)">
            {{ name }}
        </button>
    </div>
</template>

<script setup lang="ts">
import { packageManagers, usePackageManager } from '@/composables/usePackageManager'

const { manager, choose } = usePackageManager()
</script>

<style lang="scss">
.package-managers {
    display: inline-flex;
    gap: 0.25rem;
}

.package-manager {
    padding: 0.25rem 0.875rem;
    border: 1px solid var(--color-border-strong);
    border-radius: 100px;
    background: transparent;
    color: var(--color-text-muted);
    font-size: var(--text-sm);
    font-weight: 500;
    cursor: pointer;

    &:hover {
        background: var(--color-bg-subtle);
        color: var(--color-text);
    }
    &[aria-pressed='true'] {
        background: var(--color-brand);
        border-color: var(--color-brand);
        color: #fff;
    }
    &:focus-visible {
        outline: 2px solid var(--color-link-text);
        outline-offset: 2px;
    }
}
</style>
