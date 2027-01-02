<template>
    <div ref="workbench" class="learn-workbench" :style="{ '--learn-top': `${top}px` }">
        <!-- The one of the lesson is hidden with it -->
        <h1 v-if="isNarrow && shown !== 'lesson'" class="is-sr-only">{{ title }}</h1>
        <ViewTabs
            v-if="isNarrow"
            ref="tabs"
            v-model="shown"
            label="Parts of the lesson"
            :views="views" />
        <div
            v-show="!isNarrow || shown === 'lesson'"
            id="lesson-view"
            class="learn-text"
            v-bind="isNarrow ? { role: 'tabpanel', 'aria-labelledby': 'lesson-tab' } : {}">
            <slot name="text" />
        </div>
        <div class="learn-work" :class="{ 'is-away': isNarrow && shown === 'lesson' }">
            <CodeWork
                ref="codeWork"
                :project="project"
                :live="live"
                :explorer-start="ownPaths.length > 1 ? 'wide' : 'never'"
                direction="column"
                v-model:shown="shown"
                :readonly="isSolution"
                :readonly-hint="isSolution ? 'Read-only. This is the solution.' : undefined"
                :changed-files="isSolution ? solutionFiles : undefined"
                :version="isSolution ? 'solution' : 'own'"
                :note-id="isSolution ? 'solution-note' : undefined">
                <template #code-actions>
                    <b-button
                        type="is-ghost"
                        :size="buttonSize"
                        icon-left="restore"
                        title="Reset"
                        aria-label="Reset"
                        :label="isPhone ? undefined : 'Reset'"
                        :disabled="isSolution"
                        @click="reset" />
                    <b-button
                        :size="buttonSize"
                        :icon-left="isSolution ? 'arrow-left' : 'lightbulb-on-outline'"
                        :label="isSolution ? 'Back to my code' : 'Show solution'"
                        :aria-label="isSolution ? 'Back to my code' : 'Show solution'"
                        @click="toggleSolution" />
                    <ActionMenu
                        label="Open in…"
                        :icon="isPhone ? 'open-in-new' : undefined"
                        :is-short="isPhone"
                        :size="buttonSize"
                        :actions="places"
                        @open="prepareStackBlitz" />
                </template>
                <template #code-note>
                    <p v-if="isSolution" id="solution-note" class="learn-note">
                        This is the solution. You can read it but not change it. Your own code is
                        kept.
                    </p>
                </template>
            </CodeWork>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { BButton, useToast } from 'buefy'

import ActionMenu from './ActionMenu.vue'
import CodeWork from './CodeWork.vue'
import { handOver, NOT_STORED } from './handOver'
import { prepareStackBlitz } from './openInStackBlitz'
import { changedFiles, readFiles } from './project'
import type { Project } from './project'
import { tabStorage } from './storage'
import { useNarrow, usePhone } from './useMedia'
import { useProject } from './useProject'
import { useScrollPadding } from './useScrollPadding'
import { useSfcCompiler } from './useSfcCompiler'
import { useStackBlitz } from './useStackBlitz'
import ViewTabs from './ViewTabs.vue'

/**
 * The text of a lesson next to its code and result. On a narrow screen they are three tabs. The
 * slot `text` has the lesson.
 */
const props = defineProps<{
    /** The files that the reader starts with. */
    start: Project
    solution: Project
    /** Keeps the reader's code for this tab of the browser, also when the page loads again. */
    storageKey: string
    /** Title of the lesson, for the Playground and StackBlitz. */
    title: string
    /** The file that the editor shows first, if it isn't the app. */
    open?: string
    /** Files that the lesson gives and the reader only uses. */
    readonly?: string[]
}>()

/** Pause after the last edit before the code is stored. */
const SAVE_DELAY = 1000
const STORAGE_VERSION = 1

const NUMBERS = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight']

const router = useRouter()
const isNarrow = useNarrow()
const isPhone = usePhone()
const buttonSize = computed(() => (isNarrow.value ? undefined : 'is-small'))
const shown = ref('lesson')

/** The reader's code as it is stored: only the files that differ from the start. */
function readStored(): { files: Project; open?: string } {
    try {
        const { v, files, open } = JSON.parse(tabStorage.get(props.storageKey) ?? '')
        const changed = v === STORAGE_VERSION && readFiles(files)
        if (changed) {
            // Another release may have had other files in this lesson
            const known = Object.entries(changed).filter(([path]) => path in props.start)
            return {
                files: { ...props.start, ...Object.fromEntries(known) },
                open: typeof open === 'string' ? open : undefined,
            }
        }
    } catch {
        // Nothing stored, or not by this version
    }
    return { files: props.start }
}

const stored = readStored()
/** The reader's files, also while the solution is open. */
let ownFiles = stored.files
/** The one that was open before the solution. */
let ownOpen = stored.open ?? props.open
const project = useProject(ownFiles, { open: ownOpen, readonly: props.readonly })
const live = useSfcCompiler(project.files, {
    paused: computed(() => isNarrow.value && shown.value === 'lesson'),
})

const ownPaths = Object.keys(props.start)
const allOfThem =
    ownPaths.length > 2 ? `All ${NUMBERS[ownPaths.length - 2]} files are` : 'Both files are'
const RESET_MESSAGE = `${ownPaths.length > 1 ? allOfThem : 'The code is'} as ${
    ownPaths.length > 1 ? 'they were' : 'it was'
} at the start of the lesson.`
const solutionFiles = changedFiles(props.start, props.solution)

const views = computed(() => {
    const { code, result } = live.notes.value
    return [
        { id: 'lesson', label: 'Lesson' },
        { id: 'code', label: 'Code', note: code },
        { id: 'result', label: 'Result', note: result },
    ]
})

const isSolution = ref(false)
function toggleSolution() {
    if (isSolution.value) {
        isSolution.value = false
        project.load(ownFiles, ownOpen)
    } else {
        ownOpen = project.open.value
        isSolution.value = true
        // The reader compares the same file, or finds the one that has the answer
        const isAnswer = solutionFiles.includes(ownOpen)
        project.load(props.solution, isAnswer ? ownOpen : solutionFiles[0])
    }
    live.restart()
}

let timer: number | undefined
function save() {
    window.clearTimeout(timer)
    const paths = changedFiles(ownFiles, props.start)
    const files = Object.fromEntries(paths.map((path) => [path, ownFiles[path]]))
    const open = isSolution.value ? ownOpen : project.open.value
    const text = JSON.stringify({ v: STORAGE_VERSION, files, open })
    tabStorage.set(props.storageKey, paths.length ? text : null)
}
watch(
    project.files,
    (files) => {
        if (isSolution.value) return
        ownFiles = files
        window.clearTimeout(timer)
        timer = window.setTimeout(save, SAVE_DELAY)
    },
    // At once, because `isSolution` can change next
    { flush: 'sync' },
)

const codeWork = ref<InstanceType<typeof CodeWork>>()
function reset() {
    const before = [ownFiles, project.open.value] as const
    const isChanged = changedFiles(ownFiles, props.start).length > 0
    project.load(props.start, project.open.value)
    live.restart()
    save()
    if (!isChanged) return
    codeWork.value?.offerUndo(RESET_MESSAGE, () => {
        project.load(...before)
        live.restart()
    })
}

/** The reader's own files. Stored first, because a phone may drop this page for the next one. */
function getFiles() {
    save()
    return ownFiles
}

const openStackBlitz = useStackBlitz()
const toast = useToast()
const places = [
    {
        label: 'Playground',
        icon: 'flask-outline',
        run: () => {
            const isStored = handOver({
                files: getFiles(),
                open: project.open.value,
                from: `your code from the lesson “${props.title}”`,
            })
            if (!isStored) {
                toast.open({ message: NOT_STORED, type: 'is-danger' })
                return
            }
            void router.push({ name: 'playground' })
        },
    },
    {
        label: 'StackBlitz',
        note: 'another site, new tab',
        icon: 'open-in-new',
        run: () => openStackBlitz(getFiles(), props.title),
    },
]

const tabs = ref<InstanceType<typeof ViewTabs> | null>(null)
useScrollPadding(computed(() => tabs.value?.$el))

const workbench = ref<HTMLElement>()
/** How far the page is from the top of the window. The code and the result fill the rest. */
const top = ref(0)
const measure = () => (top.value = Math.max(0, workbench.value!.getBoundingClientRect().top))

let lessonScroll = 0
watch(shown, async (view, last) => {
    if (last === 'lesson') lessonScroll = window.scrollY
    await nextTick()
    const start = window.scrollY + workbench.value!.getBoundingClientRect().top
    // The tabs stay where they are, and the reader finds the lesson as they left it
    if (view === 'lesson') window.scrollTo(0, lessonScroll)
    else if (lessonScroll > start) window.scrollTo(0, start)
})

let observer: ResizeObserver | undefined
onMounted(() => {
    measure()
    // On an old release, the banner above appears when the list of versions has loaded
    observer = new ResizeObserver(measure)
    observer.observe(document.body)
    live.restart()
    window.addEventListener('scroll', measure, { passive: true })
    window.addEventListener('resize', measure)
    window.addEventListener('pagehide', save)
})
onBeforeUnmount(() => {
    save()
    observer?.disconnect()
    window.removeEventListener('scroll', measure)
    window.removeEventListener('resize', measure)
    window.removeEventListener('pagehide', save)
})

/** More than it ever takes until the code can have the focus. */
const MAX_FRAMES = 60

/** Puts the cursor in the code, which is a tab of its own on a narrow screen. */
async function focusCode() {
    if (isNarrow.value) shown.value = 'code'
    await nextTick()
    const code = workbench.value?.querySelector('#code-view')
    // With reduced motion, the site's short transitions show the tab one element per frame, from
    // the outside in, and what is still hidden can't have the focus
    for (let frame = 0; frame < MAX_FRAMES; frame++) {
        codeWork.value?.focusEditor()
        if (!code || code.contains(document.activeElement)) return
        await new Promise(requestAnimationFrame)
    }
}

defineExpose({ getFiles, focusCode })
</script>

<style scoped>
.learn-workbench {
    display: grid;
    grid-template-columns: minmax(22rem, 40%) minmax(0, 1fr);
    align-items: start;
}
.learn-text {
    min-width: 0;
    padding: 2rem 2.5rem 3rem;
}
.learn-work {
    position: sticky;
    top: 0;
    min-width: 0;
    height: calc(100dvh - var(--learn-top));
    min-height: 24rem;
    padding: 0.75rem;
    border-left: 1px solid var(--bulma-border-weak);
    background: var(--color-bg-raised);
}
.learn-note {
    flex: none;
    padding: 0.375rem 0.875rem;
    color: var(--bulma-text-strong);
    background: hsla(var(--bulma-info-h), var(--bulma-info-s), var(--bulma-info-l), 0.14);
    font-size: 0.8125rem;
}
/* On a low window the end of the result is below it until the reader scrolls */
@media (min-width: 1024px) and (max-height: 760px) {
    .learn-work {
        min-height: 32rem;
    }
}
/* The code gets its 80 columns next to the list of files */
@media (min-width: 1280px) {
    .learn-workbench {
        grid-template-columns: minmax(0, 36%) minmax(0, 1fr);
    }
}
@media (max-width: 1023px) {
    .learn-workbench {
        display: block;
    }
    .learn-text {
        padding: 1.5rem 1rem 3rem;
    }
    .learn-work {
        position: static;
        /* The tabs are above it */
        height: calc(100dvh - 3.8125rem);
        padding: 0;
        border: 0;
    }
    /* Not `display: none`, because some components measure themselves when they start */
    .learn-work.is-away {
        position: fixed;
        z-index: -1;
        inset: 0;
        visibility: hidden;
    }
}
</style>
