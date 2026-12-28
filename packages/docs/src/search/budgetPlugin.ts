import { gzipSync } from 'node:zlib'
import type { Plugin } from 'vite'

import { loadedWith } from '../learn/budgetPlugin'
import type { Chunk } from '../learn/budgetPlugin'

/** In kB with gzip, with some room for new pages and for Buefy itself, which every page loads. */
const LIMITS = {
    /** The search with its index, which load when somebody opens it. */
    search: 25,
    /** The JavaScript that every page loads before its own. */
    everyPage: 230,
}

const isSearchPart = (id: string) =>
    /\/src\/components\/search\/(SearchDialog\.vue|searchPages\.ts)|virtual:search-index/.test(id)

/** The files of the search that no page has already, and those that every page loads. */
export function filesOfSearch(chunks: Record<string, Chunk>) {
    const everyPage = new Set<string>()
    const search = new Set<string>()
    for (const [name, { isEntry, moduleIds }] of Object.entries(chunks)) {
        if (isEntry) loadedWith(chunks, name, everyPage)
        if (moduleIds.some(isSearchPart)) loadedWith(chunks, name, search)
    }
    return {
        everyPage: [...everyPage],
        search: [...search].filter((name) => !everyPage.has(name)),
        /** Parts of the search in files that every page loads, which must not be. */
        early: [...everyPage].flatMap((name) => chunks[name].moduleIds.filter(isSearchPart)),
    }
}

/** Fails the build when the search or the start of the site has grown too large. */
export function searchBudgetPlugin(): Plugin {
    return {
        name: 'search-budget',
        apply: 'build',
        enforce: 'post',
        generateBundle: {
            order: 'post',
            handler(_, bundle) {
                const chunks: Record<string, Chunk & { code: string }> = {}
                for (const [name, file] of Object.entries(bundle)) {
                    if (file.type === 'chunk') chunks[name] = file
                }
                const { early, ...files } = filesOfSearch(chunks)
                if (early.length) {
                    this.error(`Only the opened search may load these:\n${early.join('\n')}`)
                }
                if (!files.search.length) this.error('The build has no search')
                for (const key of ['search', 'everyPage'] as const) {
                    const sizes = files[key].map(
                        (name) => [name, gzipSync(chunks[name].code).length / 1000] as const,
                    )
                    const total = sizes.reduce((sum, [, size]) => sum + size, 0)
                    const text = `${key} loads ${total.toFixed(1)} kB (gzip), of at most ${LIMITS[key]}`
                    const list = sizes.map(([name, size]) => `${name} ${size.toFixed(1)}`)
                    if (total > LIMITS[key]) this.error(`${text}:\n${list.join('\n')}`)
                    this.info(text)
                }
            },
        },
    }
}
