<template>
    <b-dropdown
        aria-role="menu"
        :trigger-tabindex="-1"
        position="is-bottom-left"
        @active-change="$event && $emit('open')">
        <template #trigger>
            <b-button
                :type="type"
                :size="size"
                :icon-left="icon"
                :title="isShort ? label : undefined"
                :aria-label="label"
                :icon-right="isShort ? undefined : 'menu-down'"
                :label="isShort ? undefined : label" />
        </template>
        <b-dropdown-item
            v-for="action in actions"
            :key="action.label"
            aria-role="menuitem"
            class="action-menu-item"
            :disabled="action.isDisabled"
            @click="action.run">
            <b-icon aria-hidden="true" :icon="action.icon" size="is-small" />
            <span>
                {{ action.label }} <small v-if="action.note">({{ action.note }})</small>
            </span>
        </b-dropdown-item>
    </b-dropdown>
</template>

<script setup lang="ts">
import { BButton, BDropdown, BDropdownItem, BIcon } from 'buefy'

/** Actions that have no room of their own. */
defineProps<{
    label: string
    icon?: string
    /** Shows only the icon. */
    isShort?: boolean
    type?: string
    size?: string
    actions: {
        label: string
        /** What the reader should know before the click. */
        note?: string
        icon: string
        isDisabled?: boolean
        run: () => void
    }[]
}>()
defineEmits<{ open: [] }>()
</script>

<style scoped>
.action-menu-item {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 2.75rem;
}
</style>
