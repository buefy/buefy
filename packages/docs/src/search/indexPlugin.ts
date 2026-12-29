import { resolve } from 'node:path'
import { runnerImport } from 'vite'
import type { Plugin } from 'vite'

import type { SearchIndex } from './types'

const ID = 'virtual:search-index'
const RESOLVED_ID = `\0${ID}`

/** Uses a module runner, because the code that reads the pages is part of the site and has its aliases. */
async function readIndex(root: string) {
    const { module } = await runnerImport<{ default: SearchIndex }>(
        resolve(root, 'search/buildIndex.ts'),
        {
            configFile: false,
            root,
            logLevel: 'error',
            resolve: { alias: { '@': root } },
        },
    )
    if (!Object.keys(module.default).length) throw new Error('The search index is empty')
    // Browsers read a text faster than the same object in code
    return `export default JSON.parse(${JSON.stringify(JSON.stringify(module.default))})`
}

/**
 * Provides `virtual:search-index` with what can be found in the pages, read from their sources.
 * Each version of the docs has its own index, because it is a file of the build.
 */
export function searchIndexPlugin(root: string): Plugin {
    const sources = ['pages', 'components', 'data', 'search'].map((name) => resolve(root, name))
    let isBuild = false
    let built = ''
    return {
        name: 'search-index',
        configResolved({ command }) {
            isBuild = command === 'build'
        },
        // Before the build has other work. The runner gives up on a file after a minute, and later
        // the build keeps the only thread busy for longer than that.
        async buildStart() {
            if (isBuild) built = await readIndex(root)
        },
        resolveId(id) {
            if (id === ID) return RESOLVED_ID
        },
        async load(id) {
            if (id === RESOLVED_ID) return isBuild ? built : readIndex(root)
        },
        // Only for the next time that a page asks. A page that has the index needn't reload.
        handleHotUpdate({ file, server }) {
            if (!sources.some((folder) => file.startsWith(folder))) return
            const index = server.moduleGraph.getModuleById(RESOLVED_ID)
            if (index) server.moduleGraph.invalidateModule(index)
        },
    }
}
