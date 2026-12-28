// The code inside the preview. `previewDocument.ts` puts its text into the page of the iframe,
// so it can't import anything of the docs, and it is not compiled. It has no access to the docs
// either: it only gets the port that the first message brings.

const TIME_LIMIT = 2000
const MAX_PROBLEMS = 20
const MAX_LENGTH = 2000
/** The result counts as not yet rendered for so long, so it has to be short. */
const ELEMENT_TIME = 250

// Taken before the reader's code can replace them. It must not get hold of the port to the docs:
// another page could then answer for this one, and stay on screen under its name.
const { apply } = Reflect
const { setTimeout } = window
const getData = Object.getOwnPropertyDescriptor(MessageEvent.prototype, 'data').get
const getSource = Object.getOwnPropertyDescriptor(MessageEvent.prototype, 'source').get
const stopEvent = Event.prototype.stopImmediatePropagation

// A connection to another computer that the policy of this page doesn't cover in Chromium. This
// only makes it harder: code can still find WebRTC in a frame that it makes with `srcdoc`. Nor
// does the policy cover the names in `preconnect` and `dns-prefetch`. So code from a link can
// tell a server what is typed into the result, but nothing of the docs, which it can't read.
for (const name of ['RTCPeerConnection', 'webkitRTCPeerConnection', 'mozRTCPeerConnection']) {
    delete window[name]
}

let send = () => {}
/** The run that is on screen. Problems of an earlier one are of no interest. */
let run = null
let app = null
/** The messages of this run. The page shows each one once, so repeats must not use up the limit. */
const reported = new Set()

/** The files of the run, by the address that each of them has here. */
const files = new Map()

/** The first of the reader's files in the stack of the error. The rest is Vue and Buefy. */
function fileOf(error) {
    const addresses = String(error?.stack).match(/blob:null\/[\w-]+/g) ?? []
    return files.get(addresses.find((address) => files.has(address)))
}

function report(kind, error, { file, place } = {}) {
    if (!run) return
    let message
    try {
        message = error instanceof Error ? `${error.name}: ${error.message}` : String(error)
    } catch {
        message = 'Something was thrown that has no text'
    }
    message = message.slice(0, MAX_LENGTH)
    if (reported.has(message) || reported.size >= MAX_PROBLEMS) return
    reported.add(message)
    send({ type: 'problem', id: run.id, kind, message, file, place })
}

class EndlessCodeError extends Error {
    constructor(place) {
        super('The code ran for 2 seconds without a pause, so it was stopped. An endless loop?')
        this.name = 'Stopped'
        this.place = place
    }
}

// Every loop and function of the reader's code calls this; see `loopGuard.ts`. The time counts
// from the first call in a task of the browser. A loop that waits for a timer has many tasks,
// so it may go on for as long as it likes.
let startedAt = 0
const taskEnd = new MessageChannel()
taskEnd.port1.onmessage = () => (startedAt = 0)
const markTask = taskEnd.port2.postMessage.bind(taskEnd.port2)
const now = performance.now.bind(performance)
window.__stopEndlessCode = (place) => {
    if (!startedAt) {
        startedAt = now()
        markTask(null)
    } else if (now() - startedAt > TIME_LIMIT) {
        throw new EndlessCodeError(place)
    }
}

/** How many letters have to change to get from one name to the other. */
function countChanges(from, to) {
    let row = Array.from({ length: to.length + 1 }, (_, i) => i)
    for (let i = 0; i < from.length; i++) {
        const next = [i + 1]
        for (let j = 0; j < to.length; j++) {
            const replaced = row[j] + (from[i] === to[j] ? 0 : 1)
            next.push(Math.min(replaced, row[j + 1] + 1, next[j] + 1))
        }
        row = next
    }
    return row.at(-1)
}

/**
 * The component that a name is likely meant for, spelled in the same way.
 *
 * `<my-table>` is one of the reader that has no import, and not a `<b-table>`. So only a name
 * with the prefix of Buefy, or with a letter next to it on the keyboard, can have typos. One like
 * `<bbutton>` or `<breadcrum>` can have a single one, because `<tasks>` isn't meant for `<b-tabs>`.
 */
function findSimilar(name, buefyComponents, others) {
    const plain = (text) => text.replaceAll('-', '').toLowerCase()
    // More than two are another word, and so is one in three letters of a short name
    const limitOf = (text) => Math.min(2, Math.floor((text.length + 1) / 3))
    let best
    let fewest = Infinity
    const compare = (component, count, limit) => {
        if (count > limit || count >= fewest) return
        fewest = count
        best = component
    }

    const [, rest] = /^(?:[bvghn]-|bb-|B(?=[A-Z]))(.+)$/.exec(name) ?? []
    const wanted = plain(rest ?? name)
    const isPlain = /^[a-z]+$/.test(name)
    const plainLimit = isPlain && name.length > 4 ? 1 : 0
    for (const component of buefyComponents) {
        const other = plain(component.slice(1))
        // `<b-tab>` and `<b-step>` have a longer name
        const count = other === `${wanted}item` ? 0 : countChanges(wanted, other)
        compare(component, count, rest ? limitOf(wanted) : plainLimit)
        if (isPlain) compare(component, countChanges(wanted, plain(component)), plainLimit)
    }
    const whole = plain(name)
    for (const component of others) {
        compare(component, countChanges(whole, plain(component)), limitOf(whole))
    }
    const isPascal = /^[A-Z][^-]*$/.test(name)
    return isPascal ? best : best?.replace(/\B[A-Z]/g, '-$&').toLowerCase()
}

/** Whether the browser knows this tag, such as a custom element or `<center>`. Vue doesn't. */
function isElement(name) {
    // `<Button>` is meant to be a component
    if (!/^[a-z][\w-]*$/.test(name)) return false
    if (name.includes('-')) return !!customElements.get(name)
    return !(document.createElement(name) instanceof HTMLUnknownElement)
}

/** Code can define a custom element in `onMounted()`, or in a file that it loads later. */
async function waitForElement(name, similar) {
    await null
    // With a similar component it is a typo, which needs no wait
    if (similar || !name.includes('-') || isElement(name)) return
    const isDefined = customElements.whenDefined(name).catch(() => {})
    await Promise.race([isDefined, new Promise((resolve) => setTimeout(resolve, ELEMENT_TIME))])
}

function reportMissing(name, similar, file) {
    if (isElement(name)) return
    const suggestion = similar ? ` Did you mean “${similar}”?` : ''
    report('missing', `There is no component “${name}”.${suggestion}`, { file, place: name })
}

const reportError = (error) =>
    report('runtime', error, {
        file: fileOf(error),
        place: error instanceof EndlessCodeError ? error.place : undefined,
    })

window.addEventListener('error', (event) => {
    // Resizing something in an observer causes this. It is harmless, and nobody can fix it.
    if (/^ResizeObserver loop/.test(event.message)) return
    reportError(event.error ?? event.message)
})
window.addEventListener('unhandledrejection', (event) => reportError(event.reason))
document.addEventListener('securitypolicyviolation', (event) => {
    const target = event.blockedURI.slice(0, 200)
    report('runtime', `Blocked: ${target}. The preview only loads files from the Buefy site.`)
})

// Intervals that outlive the app, as a sign that the next run needs a new frame
const intervals = new Set()
const { setInterval, clearInterval } = window
window.setInterval = (...args) => {
    const id = setInterval.apply(window, args)
    intervals.add(id)
    return id
}
window.clearInterval = (id) => {
    intervals.delete(id)
    clearInterval.call(window, id)
}

// A link would replace the preview with another page. The address of this page is
// `about:srcdoc`, so that even goes for a link to a place on the page.
window.addEventListener('click', (event) => {
    const link = event.target instanceof Element && event.target.closest('a[href]')
    if (!link || event.defaultPrevented) return
    event.preventDefault()
    const href = link.getAttribute('href')
    if (!href.startsWith('#')) {
        report('warning', `Links don’t open in the preview: ${href}`)
    } else if (href.length > 1) {
        document.getElementById(decodeURIComponent(href.slice(1)))?.scrollIntoView()
    }
})
// Without `.prevent` a form would do the same
window.addEventListener('submit', (event) => {
    if (event.defaultPrevented) return
    event.preventDefault()
    report('warning', 'Forms can’t be sent from the preview. Did you mean @submit.prevent?')
})
window.addEventListener('pagehide', () => send({ type: 'left' }))

// The docs need to know that a click comes, or they take the focus back. Not `pointerover`,
// which also comes when the page changes below a mouse that rests.
let pointerAt = -Infinity
function sendPointer(event) {
    if (!event.isTrusted || now() - pointerAt < 100) return
    pointerAt = now()
    send({ type: 'pointer' })
}
for (const type of ['pointermove', 'pointerdown']) window.addEventListener(type, sendPointer, true)

const style = document.getElementById('preview-style')
let hasStylesheets = true

/** Whether something of the last run is still here, such as a toast. */
const hasLeftovers = () =>
    intervals.size > 0 || document.body.children.length > 0 || document.documentElement.className

async function start({ id, modules, css }) {
    send({ type: 'started', id })
    if (app) {
        run = null
        try {
            app.unmount()
        } catch {
            send({ type: 'leftovers', id })
            return
        }
        app = null
    }
    document.getElementById('app')?.remove()
    if (hasLeftovers()) {
        send({ type: 'leftovers', id })
        return
    }

    const current = (run = { id })
    reported.clear()
    style.textContent = css
    if (!hasStylesheets) {
        send({ type: 'unavailable' })
        return
    }
    let packages
    try {
        packages = await Promise.all([import('vue'), import('buefy')])
    } catch {
        send({ type: 'unavailable' })
        return
    }
    for (const address of files.keys()) URL.revokeObjectURL(address)
    files.clear()
    // Each file only imports earlier ones, so their addresses are known. They stay until the
    // next run, because `import()` can ask for a file later.
    const addresses = []
    for (const { path, parts } of modules) {
        const js = parts.map((part) =>
            typeof part === 'number' ? JSON.stringify(addresses[part]) : part,
        )
        const address = URL.createObjectURL(new Blob(js, { type: 'text/javascript' }))
        addresses.push(address)
        files.set(address, path)
    }
    try {
        const { default: App } = await import(addresses.at(-1))
        if (run !== current) return
        const [{ createApp }, { default: Buefy }] = packages
        const root = document.createElement('div')
        root.id = 'app'
        document.body.append(root)
        app = createApp(App)
        app.config.errorHandler = (error) => {
            console.error(error)
            reportError(error)
        }
        app.config.warnHandler = (message, instance, trace) => {
            console.warn(`[Vue warn]: ${message}${trace}`)
            // Vue also says this when `setup()` has thrown, which the reader knows by now
            if (reported.size && message.startsWith('Component is missing template')) return
            const file = instance?.$options.__file
            const [, name] = /^Failed to resolve component: (\S{1,100})/.exec(message) ?? []
            if (!name) {
                report('warning', message, { file })
                return
            }
            const own = { ...app._context.components, ...instance?.$options.components }
            const others = Object.keys(own).filter((other) => !components.includes(other))
            const similar = findSimilar(name, components, others)
            checks.push(
                waitForElement(name, similar).then(() => {
                    if (run === current) reportMissing(name, similar, file)
                }),
            )
        }
        app.use(Buefy)
        const components = Object.keys(app._context.components)
        const checks = []
        app.mount(root)
        // The page takes a run without problems for a good one as soon as it is rendered
        await Promise.all(checks)
    } catch (error) {
        console.error(error)
        if (run === current) reportError(error)
    } finally {
        if (run === current) send({ type: 'rendered', id })
    }
}

/** By what they do, because a failed one can leave an empty stylesheet behind. */
function checkStylesheets() {
    const icon = document.createElement('i')
    icon.className = 'mdi-set'
    document.body.append(icon)
    const hasIcons = getComputedStyle(icon).fontFamily.includes('Material')
    icon.remove()
    return hasIcons && !!getComputedStyle(document.documentElement).getPropertyValue('--bulma-text')
}

function setTheme(theme) {
    document.documentElement.dataset.theme = theme
}

// The site that has opened the docs can find this frame. It must not talk to the code in here,
// which could answer with what the reader has typed.
window.addEventListener(
    'message',
    (event) => {
        const source = apply(getSource, event, [])
        if (source && source !== window && source !== parent) apply(stopEvent, event, [])
    },
    true,
)
window.addEventListener('message', function connect(event) {
    if (event.source !== window.parent || !event.ports[0]) return
    window.removeEventListener('message', connect)
    const [port] = event.ports
    // They have loaded or failed by now, as the docs wait for the `load` of this page
    hasStylesheets = checkStylesheets()
    // Bound now, before the reader's code can replace it
    send = port.postMessage.bind(port)
    port.onmessage = (event) => {
        const data = apply(getData, event, [])
        if (data.type === 'ping') send({ type: 'pong' })
        // These can call the reader's code, which would find the port in `window.event`. A
        // timer has no event.
        else if (data.type === 'theme') setTimeout(setTheme, 0, data.theme)
        else if (data.type === 'run') setTimeout(start, 0, data)
    }
})
