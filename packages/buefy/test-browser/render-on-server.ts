import { execFile } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'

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
const renderOnServer: BrowserCommand<[template: string]> = async (_context, template) => {
    server ??= buildServer()
    const { render } = await server
    // a server has handled other requests before, so a counter doesn't start at 0
    await render(template)
    return render(template)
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

/** Runs in a process of its own, because the time zone and the clock belong to the process. */
const script = `
const { template, now, locale, hasNarrowSpaces, url } = JSON.parse(process.argv[1])
const RealDate = Date
globalThis.Date = class extends RealDate {
    constructor(...args) {
        super(...(args.length ? args : [now]))
    }
    static now() {
        return now
    }
}
if (hasNarrowSpaces) {
    const { formatToParts } = Intl.DateTimeFormat.prototype
    Intl.DateTimeFormat.prototype.formatToParts = function (date) {
        return formatToParts.call(this, date).map(({ type, value }) => ({
            type,
            value: value.replaceAll(' ', '\\u202f'),
        }))
    }
}
const { render } = await import(url)
process.stdout.write(await render(template, locale))
`

/** Like `renderOnServer`, on a server in another place. */
const renderOnServerIn: BrowserCommand<[template: string, environment: ServerEnvironment]> = async (
    _context,
    template,
    { timeZone, ...environment },
) => {
    server ??= buildServer()
    await server
    const url = pathToFileURL(serverPath).href
    const { stdout } = await promisify(execFile)(
        process.execPath,
        [
            '--input-type=module',
            '--eval',
            script,
            JSON.stringify({ ...environment, template, url }),
        ],
        { env: { ...process.env, TZ: timeZone }, maxBuffer: 1e8 },
    )
    return stdout
}

export const commands = { renderOnServer, renderOnServerIn }

declare module 'vitest/browser' {
    interface BrowserCommands {
        renderOnServer: (template: string) => Promise<string>
        renderOnServerIn: (template: string, environment: ServerEnvironment) => Promise<string>
    }
}
