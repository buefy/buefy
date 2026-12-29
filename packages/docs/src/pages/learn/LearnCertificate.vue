<template>
    <section class="certificate-page">
        <!-- Goes away with the page. A style of the site would turn all of its pages. -->
        <component :is="'style'">@page { size: landscape; margin: 12mm; }</component>
        <div class="container">
            <nav class="breadcrumb is-small" aria-label="breadcrumbs">
                <ul>
                    <li><router-link :to="{ name: 'learn' }">Learn</router-link></li>
                    <li class="is-active"><a aria-current="page">Certificate</a></li>
                </ul>
            </nav>
            <h1 class="title is-3">{{ meta.title }}</h1>
            <p class="certificate-lead">{{ meta.subtitle }}</p>

            <div v-if="certificate" class="certificate-columns">
                <form aria-label="What the certificate shows" @submit.prevent>
                    <fieldset class="field">
                        <legend class="label">For</legend>
                        <div class="certificate-choices">
                            <b-radio
                                v-for="{ id, label } in choices"
                                :key="id"
                                v-model="selected"
                                name="track"
                                :native-value="id"
                                >{{ label }}</b-radio
                            >
                        </div>
                        <p v-if="open" class="help">
                            Not finished yet: {{ open.track.title }} ({{ open.doneCount }} of
                            {{ open.items.length }}){{
                                others.length ? `, and ${others.length} more` : ''
                            }}.
                        </p>
                    </fieldset>

                    <b-field label-for="certificate-name">
                        <template #label>
                            Name on it
                            <span class="has-text-weight-normal">(optional)</span>
                        </template>
                        <b-input
                            id="certificate-name"
                            v-model="name"
                            maxlength="60"
                            :has-counter="false"
                            autocomplete="name"
                            dir="auto"
                            placeholder="Leave empty for a certificate without a name"
                            aria-describedby="certificate-name-help" />
                    </b-field>
                    <p id="certificate-name-help" class="help">
                        The name stays in this browser. It is not sent anywhere and not put into the
                        address.
                    </p>
                    <b-field>
                        <b-checkbox v-model="isRemembered">
                            Remember the name in this browser
                        </b-checkbox>
                    </b-field>

                    <fieldset class="field">
                        <legend class="label">Look</legend>
                        <div class="certificate-choices is-row">
                            <b-radio v-model="look" name="look" native-value="light">Light</b-radio>
                            <b-radio v-model="look" name="look" native-value="dark">Dark</b-radio>
                        </div>
                    </fieldset>

                    <div class="buttons">
                        <b-button
                            type="is-primary"
                            icon-left="download"
                            label="Download picture"
                            @click="download" />
                        <b-button
                            v-if="canShare"
                            icon-left="share-variant"
                            label="Share…"
                            @click="share" />
                        <b-button icon-left="printer" label="Print" @click="print" />
                    </div>
                    <p class="help" role="status">{{ status }}</p>

                    <b-message type="is-info" class="certificate-note">
                        <strong>What this is.</strong> A keepsake. You ticked the checks of each
                        lesson yourself, and nobody looked over your shoulder. Buefy keeps no list
                        of certificates, so nobody can look one up. It is not an exam and not a
                        qualification.
                    </b-message>
                </form>

                <div class="certificate-view">
                    <div ref="host" class="certificate-picture" />
                    <!-- A dark sheet would empty the printer -->
                    <div
                        v-if="look === 'dark'"
                        ref="printHost"
                        class="certificate-picture certificate-print"
                        aria-hidden="true" />
                    <!-- A small picture is hard to read -->
                    <details :open="isNarrow">
                        <summary>The certificate as text</summary>
                        <p>{{ description }}</p>
                        <b-button
                            size="is-small"
                            icon-left="content-copy"
                            label="Copy as a description for the picture"
                            @click="copy" />
                        <span class="certificate-copied" role="status">{{ copyStatus }}</span>
                    </details>
                </div>
            </div>

            <div v-else class="box certificate-none">
                <h2 class="title is-5">Nothing to show yet</h2>
                <p>
                    A certificate is offered when every lesson of a track is done. In this browser:
                </p>
                <ul>
                    <li v-for="{ track, items, doneCount } in states" :key="track.id">
                        <router-link :to="{ name: 'learn', hash: `#${track.id}` }">
                            {{ track.title }}
                        </router-link>
                        <span>{{ doneCount }} of {{ items.length }} lessons</span>
                    </li>
                </ul>
                <p class="help">
                    Lessons done in another browser or on another device are not known here.
                </p>
            </div>
        </div>
    </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { BButton, BCheckbox, BField, BInput, BMessage, BRadio } from 'buefy'

import { hasAllOfLearn, lessonsOf, mainTracks, tracks } from '@/data/learn'
import { buildCertificate, cleanName, describeCertificate, groupByArea } from '@/learn/certificate'
import type { Certificate, CertificateLook, CertificateStyle } from '@/learn/certificate'
import { createCertificatePng, loadFiles } from '@/learn/certificatePng'
import { BUILD_VERSION, logo, routes, useTheme } from '@/learn/docs'
import { today, useLearnProgress } from '@/learn/useLearnProgress'

/**
 * A picture for readers who have done a track. It proves nothing and says so. The name never
 * comes from the address, because a page of ours that shows the name in a link would look as if
 * Buefy confirmed it.
 */
const ALL = 'all'

const meta = routes['learn/certificate']
const route = useRoute()
const { isLight } = useTheme()
const isNarrow = window.innerWidth < 1024
const { progress, isDone, setName } = useLearnProgress()

const states = tracks
    .filter(({ ready }) => ready)
    .map((track) => {
        const items = lessonsOf(track)
        return { track, items, doneCount: items.filter(({ id }) => isDone(id)).length }
    })
const finished = states.filter(({ items, doneCount }) => doneCount === items.length)
/** The one with the most done, and how many more there are. */
const [open, ...others] = states
    .filter((state) => !finished.includes(state))
    .sort((a, b) => b.doneCount - a.doneCount)

const choices = finished.map(({ track, items }) => ({
    id: track.id,
    label: `${track.title} (${items.length} lessons)`,
}))
const allLessons = mainTracks.flatMap(lessonsOf)
if (hasAllOfLearn && allLessons.every(({ id }) => isDone(id))) {
    choices.push({ id: ALL, label: `All of Learn (${allLessons.length} lessons)` })
}
const selected = ref(choices.find(({ id }) => id === route.query.track)?.id ?? choices[0]?.id ?? '')

const name = ref(progress.value.name ?? '')
const isRemembered = ref(progress.value.name !== undefined)
watch([name, isRemembered], () => setName(isRemembered.value ? cleanName(name.value) : undefined))

const chosenLook = ref<CertificateLook>()
/** The one of the site until the reader chooses. */
const look = computed({
    get: () => chosenLook.value ?? (isLight.value ? 'light' : 'dark'),
    set: (value) => (chosenLook.value = value),
})
const version =
    BUILD_VERSION.split('.').slice(0, 2).join('.') +
    (import.meta.env.BASE_URL === '/next/' ? ' (next)' : '')
/** The same words everywhere. `12/01/2027` is two different days. */
const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' })

const certificate = computed<Certificate | undefined>(() => {
    if (!selected.value) return undefined
    const track = finished.find(({ track }) => track.id === selected.value)?.track
    const items = track ? lessonsOf(track) : allLessons
    // Lessons that were done before the days were stored count as done today
    const days = items.map(({ id }) => progress.value.at[id] ?? today())
    return {
        name: name.value,
        lessonCount: items.length,
        track: track?.title,
        content: track ?? { areas: groupByArea(mainTracks) },
        date: dateFormat.format(new Date(days.sort().at(-1)!)),
        version,
    }
})
const description = computed(() => certificate.value && describeCertificate(certificate.value))

/** How long the picture waits for our fonts, in ms. */
const PATIENCE = 2000

const host = ref<HTMLElement>()
const printHost = ref<HTMLElement>()
/** What the page shows. It can be behind the form while a font loads. */
let shown: { certificate: Certificate; style: CertificateStyle } | undefined
let drawing = 0

function show(hasSystemFonts: boolean) {
    shown = { certificate: certificate.value!, style: { look: look.value, logo, hasSystemFonts } }
    const svg = buildCertificate(host.value!, shown.certificate, shown.style)
    if (printHost.value) {
        const light = { look: 'light', logo, hasSystemFonts } as const
        buildCertificate(printHost.value, shown.certificate, light)
        // The first one has the same
        for (const element of printHost.value.querySelectorAll('[id]'))
            element.removeAttribute('id')
    }
    if (!hasSystemFonts) void loadFiles(svg, [logo])
}

/** Draws again after each key, so the reader sees what the name looks like. */
async function draw() {
    if (!certificate.value) return
    const current = ++drawing
    const isCurrent = () => current === drawing && !!host.value
    // The texts are measured, so the picture that is there when a font arrives would be wrong
    const fonts = Promise.all([
        document.fonts?.load('700 1em "DM Sans"', name.value || 'a'),
        document.fonts?.load('1em "DM Sans"'),
        document.fonts?.load('1em "JetBrains Mono"'),
    ]).then(
        () => true,
        () => false,
    )
    const patience = new Promise<false>((resolve) => setTimeout(resolve, PATIENCE, false))
    const hasFonts = await Promise.race([fonts, patience])
    if (!isCurrent()) return
    show(!hasFonts)
    if (hasFonts) return
    void fonts.then((haveLoaded) => {
        if (haveLoaded && isCurrent()) show(false)
    })
}

let drawn = Promise.resolve()
const redraw = () => (drawn = draw())
onMounted(redraw)
// After the page has changed, because the place for the print comes and goes with the look
watch([certificate, look], redraw, { flush: 'post' })

const status = ref('PNG, 1600 × 900.')
const copyStatus = ref('')

async function createFile() {
    // Empty first, so that a screen reader says the same words again the next time
    status.value = ''
    try {
        // Not before the reader sees the name as it is in the form
        for (let last; last !== drawn;) await (last = drawn)
        const blob = await createCertificatePng(shown!.certificate, shown!.style)
        return new File([blob], `buefy-certificate-${selected.value}.png`, { type: 'image/png' })
    } catch (error) {
        console.error(error)
        status.value = 'The picture could not be made. You can print the certificate instead.'
    }
}

async function download() {
    const file = await createFile()
    if (!file) return
    const link = document.createElement('a')
    link.href = URL.createObjectURL(file)
    link.download = file.name
    link.click()
    // Safari reads the file only after the click
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
    status.value = `Saved ${file.name} (${Math.round(file.size / 1000)} kB).`
}

/** Mostly phones. The browser only says so for a file of the right kind. */
const canShare = !!navigator.canShare?.({
    files: [new File([], 'certificate.png', { type: 'image/png' })],
})
async function share() {
    const file = await createFile()
    if (!file) return
    status.value = 'PNG, 1600 × 900.'
    try {
        await navigator.share({ files: [file], text: description.value })
    } catch (error) {
        // Closing the sheet is an error too
        if ((error as Error).name === 'AbortError') return
        status.value = 'Sharing did not work. You can download the picture instead.'
    }
}

const print = () => window.print()

async function copy() {
    copyStatus.value = ''
    try {
        await navigator.clipboard.writeText(description.value!)
        copyStatus.value = 'Copied.'
    } catch {
        copyStatus.value = 'Could not copy. Select the text instead.'
    }
}
</script>

<style scoped>
.certificate-page {
    padding: 3rem 1.5rem;
}
.certificate-page .title.is-3 {
    margin-bottom: 0.5rem;
}
.breadcrumb {
    margin-bottom: 0.75rem;
}
.breadcrumb a,
.certificate-none a {
    color: var(--color-link-text);
}
.certificate-lead {
    max-width: 44rem;
    margin-bottom: 1.75rem;
    color: var(--color-text-muted);
}
.certificate-columns {
    display: grid;
    grid-template-columns: minmax(18rem, 24rem) minmax(0, 1fr);
    gap: 2.5rem;
    align-items: start;
}
fieldset {
    min-width: 0;
    margin-inline: 0;
    padding: 0;
    border: 0;
}
legend {
    padding: 0;
}
.certificate-choices {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}
.certificate-choices.is-row {
    flex-direction: row;
    gap: 1.5rem;
}
.certificate-choices :deep(.radio) {
    margin: 0;
}
.certificate-choices :deep(:focus-visible + .check) {
    outline: 2px solid var(--color-link-text);
    outline-offset: 2px;
}
#certificate-name-help {
    margin: -0.5rem 0 0.75rem;
}
.buttons {
    margin: 1.5rem 0 0.5rem;
}
.certificate-note {
    margin-top: 1.5rem;
    font-size: 0.9375rem;
}
.certificate-view {
    position: sticky;
    top: 1.5rem;
}
.certificate-picture {
    overflow: hidden;
    aspect-ratio: 16 / 9;
    outline: 1px solid var(--bulma-border);
}
/* It has to be in the page, because the texts are measured */
@media not print {
    .certificate-print {
        position: absolute;
        width: 0;
        height: 0;
        visibility: hidden;
    }
}
.certificate-picture :deep(svg) {
    display: block;
    width: 100%;
    height: auto;
}
details {
    margin-top: 1rem;
    color: var(--color-text-muted);
    font-size: 0.9375rem;
}
summary {
    color: var(--color-link-text);
    font-weight: 600;
    cursor: pointer;
}
details p {
    margin: 0.5rem 0 0.75rem;
    overflow-wrap: anywhere;
}
.certificate-copied {
    margin-left: 0.75rem;
}
.certificate-none {
    max-width: 40rem;
    border: 1px solid var(--bulma-border);
    box-shadow: none;
}
.certificate-none ul {
    margin: 0.75rem 0;
}
.certificate-none li {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.5rem 0;
    border-top: 1px solid var(--bulma-border-weak);
}
.certificate-none li span {
    color: var(--color-text-muted);
}
@media (max-width: 1023px) {
    .certificate-columns {
        grid-template-columns: minmax(0, 1fr);
        gap: 1.5rem;
    }
    .certificate-view {
        position: static;
        order: -1;
    }
}
@media (max-width: 768px) {
    .certificate-page {
        padding: 2.5rem 1rem;
    }
}
</style>

<style>
@media print {
    .learn-page:has(.certificate-picture) > :not(main),
    .certificate-page :is(.breadcrumb, h1, .certificate-lead, form, details),
    .certificate-picture:has(+ .certificate-print) {
        display: none !important;
    }
    .certificate-page.certificate-page {
        padding: 0;
    }
    .certificate-page .certificate-columns {
        display: block;
    }
    .certificate-page .certificate-view {
        position: static;
    }
    .certificate-page .certificate-picture {
        outline: 0;
    }
}
</style>
