<template>
    <div class="playground">
        <header class="playground-bar">
            <h1>Playground</h1>
            <b-dropdown aria-role="menu" :trigger-tabindex="-1" @update:model-value="openExample">
                <template #trigger>
                    <b-button
                        :size="buttonSize"
                        icon-right="menu-down"
                        label="Examples"
                        aria-label="Examples" />
                </template>
                <b-dropdown-item
                    v-for="example in examples"
                    :key="example.name"
                    :value="example.name"
                    aria-role="menuitem">
                    {{ example.name }}
                </b-dropdown-item>
            </b-dropdown>
            <template v-if="!isNarrow">
                <div class="playground-versions">
                    <span
                        v-for="{ name, version, note: about } in versions"
                        :key="name"
                        class="tags has-addons"
                        :title="about">
                        <span class="tag is-dark">{{ name }}</span>
                        <span class="tag">{{ version }}</span>
                    </span>
                </div>
                <b-button
                    type="is-ghost"
                    size="is-small"
                    icon-left="restore"
                    label="Reset"
                    aria-label="Reset"
                    @click="reset" />
                <!-- Code from a link must not run anywhere before the reader has agreed -->
                <OpenInStackBlitz
                    size="is-small"
                    :title="PROJECT_TITLE"
                    :get-files="() => project.files.value"
                    :disabled="live.held.value" />
            </template>
            <ActionMenu
                v-else
                label="More"
                icon="dots-vertical"
                is-short
                :actions="moreActions"
                @open="prepareStackBlitz" />
            <b-button
                type="is-primary"
                :size="buttonSize"
                :icon-left="isNarrow ? undefined : 'link-variant'"
                label="Copy link"
                aria-label="Copy link"
                @click="copyLink" />
        </header>

        <b-message v-if="note" class="playground-note" :type="note.type" role="status">
            {{ note.text }}
        </b-message>

        <ViewTabs v-if="isNarrow" v-model="shown" label="Parts of the Playground" :views="views" />
        <div class="playground-work">
            <CodeWork
                ref="codeWork"
                :project="project"
                :live="live"
                :file-actions="fileActions"
                explorer-start="always"
                direction="row"
                v-model:shown="shown"
                :version="`own-${projectId}`" />
        </div>
    </div>
</template>

<script setup lang="ts">
import {
    computed,
    onBeforeUnmount,
    onMounted,
    ref,
    shallowRef,
    version as vueVersion,
    watch,
} from 'vue'
import { useRoute } from 'vue-router'
import { BButton, BDropdown, BDropdownItem, BMessage, useSnackbar } from 'buefy'

import { BUILD_VERSION } from '@/learn/docs'
import ActionMenu from '@/learn/ActionMenu.vue'
import { CODE_HASH } from '@/learn/codeHash'
import CodeWork from '@/learn/CodeWork.vue'
import { examples } from '@/learn/examples'
import { takeOver } from '@/learn/handOver'
import { prepareStackBlitz } from '@/learn/openInStackBlitz'
import OpenInStackBlitz from '@/learn/OpenInStackBlitz.vue'
import { changedFiles, singleFile } from '@/learn/project'
import type { Project } from '@/learn/project'
import { decodeCode, encodeCode } from '@/learn/shareUrl'
import { useFileActions } from '@/learn/useFileActions'
import { useNarrow } from '@/learn/useMedia'
import { useProject } from '@/learn/useProject'
import { useSfcCompiler } from '@/learn/useSfcCompiler'
import { useStackBlitz } from '@/learn/useStackBlitz'
import ViewTabs from '@/learn/ViewTabs.vue'

/** Pause after the last edit before the code is written into the address. */
const SAVE_DELAY = 1000
/** Longer links work here, but not everywhere. */
const LONG_ADDRESS = 8000
const PROJECT_TITLE = 'Buefy Playground'
const versions = [
    { name: 'Buefy', version: BUILD_VERSION, note: undefined },
    { name: 'Vue', version: vueVersion, note: 'StackBlitz installs the newest Vue 3' },
]

const snackbar = useSnackbar()
const openStackBlitz = useStackBlitz()
const isNarrow = useNarrow()
const buttonSize = computed(() => (isNarrow.value ? undefined : 'is-small'))
const hasLink = window.location.hash.startsWith(CODE_HASH)
const handedOver = hasLink ? null : takeOver()

/** What Reset brings back. */
const startFiles = shallowRef(handedOver?.files ?? examples[0].files)
const note = ref<{ type: string; text: string } | null>(null)
const shown = ref('code')
const project = useProject(hasLink ? singleFile('') : startFiles.value, { open: handedOver?.open })
/** Another project gets another history, or Ctrl+Z would bring back the code of a link. */
const projectId = ref(0)
let lastProjectId = 0
/** Whether there is code already. A link takes a moment to unpack. */
let hasProject = !hasLink
const codeWork = ref<InstanceType<typeof CodeWork>>()
const fileActions = useFileActions(project, codeWork)
const live = useSfcCompiler(project.files, {
    held: hasLink,
})

const views = computed(() => {
    const { code, result } = live.notes.value
    return [
        { id: 'code', label: 'Code', note: code },
        { id: 'result', label: 'Result', note: result },
    ]
})

/**
 * Opens another project, and offers a way back to code that is in no example.
 *
 * @param isFromLink - Whether somebody else wrote it. Then it waits for the reader.
 */
function openProject(name: string, files: Project, open?: string, isFromLink = false) {
    const before = {
        files: project.files.value,
        open: project.open.value,
        start: startFiles.value,
        note: note.value,
        id: projectId.value,
        isFromLink: live.isFromLink.value,
    }
    const isSame = (other: Project) => !changedFiles(before.files, other).length
    const isLost = hasProject && !isSame(files) && !examples.some((one) => isSame(one.files))
    hasProject = true

    startFiles.value = files
    note.value = null
    projectId.value = ++lastProjectId
    project.load(files, open)
    live.restart(isFromLink)
    if (!isLost) return
    const old = before.isFromLink ? 'the code of a link' : 'your code'
    codeWork.value?.offerUndo(`${name} has replaced ${old}.`, () => {
        startFiles.value = before.start
        note.value = before.note
        // The editor still has the cursor and the history of that project
        projectId.value = before.id
        project.load(before.files, before.open)
        // Code of a link waits again, also when the reader has run it before
        live.restart(before.isFromLink)
        void save()
    })
}
const openExample = (name: string) =>
    openProject(`“${name}”`, examples.find((example) => example.name === name)!.files)

function reset() {
    const { files, open } = project
    const before = [files.value, open.value] as const
    // The code of a link that has not run yet still has to wait
    const isHeld = live.held.value
    const isFromLink = live.isFromLink.value
    project.load(startFiles.value)
    live.restart(isHeld, isFromLink)
    if (!changedFiles(before[0], startFiles.value).length) return
    codeWork.value?.offerUndo('The code is as it was at the start.', () => {
        project.load(...before)
        live.restart(isHeld, isFromLink)
    })
}

const moreActions = computed(() => [
    { label: 'Reset', icon: 'restore', run: reset },
    {
        label: 'Open in StackBlitz',
        note: 'another site, new tab',
        icon: 'open-in-new',
        isDisabled: live.held.value,
        run: () => openStackBlitz(project.files.value, PROJECT_TITLE),
    },
])

/**
 * Opens the code of the address. It waits for the reader even if it is their own, for example
 * after a reload. Otherwise code that freezes the browser would do it again and again.
 */
async function openLink() {
    const { hash } = window.location
    if (!hash.startsWith(CODE_HASH)) return
    const shared = await decodeCode(hash).catch(() => null)
    if (hash !== window.location.hash) return
    if (!shared) {
        openProject(`“${examples[0].name}”`, examples[0].files)
        note.value = { type: 'is-warning', text: 'The code in this link could not be read.' }
        return
    }
    openProject('The code of the link', shared.files, shared.open, true)
    if (shared.version && shared.version !== BUILD_VERSION) {
        const text = `Written with Buefy ${shared.version}. This page runs ${BUILD_VERSION}.`
        note.value = { type: 'is-info', text }
    }
}

let hasLeft = false

const encode = () =>
    encodeCode({ files: project.files.value, open: project.open.value }, BUILD_VERSION)

/** Writes the code into the address. Code that is too long for one leaves it empty. */
async function save(): Promise<void> {
    const files = project.files.value
    const isStart = !changedFiles(files, examples[0].files).length
    const hash = isStart ? '' : ((await encode()) ?? '')
    if (hasLeft) return
    if (files !== project.files.value) return save()
    const path = window.location.pathname
    // Not with the router, which would scroll to the top. It keeps its own address in the
    // state, and would go back to that one when the reader leaves the page.
    const current = path.slice(import.meta.env.BASE_URL.length - 1) + hash
    window.history.replaceState({ ...window.history.state, current }, '', path + hash)
}

let timer: number | undefined
watch([project.files, project.open], ([files]) => {
    window.clearTimeout(timer)
    // Opened from the address, so it is there already
    if (live.held.value && files === startFiles.value) return
    timer = window.setTimeout(save, SAVE_DELAY)
})

async function copyLink() {
    window.clearTimeout(timer)
    const hash = await encode()
    if (!hash) {
        snackbar.open({ message: 'The code is too long for a link.', type: 'is-danger' })
        return
    }
    await save()
    const { origin, pathname } = window.location
    const address = origin + pathname + hash
    const isCopied = await navigator.clipboard?.writeText(address).then(
        () => true,
        () => false,
    )
    if (!isCopied) {
        snackbar.open('The browser did not allow copying. Copy the address of this page instead.')
        return
    }
    const warning =
        address.length > LONG_ADDRESS ? ' The link is long. Some apps cut long links.' : ''
    snackbar.open(`Link copied. It holds your code, so anyone with the link can read it.${warning}`)
}

// A link to this page while it is open keeps the page and its code, but takes the code out of
// the address. A reload would then lose it.
const route = useRoute()
watch(
    () => route.fullPath,
    () => {
        if (route.name === 'playground' && !route.hash) void save()
    },
)

onMounted(() => {
    if (hasLink) void openLink()
    else live.restart()
    if (handedOver) {
        void save()
        note.value = { type: 'is-info', text: `This is ${handedOver.from}.` }
    }
    window.addEventListener('hashchange', openLink)
})
onBeforeUnmount(() => {
    hasLeft = true
    window.clearTimeout(timer)
    window.removeEventListener('hashchange', openLink)
})
</script>

<style scoped>
.playground {
    display: flex;
    flex-direction: column;
    height: calc(100dvh - 5.5rem);
    min-height: 32rem;
    border-top: 1px solid var(--bulma-border-weak);
    background: var(--color-bg-raised);
}
.playground-bar {
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.5rem;
    min-height: 3.5rem;
    padding: 0.5rem 1.5rem;
    border-bottom: 1px solid var(--bulma-border-weak);
    background: var(--bulma-scheme-main);
}
.playground-bar h1 {
    margin-right: 0.5rem;
    color: var(--bulma-text-strong);
    font-size: 1.125rem;
    font-weight: 800;
}
.playground-bar :deep(.button.is-ghost) {
    color: var(--bulma-text);
}
.playground-bar .dropdown {
    margin-right: auto;
}
.playground-versions {
    display: flex;
    gap: 0.5rem;
}
.playground-versions .tags,
.playground-versions .tag {
    flex-wrap: nowrap;
    margin: 0;
}
.playground-note {
    flex: none;
    margin: 0.75rem 0.75rem 0;
}
.playground-note :deep(.message-body) {
    padding: 0.625rem 0.875rem;
}
.playground-work {
    flex: 1;
    min-height: 0;
    padding: 0.75rem;
}
@media (max-width: 1023px) {
    .playground {
        height: calc(100dvh - 3.75rem);
    }
    .playground-bar {
        padding: 0.5rem 0.75rem;
    }
    .playground-bar h1 {
        margin-right: 0;
        font-size: 1rem;
    }
    .playground-bar :deep(.button) {
        padding-inline: 0.75rem;
    }
    .playground-work {
        padding: 0;
    }
}
@media (max-width: 379px) {
    .playground-bar {
        flex-wrap: wrap;
    }
    .playground-bar h1 {
        width: 100%;
    }
}
</style>
