import { spawn, type ChildProcess } from 'node:child_process'
import type { Socket } from 'node:net'
import { pathToFileURL } from 'node:url'

import { build } from 'vite'
import type { BrowserCommand } from 'vitest/node'

type Server = typeof import('./server')

const serverPath = `${process.cwd()}/node_modules/.server-render/server.mjs`

let server: Promise<Server> | undefined

const buildServer = async (): Promise<Server> => {
    // a normal build, like the package. Vite compiles components differently for a server
    await build({
        configFile: 'vitest.config.mts',
        logLevel: 'warn',
        build: {
            target: 'esnext',
            lib: { entry: 'test-browser/server.ts', formats: ['es'], fileName: () => 'server.mjs' },
            outDir: 'node_modules/.server-render',
            minify: false,
            rollupOptions: { external: [/^vue($|\/)/] },
        },
        define: { 'process.env.NODE_ENV': '"development"' },
    })
    return import(/* @vite-ignore */ serverPath)
}

/** Renders a template in Node, where Buefy finds no `window`, like on a real server. */
const renderOnServer: BrowserCommand<
    [template: string, withIcons?: boolean, withAdapter?: boolean]
> = async (_context, template, withIcons, withAdapter) => {
    server ??= buildServer()
    const { render } = await server
    // a server has handled other requests before, so a counter doesn't start at 0
    await render(template, undefined, withIcons, withAdapter)
    return render(template, undefined, withIcons, withAdapter)
}

/** Where a server can differ from the browser. */
export interface ServerEnvironment {
    timeZone: string
    /** The time in milliseconds, like `Date.now()`. */
    now: number
    locale?: string
    /** Writes AM and PM with a narrow no-break space, like Node.js 24. */
    hasNarrowSpaces?: boolean
}

/**
 * Runs in a process of its own, because the time zone and the clock belong to the process. It
 * renders one template after another, like a real server.
 *
 * It answers when Node.js would end: a request that leaves a timer behind has to fail, and so has
 * one with an error after its HTML is ready.
 */
const script = `
const RealDate = Date
let now = RealDate.now()
let hasNarrowSpaces = false
globalThis.Date = class extends RealDate {
    constructor(...args) {
        super(...(args.length ? args : [now]))
    }
    static now() {
        return now
    }
}
const { formatToParts } = Intl.DateTimeFormat.prototype
Intl.DateTimeFormat.prototype.formatToParts = function (date) {
    const parts = formatToParts.call(this, date)
    if (!hasNarrowSpaces) return parts
    return parts.map(({ type, value }) => ({ type, value: value.replaceAll(' ', '\\u202f') }))
}
// what the library logs would break the page, so it becomes a part of the HTML
let logged = ''
process.stdout.write = (text) => {
    logged += text
    return true
}
const { render } = await import(process.argv[1])
process.on('message', async ({ template, locale, ...environment }) => {
    ;({ now, hasNarrowSpaces } = environment)
    let html
    // waiting for the next request doesn't count as something left to do
    process.channel.unref()
    const tooLong = setTimeout(() => {
        process.send({ active: process.getActiveResourcesInfo().join() })
    }, 3000).unref()
    process.once('beforeExit', () => {
        clearTimeout(tooLong)
        process.channel.ref()
        process.send({ html: html === undefined ? undefined : logged + html })
        logged = ''
    })
    html = await render(template, locale)
})
process.on('disconnect', () => process.exit())
process.send('ready')
`

interface Answer {
    html?: string
    /** What still runs long after the request, such as `Timeout`. */
    active?: string
}

/** Longer than the 3 seconds after which the process itself says what still runs. */
const answerTimeout = 10_000

/**
 * Waits for a message of the process. Fails if the process ends first, and ends it if it doesn't
 * answer: in an endless loop it can't even notice that the tests are over.
 */
const nextMessage = (child: ChildProcess, request?: object) =>
    new Promise<Answer>((resolve, reject) => {
        let errors = ''
        const collect = (text: Buffer) => (errors += text)
        const stop = () => {
            clearTimeout(tooLong)
            child.stderr!.off('data', collect)
            child.off('message', onMessage).off('close', onClose)
        }
        const onMessage = (message: unknown) => {
            stop()
            resolve(message as Answer)
        }
        const onClose = (code: number | null) => {
            stop()
            reject(new Error(`the process ended with code ${code}\n${errors}`))
        }
        const tooLong = setTimeout(() => {
            stop()
            child.kill('SIGKILL')
            reject(new Error(`no answer after ${answerTimeout / 1000} seconds\n${errors}`))
        }, answerTimeout)
        child.stderr!.on('data', collect)
        child.on('message', onMessage).on('close', onClose)
        if (request) child.send(request, (error) => error && reject(error))
    })

const startProcess = async (timeZone: string) => {
    const url = pathToFileURL(serverPath).href
    const child = spawn(process.execPath, ['--input-type=module', '--eval', script, url], {
        env: { ...process.env, TZ: timeZone },
        stdio: ['ignore', 'ignore', 'pipe', 'ipc'],
    })
    await nextMessage(child)
    // don't keep Vitest from ending. The process ends with it, as its channel closes.
    child.unref()
    child.channel?.unref()
    ;(child.stderr as Socket).unref()
    return child
}

const processes = new Map<string, Promise<ChildProcess>>()
/** The last request of each time zone. One at a time, because a process has one clock. */
const queues = new Map<string, Promise<unknown>>()

const request = async (timeZone: string, template: string, environment: object) => {
    let child: ChildProcess | undefined
    try {
        if (!processes.has(timeZone)) processes.set(timeZone, startProcess(timeZone))
        child = await processes.get(timeZone)!
        const { html, active } = await nextMessage(child, { ...environment, template })
        if (active) throw new Error(`still active after the request: ${active}`)
        if (html === undefined) throw new Error('it never finished')
        return html
    } catch (error) {
        // the next request gets a new process, so only this one fails
        processes.delete(timeZone)
        child?.kill()
        const failure = error as Error
        failure.message = `The server failed on ${template}: ${failure.message}`
        throw failure
    }
}

/** Like `renderOnServer`, on a server in another place. */
const renderOnServerIn: BrowserCommand<[template: string, environment: ServerEnvironment]> = async (
    _context,
    template,
    { timeZone, ...environment },
) => {
    server ??= buildServer()
    await server
    const html = (queues.get(timeZone) ?? Promise.resolve()).then(() =>
        request(timeZone, template, environment),
    )
    queues.set(
        timeZone,
        html.catch(() => {}),
    )
    return html
}

export const commands = { renderOnServer, renderOnServerIn }

declare module 'vitest/browser' {
    interface BrowserCommands {
        /**
         * @param withIcons - With the adapters of `testIcons` in `app.ts`.
         * @param withAdapter - With `testAdapter` in `app.ts`.
         */
        renderOnServer: (
            template: string,
            withIcons?: boolean,
            withAdapter?: boolean,
        ) => Promise<string>
        renderOnServerIn: (template: string, environment: ServerEnvironment) => Promise<string>
    }
}
