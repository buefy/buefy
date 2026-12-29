<template>
    <div class="learn-home">
        <div class="container">
            <header class="learn-hero">
                <div>
                    <h1>{{ meta.title }}</h1>
                    <p class="learn-lead">{{ lead }}</p>
                    <p v-if="isAllDone()" class="learn-start mb-4">
                        <router-link :to="certificateOf('all')">
                            Your certificate for all of Learn
                        </router-link>
                    </p>
                    <p class="learn-start">
                        <b-button
                            tag="router-link"
                            :to="start.to"
                            type="is-primary"
                            size="is-medium"
                            :label="start.label" />
                        <router-link v-if="start.to !== PLAYGROUND" :to="PLAYGROUND">
                            Open the Playground
                        </router-link>
                    </p>
                </div>
                <try-button />
            </header>

            <section aria-labelledby="tracks">
                <h2 id="tracks" class="is-sr-only">Tracks</h2>
                <fieldset class="learn-who">
                    <legend>Where are you starting from?</legend>
                    <div class="learn-who-options">
                        <label v-for="{ id, label } in situations" :key="id">
                            <input
                                type="radio"
                                name="who"
                                :value="id"
                                :checked="id === progress.who"
                                @change="setWho(id)" />
                            <span>{{ label }}</span>
                        </label>
                    </div>
                    <p class="learn-advice" role="status">
                        <template v-if="situation">
                            {{ situation.advice }}
                            <a
                                v-if="situation.link"
                                :href="situation.link.href"
                                target="_blank"
                                rel="noopener noreferrer"
                                >{{ situation.link.label
                                }}<span class="is-sr-only"> (opens in a new tab)</span></a
                            >
                        </template>
                        <template v-else>
                            Your answer marks where to start in the list below. All
                            {{ lessons.length }} lessons together take about {{ allTime }}, and
                            nobody has to do all of them.
                        </template>
                    </p>
                </fieldset>

                <section
                    v-for="{ level, title, note, rows: items } in levels"
                    :key="level"
                    class="learn-level"
                    :aria-labelledby="`level-${level}`">
                    <h3 :id="`level-${level}`">
                        {{ title }}<span v-if="note">{{ note }}</span>
                    </h3>
                    <ul>
                        <li
                            v-for="{ track, items: own, doneCount, next, minutes, needs } in items"
                            :id="track.id"
                            :key="track.id"
                            class="learn-track"
                            :class="{ 'is-open': openTrack === track.id, 'is-ready': track.ready }">
                            <!-- The button does the same for a keyboard -->
                            <div class="learn-track-row" @click="toggle(track)">
                                <div>
                                    <h4>
                                        <button
                                            v-if="track.ready"
                                            type="button"
                                            :aria-expanded="openTrack === track.id"
                                            :aria-controls="`${track.id}-lessons`"
                                            @click.stop="toggle(track)">
                                            {{ track.title }}
                                        </button>
                                        <template v-else>{{ track.title }}</template>
                                    </h4>
                                    <p v-if="situation?.marks[track.id] && !doneCount">
                                        <strong class="learn-mark">{{
                                            situation.marks[track.id]
                                        }}</strong>
                                    </p>
                                    <p>{{ track.shows }}</p>
                                </div>
                                <!-- eslint-disable vue/no-v-html -- made by `generate:learn-cuts`
                                     from our own solutions, with only the elements on its list -->
                                <div
                                    class="learn-cut is-app"
                                    inert
                                    aria-hidden="true"
                                    v-html="cuts[track.id]" />
                                <!-- eslint-enable vue/no-v-html -->
                                <p v-if="!track.ready" class="learn-numbers is-planned">
                                    <span>Not written yet</span>
                                </p>
                                <p v-else-if="!next" class="learn-numbers">
                                    <span class="learn-done">
                                        <b-icon aria-hidden="true" icon="check" size="is-small" />
                                        All {{ own.length }} done
                                    </span>
                                    <router-link
                                        :to="certificateOf(track.id)"
                                        :aria-label="`Your certificate for ${track.title}`"
                                        @click.stop
                                        >Your certificate</router-link
                                    >
                                </p>
                                <p v-else-if="doneCount" class="learn-numbers">
                                    <span>{{ doneCount }} of {{ own.length }} done</span>
                                    {{ minutes }} min left
                                    <progress
                                        class="progress is-success"
                                        aria-hidden="true"
                                        :value="doneCount"
                                        :max="own.length" />
                                </p>
                                <p v-else class="learn-numbers">
                                    <span>{{ count(own.length, 'lesson') }}</span> {{ minutes }} min
                                </p>
                            </div>
                            <div
                                v-if="track.ready"
                                v-show="openTrack === track.id"
                                :id="`${track.id}-lessons`"
                                class="learn-track-body">
                                <ol>
                                    <li v-for="lesson in own" :key="lesson.id">
                                        <router-link :to="{ name: lesson.page }">
                                            <span class="learn-number" aria-hidden="true">
                                                <b-icon
                                                    v-if="isDone(lesson.id)"
                                                    aria-hidden="true"
                                                    icon="check"
                                                    size="is-small" />
                                                <template v-else>{{ lesson.number }}</template>
                                            </span>
                                            <span class="learn-lesson-title">
                                                {{ lesson.title }}
                                                <span v-if="isDone(lesson.id)" class="is-sr-only"
                                                    >(done)</span
                                                >
                                            </span>
                                            <span class="learn-minutes"
                                                >{{ lesson.minutes }} min</span
                                            >
                                        </router-link>
                                    </li>
                                </ol>
                                <p v-if="needs.length">Best after: {{ needs.join(', ') }}.</p>
                                <p class="learn-start">
                                    <b-button
                                        v-if="next"
                                        tag="router-link"
                                        :to="{ name: next.page }"
                                        class="learn-quiet"
                                        :label="
                                            doneCount
                                                ? `Continue with lesson ${next.number}`
                                                : `Start ${track.title}`
                                        " />
                                    <template v-else>
                                        <b-button
                                            tag="router-link"
                                            :to="certificateOf(track.id)"
                                            class="learn-quiet"
                                            label="Your certificate" />
                                        <router-link :to="{ name: own[0].page }">
                                            Do it again
                                        </router-link>
                                    </template>
                                </p>
                            </div>
                        </li>
                    </ul>
                </section>

                <p v-if="isStored" class="learn-foot">
                    <span>
                        Your progress is saved in this browser and nowhere else. There are no
                        accounts.
                    </span>
                    <button
                        v-if="hasProgress || progress.who || progress.name !== undefined"
                        type="button"
                        @click="forgetAll">
                        Forget my progress
                    </button>
                </p>
            </section>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import type { RouteLocationRaw } from 'vue-router'
import { BButton, BIcon, useSnackbar } from 'buefy'

import { lessons, lessonsOf, tracks } from '@/data/learn'
import type { LearnTrack, Lesson } from '@/data/learn'
import learnCuts from '@/data/learn-cuts.json'
import { routes } from '@/learn/docs'
import { useLearnProgress } from '@/learn/useLearnProgress'

import TryButton from './TryButton.vue'

/** The start page of Learn. It must stay small, so nothing of the editor belongs here. */
const meta = routes.learn
const snackbar = useSnackbar()
const { progress, isStored, isDone, isAllDone, setWho, forget } = useLearnProgress()

/** The finished result of each track, as HTML. Buefy's stylesheet does the rest. */
const cuts: Record<string, string> = learnCuts

const PLAYGROUND: RouteLocationRaw = { name: 'playground' }
const LEVELS = [
    { level: 1, title: 'Start here' },
    { level: 2, title: 'Build things', note: 'in any order' },
    { level: 3, title: 'Make it yours' },
    { level: 4, title: 'Put it together' },
    { level: 'side', title: 'Coming from Vue 2', note: 'only if you have an old app' },
]

const count = (number: number, word: string) => `${number} ${word}${number === 1 ? '' : 's'}`
const minutesOf = (items: { minutes: number }[]) =>
    items.reduce((sum, { minutes }) => sum + minutes, 0)
const hours = Math.round(minutesOf(lessons) / 60)
const allTime = hours > 1 ? `${hours} hours` : 'an hour'

const rows = computed(() =>
    tracks.map((track) => {
        const items = lessonsOf(track)
        const left = items.filter(({ id }) => !isDone(id))
        return {
            track,
            items,
            doneCount: items.length - left.length,
            next: left[0] as Lesson | undefined,
            /** Of the lessons that are left. */
            minutes: minutesOf(left),
            needs: tracks
                .filter(({ id, ready }) => ready && track.needs?.includes(id))
                .map(({ title }) => title),
        }
    }),
)
const levels = computed(() =>
    LEVELS.map((level) => ({
        ...level,
        rows: rows.value.filter(({ track }) => track.level === level.level),
    })).filter(({ rows }) => rows.length),
)
/** Those with lessons, in the order of the page. */
const written = computed(() =>
    levels.value.flatMap(({ rows }) => rows).filter(({ track }) => track.ready),
)
const hasProgress = computed(() => written.value.some(({ doneCount }) => doneCount))

const certificateOf = (track: string) => ({ name: 'learn/certificate', query: { track } })

/** The last day with a lesson of the track. */
const lastDay = (items: Lesson[]) =>
    items.map(({ id }) => progress.value.at[id] ?? '').reduce((a, b) => (a > b ? a : b))
/** The track that the reader is in, or the one to go on with. None when all are done. */
const current = computed(() => {
    const [inWork] = written.value
        .filter(({ doneCount, next }) => doneCount && next)
        .sort((a, b) => lastDay(b.items).localeCompare(lastDay(a.items)))
    if (inWork) return inWork
    // Nobody needs a side path because they have done the rest
    const open = written.value.filter(({ track, next }) => next && track.level !== 'side')
    const last = written.value.map(({ next }) => !next).lastIndexOf(true)
    return open.find((row) => written.value.indexOf(row) > last) ?? open[0]
})

/** The first lesson of a track, once it is written. */
const startOf = (id: string) => lessons.find(({ track }) => track.id === id && track.ready)
const basics = startOf('first-steps')
const form = startOf('build-a-form')
const ownComponents = startOf('your-own-components')
const fromVue2 = startOf('from-vue-2')

/** What the reader can say about themselves. The texts name only tracks that are written. */
const situations: {
    id: string
    label: string
    advice: string
    link?: { label: string; href: string }
    /** None starts with the first lesson of all. */
    start?: Lesson | { label: string; to: RouteLocationRaw }
    /** What the list says next to a track, by its id. */
    marks: Record<string, string>
}[] = [
    {
        id: 'new',
        label: 'I’m new to Vue components',
        advice:
            (basics
                ? 'Start with First steps, then build the sign-up form.'
                : 'Start with the sign-up form.') +
            ' You need a little HTML and JavaScript. For Vue itself, the Vue tutorial is the better teacher.',
        link: { label: 'Vue tutorial', href: 'https://vuejs.org/tutorial/' },
        start: basics ?? form,
        marks: basics
            ? { 'first-steps': 'Start here', 'build-a-form': 'Then this' }
            : { 'build-a-form': 'Start here' },
    },
    {
        id: 'vue',
        label: 'I know Vue but not Buefy',
        advice:
            'Start with the sign-up form.' +
            (basics
                ? ' You can skip First steps, except its last lesson, on Bulma’s classes.'
                : ''),
        start: form,
        marks: {
            'first-steps': `Only lesson ${basics && lessonsOf(basics.track).length}`,
            'build-a-form': 'Start here',
        },
    },
    {
        id: 'other',
        label: 'I’ve used another component library',
        advice:
            'Try things out in the Playground first. Each component’s page lists its props, events and slots.' +
            (ownComponents ? ' When you want more structure, do Build your own components.' : ''),
        start: { label: 'Open the Playground', to: PLAYGROUND },
        marks: { 'your-own-components': 'After the Playground' },
    },
    {
        id: 'vue2',
        label: 'I have an app on Buefy for Vue 2',
        advice:
            'Most names haven’t changed. ' +
            (fromVue2
                ? `Do the ${count(lessonsOf(fromVue2.track).length, 'Vue 2 lesson')}`
                : 'Read the migration guide') +
            ', then paste some of your old code into the Playground and see what it complains about.',
        start: fromVue2 ?? {
            label: 'Open the migration guide',
            to: { name: 'documentation/migration' },
        },
        marks: {
            'from-vue-2': 'Start here',
            'your-own-components': fromVue2 ? 'Then this' : 'After the guide',
            'first-steps': 'Skip',
        },
    },
]
const situation = computed(() => situations.find(({ id }) => id === progress.value.who))

/** The one button that says what to do now. */
const start = computed((): { label: string; to: RouteLocationRaw } => {
    if (hasProgress.value) {
        if (!current.value) return { label: 'Open the Playground', to: PLAYGROUND }
        const { doneCount, next, track } = current.value
        return {
            label: doneCount
                ? `Continue with lesson ${next!.number}: ${next!.title}`
                : `Next track: ${track.title}`,
            to: { name: next!.page },
        }
    }
    const first = situation.value?.start
    if (!first) return { label: 'Start the first lesson', to: { name: lessons[0].page } }
    return 'to' in first
        ? first
        : { label: `Start with ${first.track.title}`, to: { name: first.page } }
})

const listOf = new Intl.ListFormat('en-GB')
const lead = computed(() => {
    if (!hasProgress.value) return meta.subtitle
    const finished = written.value.filter(({ next }) => !next).map(({ track }) => track.title)
    if (!current.value) return `You’ve finished all of Learn: ${count(finished.length, 'track')}.`
    const sentences = []
    if (finished.length) {
        const names = finished.length > 3 ? `${finished.length} tracks` : listOf.format(finished)
        sentences.push(`You’ve finished ${names}.`)
    }
    const { track, items, doneCount, minutes } = current.value
    if (doneCount) {
        sentences.push(
            `In ${track.title} you’ve done ${doneCount} of ${items.length} lessons.`,
            `The rest takes about ${minutes} minutes.`,
        )
    }
    return sentences.join(' ')
})

/** One at a time, or the page would be six screens long on a phone. */
const openTrack = ref(hasProgress.value ? current.value?.track.id : undefined)
function toggle({ id, ready }: LearnTrack) {
    if (ready) openTrack.value = openTrack.value === id ? undefined : id
}
const route = useRoute()
watch(
    () => route.hash.slice(1),
    (id) => {
        // From the name of the track above a lesson
        if (tracks.some((track) => track.id === id && track.ready)) openTrack.value = id
    },
    { immediate: true },
)

function forgetAll() {
    const undo = forget()
    snackbar.open({
        message: 'Progress forgotten.',
        actionText: 'Undo',
        duration: 8000,
        onAction: undo,
    })
}
</script>

<style lang="scss" src="./learnApp.scss"></style>

<style scoped>
/* Three sizes of type: the headline, the titles of the tracks, and text. Muted text is only for
   numbers. */
.learn-home {
    overflow-x: clip;
    padding: 0 1.5rem 4rem;
}
/* The site sets no color scheme, so the browser would draw white controls on a dark page */
:is([data-theme='dark'], [data-theme='night']) .learn-home {
    color-scheme: dark;
}
@media (prefers-color-scheme: dark) {
    :root:not([data-theme]) .learn-home {
        color-scheme: dark;
    }
}
.learn-home :where(a:not(.button)) {
    color: var(--color-link-text);
    text-decoration: underline;
    text-underline-offset: 0.15em;
}
.learn-hero {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 27rem);
    align-items: center;
    gap: 2rem 4rem;
    padding: 3.5rem 0 3rem;
    border-bottom: 2px solid var(--bulma-text-strong);
}
.learn-hero h1 {
    max-width: 12em;
    color: var(--bulma-text-strong);
    font-size: clamp(2.25rem, 5vw, 3.5rem);
    font-weight: 800;
    line-height: 1.05;
    letter-spacing: -0.02em;
}
.learn-lead {
    max-width: 32rem;
    margin: 1.25rem 0 1.75rem;
    font-size: 1.25rem;
    line-height: 1.5;
}
.learn-start {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem 1.5rem;
}
.learn-start .button {
    height: auto;
    white-space: normal;
    text-align: start;
}
/* White on the purple of other buttons has less than 4.5:1 */
.learn-start .button.is-primary {
    /* Forced colors show no transparent border, and the button would look like a link */
    border-color: var(--color-brand-dark);
    color: #fff;
    background: var(--color-brand-dark);
}
.learn-start .button.is-primary:hover {
    background: color-mix(in srgb, var(--color-brand-dark), #000 15%);
}
.learn-start .button.learn-quiet {
    border: 1px solid currentcolor;
    color: var(--color-link-text);
    background: none;
}
.learn-start .button.learn-quiet:hover {
    background: var(--color-bg-subtle);
}

.learn-who {
    padding: 1.25rem 0 1.5rem;
}
.learn-who legend {
    float: left;
    width: 12rem;
    padding-right: 1rem;
    color: var(--bulma-text-strong);
    font-size: 1.125rem;
    font-weight: 700;
}
.learn-who-options {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 1.75rem;
}
.learn-who label {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 2.75rem;
    cursor: pointer;
}
.learn-who input {
    flex: none;
    width: 1.125rem;
    height: 1.125rem;
    accent-color: var(--color-link-text);
}
.learn-who input:checked + span {
    color: var(--bulma-text-strong);
    font-weight: 700;
}
.learn-advice {
    max-width: 56rem;
    /* Most answers have two lines, so that the list doesn't jump */
    min-height: 3rem;
    margin-top: 0.375rem;
    padding-left: 12rem;
}

.learn-level {
    display: grid;
    grid-template-columns: 12rem minmax(0, 1fr);
    border-top: 2px solid var(--bulma-border);
}
.learn-level h3 {
    padding: 1.5rem 1rem 0 0;
    color: var(--bulma-text-strong);
    font-weight: 700;
}
.learn-level h3 span {
    display: block;
    color: var(--bulma-text);
    font-weight: 400;
}
.learn-track {
    /* The place of `#build-a-form` below the navbar */
    scroll-margin-top: 5rem;
}
.learn-track + .learn-track {
    border-top: 1px solid var(--bulma-border-weak);
}
.learn-track-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 22.5rem 7.5rem;
    align-items: start;
    gap: 0.5rem 2.5rem;
    padding: 1.5rem 0;
}
.learn-track.is-ready .learn-track-row {
    cursor: pointer;
}
.learn-track p {
    max-width: 30rem;
}
.learn-track h4 {
    margin-bottom: 0.25rem;
    color: var(--bulma-text-strong);
    font-size: 1.375rem;
    font-weight: 700;
    line-height: 1.25;
}
.learn-track h4 button {
    font-weight: inherit;
    text-align: start;
    cursor: pointer;
}
.learn-track h4 button::after {
    display: inline-block;
    margin-left: 0.25rem;
    color: var(--color-text-muted);
    font: 400 1em / 1 'Material Design Icons';
    vertical-align: -0.05em;
    /* chevron-down: the build keeps an icon when its name is in a file */
    content: '\F0140';
}
.learn-track.is-open h4 button::after {
    transform: rotate(180deg);
}
.learn-track.is-ready .learn-track-row:hover h4 button {
    text-decoration: underline;
    text-underline-offset: 0.15em;
}
.learn-mark {
    color: var(--color-link-text);
}
.learn-numbers {
    color: var(--color-text-muted);
    font-size: 0.875rem;
    font-variant-numeric: tabular-nums;
}
.learn-numbers > span {
    display: block;
    color: var(--bulma-text-strong);
    font-size: 1rem;
}
.learn-numbers > .learn-done {
    color: var(--bulma-success-on-scheme);
    font-weight: 700;
}
.learn-numbers .progress {
    height: 0.375rem;
    margin: 0.375rem 0 0;
}

.learn-track-body {
    max-width: 46rem;
    padding-bottom: 2rem;
}
.learn-track-body ol {
    margin-bottom: 1rem;
    columns: 2;
    column-gap: 2.5rem;
    list-style: none;
}
.learn-track-body li {
    border-bottom: 1px solid var(--bulma-border-weak);
    break-inside: avoid;
}
.learn-track-body p + p {
    margin-top: 0.75rem;
}
.learn-track-body li a {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    min-height: 2.75rem;
    padding: 0.375rem 0;
    color: var(--bulma-text-strong);
    text-decoration: none;
}
.learn-track-body li a:hover .learn-lesson-title {
    text-decoration: underline;
}
.learn-number {
    flex: none;
    width: 1.5rem;
    color: var(--color-text-muted);
    text-align: end;
    font-variant-numeric: tabular-nums;
}
.learn-number .icon {
    color: var(--bulma-success-on-scheme);
}
.learn-lesson-title {
    flex: 1;
}
.learn-minutes {
    color: var(--color-text-muted);
    font-size: 0.875rem;
    white-space: nowrap;
}

.learn-foot {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0.5rem 2rem;
    padding-top: 1.5rem;
    border-top: 2px solid var(--bulma-border);
}
.learn-foot button {
    color: var(--color-link-text);
    text-decoration: underline;
    cursor: pointer;
}

/* The results. They are pictures, so they only have to look right in this place. */
.learn-cut {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem 1.75rem;
    min-width: 0;
    overflow: hidden;
    pointer-events: none;
    user-select: none;
}
.learn-cut:empty {
    visibility: hidden;
}
.learn-cut :deep(> *) {
    min-width: 0;
    margin: 0;
}
.learn-cut :deep(> :only-child) {
    flex: 1;
}
.learn-cut :deep(.table) {
    background: none;
}
.learn-cut :deep(:is(td, th)) {
    padding: 0.25em 0.5em;
}
/* Room for the arrow of the order, which has its place before the text */
.learn-cut :deep(.is-current-sort) {
    min-width: 6.5rem;
}
.learn-cut :deep(input) {
    font-family: inherit;
}
.learn-cut :deep(.notices) {
    /* On a phone Buefy fixes it to the window with `!important` */
    position: static !important;
    padding: 0;
}
.learn-cut :deep(.snackbar) {
    /* It has its own place in the corner of the window */
    align-self: flex-start;
    width: 100%;
    min-width: 0;
    margin: 0;
    border-radius: var(--bulma-radius);
    animation: none;
}
.learn-cut :deep(.cut-frame),
.learn-cut :deep(.cut-themes) {
    overflow: hidden;
    border: 1px solid var(--bulma-border);
    border-radius: var(--bulma-radius);
}
.learn-cut :deep(.cut-themes) {
    display: grid;
    grid-template-columns: 1fr 1fr;
}
.learn-cut :deep(.cut-themes > *) {
    padding: 0.875rem;
    background: var(--bulma-scheme-main);
}

/* In `em`, so that large text gets the narrower layouts too */
@media (max-width: 75.9375em) {
    .learn-track-row {
        grid-template-columns: minmax(0, 1fr) 19rem;
    }
    .learn-numbers {
        grid-area: 2 / 1;
    }
    .learn-numbers > span {
        display: inline;
    }
    .learn-numbers:not(.is-planned) > span:not(.learn-done)::after {
        content: ',';
    }
    .learn-numbers > .learn-done {
        margin-right: 0.5rem;
    }
    .learn-numbers .progress {
        max-width: 12rem;
    }
    .learn-cut {
        grid-area: 1 / 2 / span 2;
    }
}
@media (max-width: 56.1875em) {
    .learn-hero {
        grid-template-columns: minmax(0, 1fr);
        padding: 2.5rem 0;
    }
    .learn-who legend {
        /* Still a float. Otherwise it has its place on the border, above the padding. */
        width: 100%;
        margin-bottom: 0.5rem;
    }
    .learn-advice {
        padding-left: 0;
    }
    .learn-who-options {
        clear: both;
        flex-direction: column;
        gap: 0;
    }
    .learn-level,
    .learn-track-row {
        grid-template-columns: minmax(0, 1fr);
    }
    .learn-level h3 {
        padding-top: 1rem;
    }
    .learn-level h3 span {
        display: inline;
    }
    .learn-level h3 span::before {
        content: ', ';
    }
    .learn-track-row {
        gap: 0.625rem;
        padding: 1rem 0 1.125rem;
    }
    .learn-track h4 {
        font-size: 1.25rem;
    }
    .learn-cut,
    .learn-numbers {
        grid-area: auto;
    }
    .learn-cut:empty {
        display: none;
    }
    .learn-track-body ol {
        columns: 1;
    }
}
@media (max-width: 29.9375em) {
    .learn-home {
        padding: 0 1rem 3rem;
    }
    .learn-lead {
        font-size: 1.125rem;
    }
    .learn-hero .learn-start .button {
        width: 100%;
    }
}
</style>
