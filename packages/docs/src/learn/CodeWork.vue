<template>
    <div
        class="code-work"
        :class="[`is-${direction}`, { 'is-narrow': isNarrow, 'is-enlarged': isEnlarged }]">
        <section v-bind="viewOf('code')" class="code-work-pane is-code">
            <div class="code-work-head">
                <h2 class="is-sr-only">Code</h2>
                <b-button
                    v-if="!isNarrow"
                    ref="filesButton"
                    type="is-ghost"
                    size="is-small"
                    icon-left="file-tree-outline"
                    title="Files"
                    aria-label="Files"
                    :aria-expanded="String(hasExplorer)"
                    @click="toggleExplorer" />
                <FileMenu ref="menu" class="code-work-file" v-bind="fileList" />
                <slot name="code-actions" />
            </div>
            <UndoNote v-if="undoOffer && !isResultOnly" v-bind="undoOffer" />
            <slot name="code-note" />
            <div class="code-work-files" @keydown.esc="closeOverlay">
                <FileExplorer
                    v-if="hasExplorer"
                    ref="explorer"
                    :class="{ 'is-over': !isBeside }"
                    v-bind="fileList"
                    @choose="closeOverlay"
                    @edit="editor?.focus()" />
                <EditorPane
                    ref="editor"
                    v-model="source"
                    class="code-work-editor"
                    :is-wanted="isStarted"
                    :label="`Code of ${nameOfFile(open)}`"
                    :hint="hint"
                    :describedby="noteId"
                    :problems="fileProblems"
                    :readonly="isReadonly"
                    :file="`${version}:${open}`"
                    :wrap="isPhone"
                    @run="run" />
            </div>
            <ProblemsPanel
                :problems="problems"
                :is-stale="state === 'stale'"
                :has-files="Object.keys(project.files.value).length > 1"
                @select="showProblem" />
        </section>

        <section v-bind="viewOf('result')" class="code-work-pane is-result">
            <div class="code-work-head">
                <h2><b-icon aria-hidden="true" icon="eye-outline" size="is-small" /> Result</h2>
                <StatePill :state="state" />
                <b-button
                    v-if="direction === 'column' && !isNarrow"
                    type="is-ghost"
                    size="is-small"
                    :icon-left="isEnlarged ? 'arrow-collapse' : 'arrow-expand'"
                    v-bind="nameOf(isEnlarged ? 'Make the result smaller' : 'Enlarge the result')"
                    @click="isEnlarged = !isEnlarged" />
                <b-button
                    type="is-ghost"
                    :size="buttonSize"
                    icon-left="refresh"
                    v-bind="nameOf('Run again')"
                    :disabled="held"
                    @click="run" />
            </div>
            <UndoNote v-if="undoOffer && isResultOnly" v-bind="undoOffer" />
            <!--
                It stays, because the result can look like a page of Buefy. In view too: the code
                can scroll this page with `scrollIntoView()`.
            -->
            <p v-if="isFromLink" class="code-work-origin">Code from a link, not by Buefy</p>
            <!-- The one of the code is out of sight -->
            <ProblemsPanel
                v-if="isNarrow"
                :problems="problems"
                :is-stale="state === 'stale'"
                :has-files="Object.keys(project.files.value).length > 1"
                @select="showProblem" />
            <div class="code-work-result" :class="{ 'is-stale': state === 'stale' }">
                <SandboxPreview
                    v-if="isStarted"
                    :modules="compiled?.modules ?? NOTHING"
                    :css="compiled?.css ?? ''"
                    :session="session"
                    :theme="theme"
                    :paused="held"
                    title="Result of your code"
                    v-on="preview"
                    @pointer="onFramePointer" />
                <div v-if="cover" class="code-work-cover">
                    <p>
                        <strong>{{ cover.title }}</strong>
                    </p>
                    <p>{{ cover.text }}</p>
                    <b-button type="is-primary" :label="cover.action" @click="run" />
                </div>
                <div v-else-if="state === 'loading'" class="code-work-loading" aria-hidden="true">
                    <b-skeleton width="45%" height="2.25rem" />
                    <b-skeleton width="20%" />
                    <b-skeleton height="2.5rem" />
                    <b-skeleton width="20%" />
                    <b-skeleton height="2.5rem" />
                </div>
            </div>
        </section>
    </div>
</template>

<script setup lang="ts">
import {
    computed,
    nextTick,
    onBeforeUnmount,
    onMounted,
    ref,
    shallowRef,
    version as vueVersion,
    watch,
} from 'vue'
import { BButton, BIcon, BSkeleton } from 'buefy'

import EditorPane from './EditorPane.vue'
import FileExplorer from './FileExplorer.vue'
import FileMenu from './FileMenu.vue'
import type { CompiledModule } from './compileSfc'
import type { Problem } from './problems'
import ProblemsPanel from './ProblemsPanel.vue'
import SandboxPreview from './SandboxPreview.vue'
import StatePill from './StatePill.vue'
import UndoNote from './UndoNote.vue'
import { nameOfFile } from './project'
import type { FileAction } from './useFileActions'
import { useLearnProgress } from './useLearnProgress'
import { useBeside, useNarrow, usePhone, useWide } from './useMedia'
import type { LiveProject } from './useProject'
import type { LiveCode } from './useSfcCompiler'
import { useSteadyFocus } from './useSteadyFocus'
import { useTheme } from './docs'

/**
 * The code with its problems, and its result. For the Playground and the lessons.
 *
 * On a narrow screen it shows one of the two, and the page has the `ViewTabs` to choose.
 */
const props = defineProps<{
    project: LiveProject
    live: LiveCode
    /** None in a lesson, where the files are fixed. */
    fileActions?: FileAction[]
    /** Those that the solution changes, while it is open. */
    changedFiles?: string[]
    /** Where the list of files is open until the reader has chosen. `wide` is 1400 px. */
    explorerStart: 'always' | 'wide' | 'never'
    direction: 'row' | 'column'
    /** The part to show on a narrow screen: `code`, `result`, or another one of the page. */
    shown: string
    /** For all files. */
    readonly?: boolean
    /** Says why the open file is read-only. */
    readonlyHint?: string
    /** Name of this version of the files, such as the solution. Each has its own history. */
    version: string
    /** Id of what is in the slot `code-note`, if it says something about the editor. */
    noteId?: string
}>()

const emit = defineEmits<{ 'update:shown': [view: string] }>()

/** One list for all renders. The preview takes another one for other code, and loads again. */
const NOTHING: CompiledModule[] = []

/** Until then a phone has only the text of the lesson to load. */
const QUIET_TIME = 3000

// The page makes one object and keeps it
const { open, source } = props.project
const { held, isFromLink, compiled, session, failure, state, problems, run, preview } = props.live

const { onFramePointer } = useSteadyFocus()
const editor = ref<InstanceType<typeof EditorPane>>()
const isNarrow = useNarrow()
const isPhone = usePhone()
const isEnlarged = ref(false)
const { isLight } = useTheme()
const theme = computed(() => (isLight.value ? 'light' : 'dark'))
const buttonSize = computed(() => (isNarrow.value ? undefined : 'is-small'))

const isReadonly = computed(() => props.readonly || props.project.isLocked(open.value))
const LOCK_HINTS: Record<string, string> = {
    'main.ts': 'Read-only. This file starts the app.',
    '/package.json': `Read-only. StackBlitz installs these. Its Vue can be newer than ${vueVersion}, which runs here.`,
}
const hint = computed(() => {
    if (!isReadonly.value) return undefined
    return LOCK_HINTS[open.value] ?? props.readonlyHint ?? 'Read-only. You only need to import it.'
})

const fileProblems = computed(() => problems.value.filter(({ file }) => file === open.value))
async function showProblem({ file, line }: Problem) {
    if (file) open.value = file
    if (isNarrow.value) emit('update:shown', 'code')
    // The editor opens the file first
    await nextTick()
    editor.value?.goToLine(line ?? 1)
}

const fileList = computed(() => ({
    project: props.project,
    actions: props.fileActions ?? [],
    changedFiles: props.changedFiles ?? [],
    problemFiles: problems.value
        .filter(({ kind }) => kind !== 'warning')
        .flatMap(({ file }) => file ?? []),
}))

const explorer = ref<InstanceType<typeof FileExplorer>>()
const menu = ref<InstanceType<typeof FileMenu>>()
const filesButton = ref<InstanceType<typeof BButton>>()
const isBeside = useBeside()
const isWide = useWide()
const { progress, setExplorer } = useLearnProgress()
/** Where it has no room of its own, it covers the code until a file is chosen. */
const isOverlayOpen = ref(false)
const hasExplorer = computed(() => {
    if (isNarrow.value) return false
    if (!isBeside.value) return isOverlayOpen.value
    const { explorerStart } = props
    const isStart = explorerStart === 'always' || (explorerStart === 'wide' && isWide.value)
    return progress.value.explorer ?? isStart
})
function toggleExplorer() {
    if (isBeside.value) {
        setExplorer(!hasExplorer.value)
        return
    }
    isOverlayOpen.value = !isOverlayOpen.value
    if (isOverlayOpen.value) void nextTick(() => explorer.value?.focusOpenFile())
}
function closeOverlay() {
    if (!isOverlayOpen.value || isBeside.value) return
    isOverlayOpen.value = false
    ;(filesButton.value?.$el as HTMLElement).focus()
}

const nameOf = (name: string) => ({ 'aria-label': name, title: name })

/** Whether the editor, the compiler and the preview may load. */
const isStarted = ref(false)
watch(
    () => !isNarrow.value || ['code', 'result'].includes(props.shown),
    (isVisible) => {
        if (isVisible) isStarted.value = true
    },
    { immediate: true },
)
let timer: number | undefined
onMounted(() => {
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } }
    if (isStarted.value || connection?.saveData) return
    timer = window.setTimeout(() => {
        isStarted.value = true
        // The code compiles when the result is opened
        void props.live.prepare()
    }, QUIET_TIME)
})
onBeforeUnmount(() => window.clearTimeout(timer))

const cover = computed(() => {
    if (held.value) {
        return {
            title: 'This code came from a link.',
            text: 'It has not run yet. Read it first if you don’t know who made it.',
            action: 'Run the code',
        }
    }
    if (failure.value === 'unavailable') {
        return {
            title: 'The result could not load.',
            text: 'Check your connection. Your code is kept, and you can read on.',
            action: 'Try again',
        }
    }
    if (failure.value === 'left') {
        return {
            title: 'The result was closed.',
            text: 'The code tried to open another page. Links and other pages don’t work here.',
            action: 'Run again',
        }
    }
    return null
})

/** Hidden parts keep their size, because some components measure themselves when they start. */
const viewOf = (id: string) => ({
    id: `${id}-view`,
    ...(isNarrow.value
        ? {
              role: 'tabpanel',
              'aria-labelledby': `${id}-tab`,
              class: { 'is-invisible': props.shown !== id },
          }
        : { 'aria-label': id === 'code' ? 'Code' : 'Result' }),
})

function focusFiles() {
    if (explorer.value) void explorer.value.focusOpenFile()
    else menu.value?.focus()
}

const isResultOnly = computed(() => isNarrow.value && props.shown === 'result')
/** The last thing that can be undone, until the next edit. */
const undoOffer = shallowRef<{ message: string; onUndo: () => void; onClose: () => void }>()
watch(props.project.files, () => (undoOffer.value = undefined), { flush: 'sync' })

/**
 * Tells the reader what has happened, with a button to undo it.
 *
 * @param goBack - Where the focus goes afterwards. By default to the button that was pressed.
 */
function offerUndo(message: string, undo: () => void, goBack?: () => void) {
    const focused = document.activeElement
    // An entry of a menu is hidden by then
    const opener = focused?.closest('.dropdown')?.querySelector('button') ?? focused
    const close = async () => {
        undoOffer.value = undefined
        await nextTick()
        if (goBack) goBack()
        else (opener as HTMLElement | null)?.focus()
    }
    undoOffer.value = {
        message,
        onClose: close,
        onUndo: () => {
            undo()
            void close()
        },
    }
}

defineExpose({ focusEditor: () => editor.value?.focus(), focusFiles, offerUndo })
</script>

<style scoped>
.code-work {
    display: grid;
    gap: 0.75rem;
    height: 100%;
    min-height: 0;
}
.code-work.is-row {
    grid-template: minmax(0, 1fr) / minmax(0, 11fr) minmax(0, 9fr);
}
.code-work.is-column {
    grid-template: minmax(0, 1fr) minmax(0, 1fr) / minmax(0, 1fr);
}
@media (max-height: 760px) {
    .code-work.is-column {
        grid-template-rows: minmax(0, 3fr) minmax(0, 2fr);
    }
}
/* Else only the title of the result would be in the window */
@media (max-height: 620px) {
    .code-work.is-column {
        grid-template-rows: minmax(0, 1fr) minmax(0, 1fr);
    }
}
.code-work.is-enlarged {
    grid-template-rows: auto minmax(0, 1fr);
}
.is-enlarged > .is-code > :not(.code-work-head) {
    display: none;
}
.code-work.is-narrow {
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
}
.code-work.is-narrow > * {
    grid-area: 1 / 1;
    border-width: 0 0 1px;
    border-radius: 0;
}
.code-work-pane {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    border: 1px solid var(--bulma-border);
    border-radius: var(--bulma-radius-medium);
    background: var(--bulma-scheme-main);
}
.code-work-head {
    display: flex;
    flex: none;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.5rem;
    min-height: 2.875rem;
    padding: 0.375rem 0.5rem 0.375rem 0.875rem;
    border-bottom: 1px solid var(--bulma-border-weak);
}
.code-work-head h2 {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    margin-right: auto;
    color: var(--bulma-text-strong);
    font-size: var(--text-sm);
    font-weight: 700;
    white-space: nowrap;
}
.code-work-head :deep(.button.is-ghost:not([disabled])) {
    color: var(--bulma-text);
}
.code-work-file {
    margin-right: auto;
}
.code-work-files {
    position: relative;
    display: flex;
    flex: 1;
    min-height: 0;
}
.code-work-files > .is-over {
    position: absolute;
    z-index: 5;
    inset: 0 auto 0 0;
    box-shadow: 8px 0 24px rgba(26, 21, 35, 0.18);
}
.code-work-editor {
    flex: 1;
    min-width: 0;
    min-height: 0;
}
/* `hidden` would be the scroll container of the mark below, and `clip` is none */
.code-work-pane.is-result {
    overflow: visible;
    overflow: clip;
}
.code-work-origin {
    position: sticky;
    z-index: 5;
    top: 0;
    flex: none;
    padding: 0.25rem 0.875rem;
    border-bottom: 1px solid var(--bulma-border-weak);
    color: var(--bulma-text-strong);
    background: color-mix(in srgb, var(--bulma-warning) 25%, var(--bulma-scheme-main));
    font-size: var(--text-xs);
    font-weight: 600;
}
/* Below the tabs, which are sticky too */
.is-narrow .code-work-origin {
    top: 3.8125rem;
}
.code-work-result {
    position: relative;
    flex: 1;
    min-height: 0;
}
.code-work-result iframe {
    transition: opacity 120ms;
}
.code-work-result.is-stale iframe {
    opacity: 0.55;
}
.code-work-cover,
.code-work-loading {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    background: var(--bulma-scheme-main);
}
.code-work-cover {
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    padding: 1.5rem;
    text-align: center;
}
.code-work-cover p {
    max-width: 24rem;
}
.code-work-loading {
    gap: 1rem;
    padding: 1.5rem;
}
</style>
