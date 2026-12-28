<template>
    <iframe
        v-if="!hasFailed"
        :key="frameKey"
        class="sandbox-preview"
        :title="title"
        :sandbox="PREVIEW_SANDBOX"
        :srcdoc="page"
        referrerpolicy="no-referrer"
        @load="onLoad" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

import type { CompiledModule } from './compileSfc'
import { PAUSE_AFTER_HANG, protectPage, siteUrl } from './pagePolicy'
import { PREVIEW_SANDBOX, previewDocument } from './previewDocument'
import { readReply } from './previewMessages'
import type { PreviewReply, PreviewRequest, Theme } from './previewMessages'
import type { Problem } from './problems'
import type { Failure } from './useSfcCompiler'

/**
 * Runs compiled code in an iframe that can't reach the docs.
 *
 * It talks to the iframe through a port, which only the first page in the iframe gets. So no
 * other window can send anything here, and neither can a page that the code opens in the iframe.
 */
const props = defineProps<{
    /** The last one exports a component. Runs whenever they change. None shows an empty page. */
    modules: CompiledModule[]
    css: string
    /** Another number runs the code in a new frame, where nothing is left of the last run. */
    session: number
    theme: Theme
    /** Runs nothing, for code that the reader hasn't agreed to run yet. */
    paused?: boolean
    /** Name of the iframe for screen readers. */
    title: string
}>()

const emit = defineEmits<{
    /** The empty page has loaded. */
    ready: []
    /** The code starts again, so earlier problems no longer count. */
    start: []
    problem: [problem: Problem & { place?: string }]
    /** The code is on screen, or failed and has sent a problem. */
    rendered: []
    /**
     * The frame is gone. Another `session` or other code makes a new one. `isOutdated` means
     * that the code has changed since, and the frame didn't get to the new version.
     */
    failure: [reason: Failure, isOutdated: boolean]
    /** Whether the frame has yet to answer something. It may hang, or only be busy. */
    waiting: [isWaiting: boolean]
    /** The reader moves the mouse over the result, or touches it. */
    pointer: []
}>()

const PING_INTERVAL = 1000
/** Before the first result a slow phone may be busy with starting Buefy. */
const MAX_MISSED_PINGS = { starting: 10, running: 3 }
/** Also for the files of the runtime on a slow connection. */
const MAX_LOADING_PINGS = 30
const MAX_PROBLEMS = 50
/** For the last answer of a frame that is about to go. One that is only busy may miss it. */
const PROBE_TIME = 300

protectPage()
const page = previewDocument(siteUrl())
const hasFailed = ref(false)
const frameKey = ref(0)

let connectedFrame: EventTarget | null = null
let port: MessagePort | null = null
let runId = 0
let problemCount = 0
let missedPings = 0
let hasRendered = false
/** The last run that this frame has begun with. */
let startedId = 0
let hungAt = -Infinity
let isRunning = false
let wasWaiting = false
let restartTimer: number | undefined
/** Runs while a frame has to answer once more before another one replaces it. */
let probe: number | undefined

function post(message: PreviewRequest) {
    port?.postMessage(message)
}

function disconnect() {
    port?.close()
    port = null
}

const isWaiting = () => isRunning || missedPings > 0
function reportWaiting() {
    if (isWaiting() === wasWaiting) return
    wasWaiting = !wasWaiting
    emit('waiting', wasWaiting)
}

function run() {
    if (!props.modules.length || props.paused || !port || probe) return
    const { modules, css } = props
    problemCount = 0
    emit('start')
    post({ type: 'run', id: ++runId, modules, css })
    isRunning = true
    reportWaiting()
}

function endProbe() {
    window.clearTimeout(probe)
    probe = undefined
}

function fail(reason: Failure) {
    const wasLoaded = !!port
    endProbe()
    disconnect()
    window.clearTimeout(restartTimer)
    hasFailed.value = true
    missedPings = 0
    isRunning = false
    reportWaiting()
    // A frame never loads when its process hangs, and then the next one needs another process
    if (reason === 'hung' || (reason === 'unavailable' && !wasLoaded)) hungAt = performance.now()
    emit('failure', reason, startedId > 0 && startedId < runId)
}

function onLoad(event: Event) {
    const frame = event.target as HTMLIFrameElement
    // Only another page in the same frame causes a second one
    if (frame === connectedFrame) {
        if (probe) replaceFrame()
        else fail('left')
        return
    }
    connectedFrame = frame
    disconnect()
    const channel = new MessageChannel()
    port = channel.port1
    port.onmessage = ({ data }) => {
        const reply = readReply(data)
        if (reply) onReply(reply)
    }
    missedPings = 0
    startedId = 0
    hasRendered = false
    // The iframe has no origin that could be named here. This is before any of the reader's
    // code runs, so the page in it is still ours.
    frame.contentWindow!.postMessage(null, '*', [channel.port2])
    post({ type: 'theme', theme: props.theme })
    emit('ready')
    run()
}

function onReply(reply: PreviewReply) {
    if (probe) {
        if (reply.type === 'pong' || reply.type === 'left') replaceFrame()
        return
    }
    missedPings = 0
    const isOfRun = 'id' in reply && reply.id === runId
    if (isOfRun && (reply.type === 'rendered' || reply.type === 'leftovers')) isRunning = false
    reportWaiting()
    if (reply.type === 'pointer') emit('pointer')
    if (reply.type === 'left' || reply.type === 'unavailable') fail(reply.type)
    if (!('id' in reply) || !isOfRun) return
    if (reply.type === 'started') startedId = reply.id
    else if (reply.type === 'leftovers') replaceFrame()
    else if (reply.type === 'rendered') {
        hasRendered = true
        emit('rendered')
    } else if (++problemCount <= MAX_PROBLEMS) {
        const { kind, message, file, place } = reply
        emit('problem', { kind, message, file, place })
    }
}

/**
 * Makes a new frame. A hang that has only just begun is not known yet, and the new frame would
 * never load. So the old one has to answer first, which takes it a few milliseconds.
 */
function restart() {
    if (probe) return
    if (!port || !startedId || isWaiting()) {
        replaceFrame()
        return
    }
    // What the old code still sends is not of the new one
    runId++
    probe = window.setTimeout(() => fail('hung'), PROBE_TIME)
    post({ type: 'ping' })
}

function replaceFrame() {
    endProbe()
    disconnect()
    window.clearTimeout(restartTimer)
    if (isWaiting()) hungAt = performance.now()
    missedPings = 0
    isRunning = false
    reportWaiting()
    const wait = hungAt + PAUSE_AFTER_HANG - performance.now()
    if (wait > 0) {
        hasFailed.value = true
        restartTimer = window.setTimeout(replaceFrame, wait)
        return
    }
    hasFailed.value = false
    frameKey.value++
}

// A hanging frame blocks this page too in Firefox, which has one process for both. The guards
// stop loops, but nothing stops a slow regular expression there. Then this runs when it has
// ended, or the browser has stopped it. Counting pings, not time, keeps a tab that slept from
// looking like one.
let timer: number | undefined
onMounted(() => {
    timer = window.setInterval(() => {
        if (hasFailed.value || document.hidden) return
        if (!port) {
            if (++missedPings > MAX_LOADING_PINGS) fail('unavailable')
            else reportWaiting()
            return
        }
        const max = hasRendered ? MAX_MISSED_PINGS.running : MAX_MISSED_PINGS.starting
        if (++missedPings > max) fail('hung')
        else {
            post({ type: 'ping' })
            reportWaiting()
        }
    }, PING_INTERVAL)
})
onBeforeUnmount(() => {
    window.clearInterval(timer)
    window.clearTimeout(restartTimer)
    endProbe()
    disconnect()
})

watch(
    () => [props.session, props.modules, props.css, props.paused] as const,
    ([session, modules, , paused], [lastSession]) => {
        if (hasFailed.value || !modules.length || paused || session !== lastSession) restart()
        else run()
    },
)
watch(
    () => props.theme,
    (theme) => post({ type: 'theme', theme }),
)
</script>

<style scoped>
.sandbox-preview {
    display: block;
    width: 100%;
    height: 100%;
    border: 0;
}
</style>
