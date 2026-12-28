<template>
    <LessonBar :lesson="lesson" />
    <LearnWorkbench
        v-if="content"
        ref="workbench"
        :start="content.start"
        :solution="content.solution"
        :storage-key="`buefy-learn-code:${lesson.id}`"
        :title="lesson.title"
        :open="lesson.open"
        :readonly="lesson.readonly">
        <template #text>
            <article class="lesson">
                <h1 ref="heading" class="title" tabindex="-1">{{ lesson.title }}</h1>
                <p class="lesson-meta">
                    <b-icon aria-hidden="true" icon="clock-outline" size="is-small" />
                    About {{ lesson.minutes }} minutes
                    <span aria-hidden="true">·</span>
                    <span>
                        Uses
                        <template v-for="(page, index) in lesson.components" :key="page.path">
                            <template v-if="index">{{
                                index === lesson.components.length - 1 ? ' and ' : ', '
                            }}</template>
                            <router-link :to="page.path">{{ page.title }}</router-link>
                        </template>
                    </span>
                </p>
                <b-message
                    v-if="lesson.id === lessons[0].id && !progress.knowsPage"
                    type="is-info"
                    title="How this page works"
                    aria-close-label="Close"
                    @close="dismissIntro">
                    Change the code in the editor. The result follows by itself. Tick each line
                    under “Check that it works” when you have tried it.
                </b-message>
                <component :is="content.text" />
                <DocsPager :menu="way" />
                <p v-if="isEndOfWay" class="lesson-end">
                    <template v-if="isTrackDone(lesson.track)">
                        <router-link :to="certificateOf(lesson.track.id)">
                            Your certificate for {{ lesson.track.title }}
                        </router-link>
                        <router-link v-if="isAllDone()" :to="certificateOf('all')">
                            Your certificate for all of Learn
                        </router-link>
                    </template>
                    <template v-else>
                        This is the last lesson. There is a certificate when all
                        {{ others.length }} lessons of the track are done.
                    </template>
                </p>
                <ImproveThis :github-path="route.meta.githubPath" />
            </article>
        </template>
    </LearnWorkbench>
    <div v-else class="lesson lesson-loading">
        <h1 class="title">{{ lesson.title }}</h1>
        <b-message v-if="hasFailed" type="is-warning">
            <p class="mb-3">The lesson could not load. Check your connection.</p>
            <b-button label="Try again" @click="reload" />
        </b-message>
    </div>
</template>

<script lang="ts">
/** Whether the reader comes from another lesson, which looks much like this one. */
let hasSeenLesson = false
</script>

<script setup lang="ts">
import { markRaw, nextTick, onMounted, provide, ref, shallowRef } from 'vue'
import type { Component } from 'vue'
import { useRoute } from 'vue-router'
import { BButton, BIcon, BMessage } from 'buefy'

import { DocsPager, ImproveThis } from '@/learn/docs'
import { lessons, lessonsOf } from '@/data/learn'
import type { Lesson } from '@/data/learn'
import { LESSON } from '@/learn/checks/lesson'
import LearnWorkbench from '@/learn/LearnWorkbench.vue'
import LessonBar from '@/learn/LessonBar.vue'
import type { Project } from '@/learn/project'
import { useLearnProgress } from '@/learn/useLearnProgress'

/** Every lesson. The template makes a new one for each address. */
const texts = import.meta.glob<Component>('./lessons/*/*/Text.vue', { import: 'default' })
const code = import.meta.glob<string>(
    ['./lessons/*/*/**/*.{vue,ts,js,css}', '!./lessons/*/*/Text.vue'],
    { query: '?raw', import: 'default' },
)

/** Loads the files in a folder. Their paths start there. */
async function loadFiles(folder: string): Promise<Project> {
    const paths = Object.keys(code).filter((path) => path.startsWith(folder))
    const texts = await Promise.all(paths.map((path) => code[path]()))
    return Object.fromEntries(paths.map((path, index) => [path.slice(folder.length), texts[index]]))
}

/** Folder in the one of the lesson. */
const SOLUTION = 'solution/'

const route = useRoute()
const lesson = lessons.find(({ page }) => page === route.name)!
const { progress, isDone, isTrackDone, isAllDone, finish, dismissIntro } = useLearnProgress()

const heading = ref<HTMLElement>()
const workbench = ref<InstanceType<typeof LearnWorkbench>>()
const content = shallowRef<{ text: Component; start: Project; solution: Project }>()
const hasFailed = ref(false)
const reload = () => window.location.reload()

const others = lessonsOf(lesson.track)
const following = others[lesson.number]
const hasCompletedTrack = ref(false)

/** The lessons before and after this one. A side path is not where the others lead to. */
const isSide = ({ track }: Lesson) => track.level === 'side'
const pages = lessons.filter((other) => isSide(other) === isSide(lesson)).map(({ page }) => page)
const way = [{ category: '', pages }]
const isEndOfWay = pages.at(-1) === lesson.page
const certificateOf = (track: string) => ({ name: 'learn/certificate', query: { track } })

provide(LESSON, {
    title: lesson.title,
    trackId: lesson.track.id,
    get isAllDone() {
        return isAllDone()
    },
    // Readers can leave lessons out, and then the last one is not the end
    get next() {
        return following ?? others.find(({ id }) => id !== lesson.id && !isDone(id))
    },
    // Somebody who does a finished track again goes on to the next lesson
    get isEnd() {
        return isTrackDone(lesson.track) && (hasCompletedTrack.value || !following)
    },
    builds: lesson.track.builds,
    getFiles: () => workbench.value!.getFiles(),
    finish() {
        const wasDone = isTrackDone(lesson.track)
        finish(lesson.id)
        hasCompletedTrack.value ||= !wasDone && isTrackDone(lesson.track)
    },
})

onMounted(async () => {
    const isNext = hasSeenLesson
    hasSeenLesson = true
    const folder = `./lessons/${lesson.folder}`
    try {
        const [text, files] = await Promise.all([
            texts[`${folder}/Text.vue`](),
            loadFiles(`${folder}/`),
        ])
        const isSolution = ([path]: [string, string]) => path.startsWith(SOLUTION)
        const entries = Object.entries(files)
        const start = Object.fromEntries(entries.filter((entry) => !isSolution(entry)))
        // It has only the files that differ
        const answers = entries
            .filter(isSolution)
            .map(([path, code]) => [path.slice(SOLUTION.length), code])
        content.value = {
            text: markRaw(text),
            start,
            solution: { ...start, ...Object.fromEntries(answers) },
        }
    } catch (error) {
        console.error(error)
        hasFailed.value = true
        return
    }
    if (!isNext) return
    // Otherwise a screen reader says nothing about the new page
    await nextTick()
    heading.value?.focus({ preventScroll: true })
})
</script>

<style scoped>
.lesson {
    max-width: 36rem;
    margin: 0 0 0 auto;
}
.lesson-loading {
    min-height: 100vh;
    margin: 0;
    padding: 2rem 2.5rem;
}
.lesson h1.title {
    margin-bottom: 0.5rem;
    font-size: 2rem;
}
.lesson h1:focus {
    outline: none;
}
.lesson-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem 0.5rem;
    margin-bottom: 1.5rem;
    color: var(--color-text-muted);
    font-size: 0.875rem;
}
.lesson-meta a {
    color: var(--color-link-text);
    text-decoration: underline;
}
.lesson-end {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1.5rem;
    margin-top: 1rem;
}
.lesson-end a {
    color: var(--color-link-text);
    text-decoration: underline;
}
.lesson :deep(.content h2) {
    margin-top: 2rem;
    font-size: 1.25rem;
    font-weight: 800;
}
.lesson :deep(.content :is(p, li) a) {
    color: var(--color-link-text);
    text-decoration: underline;
}
.lesson :deep(.content pre) {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
}
.lesson :deep(kbd) {
    padding: 0 0.35em;
    border: 1px solid var(--bulma-border);
    border-bottom-width: 2px;
    border-radius: 4px;
    font-family: var(--font-mono);
    font-size: 0.8125em;
}
.lesson :deep(.learn-hint) {
    margin: 1.5rem 0;
    padding: 0 1rem;
    border: 1px solid var(--bulma-border);
    border-radius: var(--bulma-radius);
}
.lesson :deep(.learn-hint[open]) {
    padding-bottom: 0.75rem;
}
.lesson :deep(.learn-hint summary) {
    padding: 0.75rem 0;
    color: var(--bulma-text-strong);
    font-weight: 700;
    cursor: pointer;
}
@media (max-width: 1023px) {
    .lesson {
        margin-right: auto;
    }
    .lesson-loading {
        padding: 1.5rem 1rem;
    }
}
</style>
