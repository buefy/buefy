<template>
    <div class="file-explorer">
        <div class="file-explorer-head">
            <h3>Files</h3>
            <b-button
                v-for="{ id, label, icon, isDisabled } in actions"
                :key="id"
                type="is-ghost"
                size="is-small"
                :icon-left="icon"
                :title="label"
                :aria-label="label"
                :disabled="isDisabled"
                @click="runAction(id)" />
        </div>
        <div
            ref="body"
            class="file-explorer-body"
            @keydown.capture="onKeydown"
            @focusin="named = pathOf($event)"
            @focusout="named = null"
            @mouseover="named = pathOf($event)"
            @mouseleave="named = null">
            <b-tree
                v-model:expanded-keys="expanded"
                :data="nodes"
                :selected="selected"
                selection-mode="single"
                aria-label="Files of the project"
                @update:selected="select">
                <template #default="{ node }">
                    <span class="file-explorer-name" :title="node.path && shownPath(node.path)">
                        {{ node.label }}
                    </span>
                    <template v-if="node.path">
                        <template v-if="project.isLocked(node.path)">
                            <b-icon aria-hidden="true" icon="lock-outline" size="is-small" />
                            <span class="is-sr-only">, read-only</span>
                        </template>
                        <template v-if="problemFiles.includes(node.path)">
                            <span class="file-explorer-mark is-wrong" />
                            <span class="is-sr-only">, has an error</span>
                        </template>
                        <template v-else-if="changedFiles.includes(node.path)">
                            <span class="file-explorer-mark" />
                            <span class="is-sr-only">, different in the solution</span>
                        </template>
                    </template>
                </template>
            </b-tree>
        </div>
        <!-- For names that are cut off. Screen readers have read the whole name in the tree. -->
        <p class="file-explorer-path" aria-hidden="true">
            {{ shownPath(named ?? project.open.value) }}
        </p>
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { BButton, BIcon, BTree } from 'buefy'

import { nameOfFile, shownPath } from './project'
import type { FileAction } from './useFileActions'
import type { LiveProject } from './useProject'

/** The files of the project as a tree. A phone has only the `FileMenu`. */
const props = defineProps<{
    project: LiveProject
    /** None in a lesson, where the files are fixed. */
    actions: FileAction[]
    problemFiles: string[]
    /** Those that the solution changes, while it is open. */
    changedFiles: string[]
}>()
const emit = defineEmits<{
    /** The reader chose a file, which may be the one that is open. */
    choose: []
    /** The reader wants to write in the open file. */
    edit: []
}>()

/** A type and not an interface, as BTree wants an index signature. */
type Node = {
    id: string
    label: string
    path?: string
    children?: Node[]
}

const ROOT = 'folder:'
const { open } = props.project

const nodes = computed((): Node[] => {
    const folders = new Map<string, Node[]>()
    const files: Node[] = []
    const roots: Node[] = []
    for (const path of Object.keys(props.project.allFiles.value).sort()) {
        const [folder] = path.split('/')
        const node = { id: path, label: nameOfFile(path), path }
        if (path.startsWith('/')) roots.push(node)
        else if (folder === path) files.push(node)
        else folders.set(folder, [...(folders.get(folder) ?? []), node])
    }
    const children = [...folders].map(([label, children]) => ({
        id: ROOT + label,
        label,
        children,
    }))
    return [{ id: ROOT, label: 'src', children: [...children, ...files] }, ...roots]
})

const folderOf = (path: string) => ROOT + (path.includes('/') ? path.split('/')[0] : '')
const expanded = ref<unknown[]>([
    ROOT,
    ...Object.keys(props.project.files.value)
        .filter((path) => path.includes('/'))
        .map(folderOf),
])
// A file can also open from a problem or the menu
watch(open, (path) => {
    const folder = folderOf(path)
    if (!expanded.value.includes(folder)) expanded.value = [...expanded.value, folder]
})

const selected = ref(open.value)
watch(open, (path) => (selected.value = path))
async function select(key: unknown) {
    if (Object.hasOwn(props.project.allFiles.value, key as string)) {
        open.value = key as string
        emit('choose')
        return
    }
    // The tree also selects folders. The open file has to stay the selected one.
    selected.value = key as string
    await nextTick()
    selected.value = open.value
}

/** The file whose whole name shows at the bottom. */
const named = ref<string | null>(null)
function pathOf({ target }: Event): string | null {
    const key = (target as Element).closest<HTMLElement>('[role="treeitem"]')?.dataset.nodeKey
    return key && Object.hasOwn(props.project.allFiles.value, key) ? key : null
}

function onKeydown(event: KeyboardEvent) {
    const path = pathOf(event)
    if (!path) return
    if (event.key === 'Enter' && path === open.value) {
        event.preventDefault()
        event.stopPropagation()
        emit('edit')
    }
    const id = { F2: 'rename', Delete: 'delete' }[event.key]
    if (!id || !props.actions.length || props.project.isFixed(path)) return
    event.preventDefault()
    open.value = path
    runAction(id)
}
function runAction(id: string) {
    props.actions.find((action) => action.id === id)?.run()
}

const body = ref<HTMLElement>()
/** The focus goes to the tree, whose arrow keys then start at the open file. */
async function focusOpenFile() {
    await nextTick()
    const items = body.value?.querySelectorAll<HTMLElement>('[role="treeitem"]') ?? []
    ;[...items].find(({ dataset }) => dataset.nodeKey === open.value)?.focus()
}

defineExpose({ focusOpenFile })
</script>

<style scoped>
.file-explorer {
    display: flex;
    flex: none;
    flex-direction: column;
    width: 14rem;
    min-height: 0;
    border-right: 1px solid var(--bulma-border-weak);
    background: var(--bulma-scheme-main);
}
.file-explorer-head {
    display: flex;
    flex: none;
    align-items: center;
    min-height: 2.25rem;
    padding: 0.25rem 0.25rem 0.25rem 0.75rem;
    border-bottom: 1px solid var(--bulma-border-weak);
}
.file-explorer-head h3 {
    margin-right: auto;
    color: var(--color-text-muted);
    font-size: 0.6875rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
}
.file-explorer-head .button {
    height: 1.75rem;
    padding: 0 0.375rem;
}
.file-explorer-body {
    flex: 1;
    overflow: auto;
    padding: 0.375rem 0.25rem;
    font-size: 0.875rem;
}
/* Rows as high as in a code editor. The tree of Buefy has icons of 1.5rem and more space. */
.file-explorer :deep(.b-tree-node-content) {
    min-height: 1.75rem;
    padding-top: 0;
    padding-bottom: 0;
}
.file-explorer :deep(.b-tree-node-content .icon) {
    width: 1.25rem;
    height: 1.25rem;
}
.file-explorer :deep(.b-tree-node-content .icon .mdi::before) {
    font-size: 1.0625rem;
}
.file-explorer :deep(.b-tree-children) {
    padding-left: 0.75rem;
}
.file-explorer :deep(.is-selected > .b-tree-node-content) {
    color: var(--bulma-text-strong);
    background: var(--color-bg-subtle);
    font-weight: 700;
}
.file-explorer :deep(.b-tree-node-label) {
    display: flex;
    align-items: center;
    gap: 0.25rem;
}
.file-explorer-name {
    overflow: hidden;
    text-overflow: ellipsis;
}
.file-explorer-mark {
    flex: none;
    width: 0.4375rem;
    height: 0.4375rem;
    border-radius: 50%;
    background: var(--bulma-info);
}
.file-explorer-mark.is-wrong {
    background: var(--bulma-danger);
}
.file-explorer-path {
    flex: none;
    padding: 0.25rem 0.75rem;
    border-top: 1px solid var(--bulma-border-weak);
    color: var(--color-text-muted);
    font-size: var(--text-xs);
    overflow-wrap: anywhere;
}
@media (pointer: coarse) {
    .file-explorer :deep(.b-tree-node-content),
    .file-explorer-head .button {
        min-height: 2.75rem;
    }
}
</style>
