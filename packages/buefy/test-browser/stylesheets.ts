import { resolve } from 'node:path'

import { compileString } from 'sass'
import type { BrowserCommand } from 'vitest/node'

import { compileBulmaParts, stripBulma } from '../build/strip-bulma.mjs'

const compile = (source: string) =>
    compileString(source, {
        loadPaths: [resolve('src/scss'), resolve('../../node_modules')],
        quietDeps: true,
        logger: { warn: () => {} },
    }).css

let buefy: { standalone: string; only: string } | undefined

/** `buefy-standalone.css` and `buefy-only.css`, made in the same way as in the build. */
const compileBuefy: BrowserCommand<[]> = () => {
    if (!buefy) {
        const standalone = compile('@use "buefy";')
        buefy = { standalone, only: stripBulma(standalone, compileBulmaParts()) }
    }
    return buefy
}

/** The CSS of an app that compiles Bulma with its own variables. */
const compileBulma: BrowserCommand<[settings?: string]> = (_context, settings = '') =>
    compile(`${settings} @use "bulma/bulma";`)

export const stylesheetCommands = { compileBuefy, compileBulma }

declare module 'vitest/browser' {
    interface BrowserCommands {
        compileBuefy: () => Promise<{ standalone: string; only: string }>
        compileBulma: (settings?: string) => Promise<string>
    }
}
