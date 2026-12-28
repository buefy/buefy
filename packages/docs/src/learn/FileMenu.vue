<template>
    <b-dropdown
        ref="menu"
        class="file-menu"
        aria-role="menu"
        :trigger-tabindex="-1"
        @update:model-value="choose"
        @active-change="onActiveChange">
        <template #trigger>
            <b-button
                :size="isNarrow ? undefined : 'is-small'"
                icon-right="menu-down"
                :aria-label="`Open file: ${shownPath(open)}`">
                {{ isNarrow ? nameOfFile(open) : shownPath(open) }}
            </b-button>
        </template>
        <template v-for="{ title, paths } in groups" :key="title">
            <p class="file-menu-title" role="presentation">{{ title }}</p>
            <b-dropdown-item
                v-for="path in paths"
                :key="path"
                :value="path"
                aria-role="menuitem"
                class="file-menu-item"
                :class="{ 'is-open': path === open }"
                :aria-current="path === open ? 'true' : undefined">
                <b-icon aria-hidden="true" :icon="iconOf(path)" size="is-small" />
                <span>
                    {{ shownPath(path) }}
                    <span v-if="problemFiles.includes(path)" class="file-menu-mark is-wrong">
                        <span class="is-sr-only">, has an error</span>
                    </span>
                    <span v-else-if="changedFiles.includes(path)" class="file-menu-mark">
                        <span class="is-sr-only">, different in the solution</span>
                    </span>
                </span>
                <b-icon
                    aria-hidden="true"
                    v-if="project.isLocked(path)"
                    icon="lock-outline"
                    size="is-small" />
            </b-dropdown-item>
        </template>
        <template v-if="actions.length">
            <b-dropdown-item separator />
            <b-dropdown-item
                v-for="{ id, label, icon, isDisabled } in actions"
                :key="id"
                :value="ACTION + id"
                :disabled="isDisabled"
                aria-role="menuitem"
                class="file-menu-item">
                <b-icon aria-hidden="true" :icon="icon" size="is-small" />
                <span>{{ label }}</span>
            </b-dropdown-item>
        </template>
    </b-dropdown>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { BButton, BDropdown, BDropdownItem, BIcon } from 'buefy'

import { iconOf } from './fileIcons'
import { nameOfFile, shownPath } from './project'
import type { FileAction } from './useFileActions'
import { useNarrow } from './useMedia'
import type { LiveProject } from './useProject'

/** The name of the open file, and a menu with all others. */
const props = defineProps<{
    project: LiveProject
    /** None in a lesson, where the files are fixed. */
    actions: FileAction[]
    problemFiles: string[]
    /** Those that the solution changes, while it is open. */
    changedFiles: string[]
}>()

/** No path starts like this. */
const ACTION = 'action:'

const { open } = props.project
const isNarrow = useNarrow()

const groups = computed(() => {
    const { files, allFiles, isLocked } = props.project
    const own = Object.keys(files.value).filter((path) => !isLocked(path))
    return [
        { title: 'Your files', paths: own.sort() },
        {
            title: 'Project, read-only',
            paths: Object.keys(allFiles.value).filter(isLocked),
        },
    ]
})

const menu = ref<InstanceType<typeof BDropdown>>()
/** The sheet is far from its button, so the focus goes there. */
function onActiveChange(isActive: boolean) {
    if (!isActive || !isNarrow.value) return
    void nextTick(() =>
        (menu.value?.$el as HTMLElement).querySelector<HTMLElement>('[role="menuitem"]')?.focus(),
    )
}

defineExpose({
    focus: () => (menu.value?.$el as HTMLElement).querySelector('button')?.focus(),
})

function choose(value: string) {
    if (!value.startsWith(ACTION)) open.value = value
    else props.actions.find(({ id }) => ACTION + id === value)?.run()
}
</script>

<style scoped>
.file-menu {
    min-width: 0;
}
.file-menu :deep(.dropdown-trigger) {
    max-width: 100%;
}
.file-menu :deep(.dropdown-trigger .button) {
    max-width: 100%;
    min-width: 4rem;
    padding-inline: 0.375rem;
    border: 0;
    background: none;
    box-shadow: none;
    color: var(--bulma-text-strong);
    font-weight: 700;
}
.file-menu :deep(.dropdown-trigger .button > span:first-child) {
    overflow: hidden;
    text-overflow: ellipsis;
}
.file-menu-title {
    padding: 0.375rem 1rem 0.125rem;
    color: var(--color-text-muted);
    font-size: 0.6875rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
}
.file-menu-item {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 2.25rem;
    padding-right: 1rem;
}
.file-menu-item > .icon:last-child {
    margin-left: auto;
}
.file-menu-item.is-open {
    color: var(--bulma-text-strong);
    background: var(--color-bg-subtle);
    font-weight: 700;
}
.file-menu-mark {
    display: inline-block;
    width: 0.4375rem;
    height: 0.4375rem;
    margin-left: 0.25rem;
    border-radius: 50%;
    background: var(--bulma-info);
}
.file-menu-mark.is-wrong {
    background: var(--bulma-danger);
}
/* A sheet at the bottom of the window, where a thumb reaches it */
@media (max-width: 1023px) {
    .file-menu.dropdown.is-mobile-modal:not(.is-hoverable) :deep(> .dropdown-menu) {
        inset: auto 0 0 !important;
        width: 100%;
        max-width: none;
        padding: 0;
        transform: none;
    }
    .file-menu :deep(.dropdown-content) {
        max-height: 70dvh;
        padding: 0.75rem 0 1rem;
        overflow: auto;
        border-radius: 1rem 1rem 0 0;
    }
    .file-menu-item {
        min-height: 2.75rem;
        font-size: 1rem;
    }
}
</style>
