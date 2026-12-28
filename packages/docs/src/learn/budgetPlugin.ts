import { gzipSync } from 'node:zlib'
import type { Plugin } from 'vite'

import { RUNTIME_FILES, RUNTIME_FOLDER } from './runtimeFiles'

/**
 * What the first visit of a page may load on top of the rest of the site, in kB. Without the font
 * of the icons, and without the text and the code of the lesson, which are 2 or 3 kB.
 *
 * Those with the editor have some room, because the preview loads all of Buefy, which grows with
 * each release.
 */
const LIMITS = [
    { page: 'pages/Playground.vue', hasEditor: true, limit: 850 },
    { page: 'pages/learn/LessonPage.vue', hasEditor: true, limit: 850 },
    { page: 'pages/learn/LearnHome.vue', hasEditor: false, limit: 15 },
    { page: 'pages/learn/LearnCertificate.vue', hasEditor: false, limit: 10 },
]

/** The parts of Rollup's chunks that count here. */
export interface Chunk {
    facadeModuleId: string | null
    moduleIds: string[]
    imports: string[]
    dynamicImports: string[]
    isEntry: boolean
    isDynamicEntry: boolean
}

/** Pages and parts that may load the editor and the compiler. */
const isLearnPage = (id: string) =>
    /\/src\/(learn\/|pages\/learn\/|pages\/Playground\.vue|templates\/Learn\.vue)/.test(id)
/**
 * The page or part that a chunk is for. Rollup gives none when other chunks use something of the
 * same chunk. A page of Learn is still in its list of modules, but perhaps only as one of its
 * blocks, such as `LessonPage.vue?vue&type=script`.
 */
const pageOf = ({ facadeModuleId, moduleIds }: Chunk) =>
    facadeModuleId ??
    moduleIds.find((id) => isLearnPage(id) && !id.includes('/src/learn/'))?.split('?')[0]
/** What the other pages must not load. The router needs the two small files with constants. */
const isLearnCode = (id: string) =>
    /\/node_modules\/(@codemirror|@lezer|codemirror|@vue\/(repl|compiler-sfc))\//.test(id) ||
    (/\/src\/learn\//.test(id) && !/\/(codeHash|runtimeFiles)\.ts$/.test(id))

/** The files that load together with `name`, itself included. */
export function loadedWith(chunks: Record<string, Chunk>, name: string, found = new Set<string>()) {
    if (found.has(name) || !chunks[name]) return found
    found.add(name)
    for (const imported of chunks[name].imports) loadedWith(chunks, imported, found)
    return found
}

/**
 * Returns the modules of the compiler that a page of the site has. All of it belongs into
 * `compiler.js`, whose frame keeps the reader's code away from the page.
 */
export function findCompiler(chunks: Record<string, Chunk>): string[] {
    return Object.values(chunks)
        .flatMap(({ moduleIds }) => moduleIds)
        .filter((id) =>
            /\/node_modules\/@vue\/(repl|compiler-sfc)\/|\/src\/learn\/compile(Sfc|rFrame)\.ts/.test(
                id,
            ),
        )
}

/** The way into the Playground, which an example loads when somebody presses its button. */
const isHandOver = ({ moduleIds }: Chunk) =>
    moduleIds.some((id) => id.endsWith('/src/learn/handOver.ts')) &&
    moduleIds.every((id) => id.includes('/src/learn/'))

/** Returns the pages outside of Learn that load a part of it, as `page: module`. */
export function findLeaks(chunks: Record<string, Chunk>): string[] {
    return Object.entries(chunks).flatMap(([name, chunk]) => {
        const page = pageOf(chunk) ?? name
        if (!(chunk.isEntry || chunk.isDynamicEntry) || isLearnPage(page)) return []
        if (isHandOver(chunk)) return []
        return [...loadedWith(chunks, name)]
            .flatMap((file) => chunks[file].moduleIds.filter(isLearnCode))
            .map((id) => `${page}: ${id}`)
    })
}

/**
 * The files that this page needs and no page outside of Learn has.
 *
 * @param hasEditor - Whether the parts count that load later, such as the compiler.
 */
export function filesOfPage(
    chunks: Record<string, Chunk>,
    page: string,
    hasEditor: boolean,
): string[] {
    const elsewhere = new Set<string>()
    const files = new Set<string>()
    for (const [name, chunk] of Object.entries(chunks)) {
        const id = pageOf(chunk)
        if (!chunk.isEntry && !chunk.isDynamicEntry) continue
        if (!id || !isLearnPage(id)) loadedWith(chunks, name, elsewhere)
        else if (id.endsWith(`/src/${page}`) || (hasEditor && id.includes('/src/learn/'))) {
            loadedWith(chunks, name, files)
        }
    }
    return [...files].filter((file) => !elsewhere.has(file))
}

/**
 * Fails the build when another page loads a part of Learn, or when a page of Learn has grown too
 * large. Nobody would notice either of them otherwise.
 */
export function learnBudgetPlugin(): Plugin {
    return {
        name: 'learn-budget',
        apply: 'build',
        enforce: 'post',
        generateBundle: {
            order: 'post',
            handler(_, bundle) {
                const chunks = Object.fromEntries(
                    Object.entries(bundle).flatMap(([name, file]) =>
                        file.type === 'chunk' ? [[name, file]] : [],
                    ),
                )
                const leaks = findLeaks(chunks)
                if (leaks.length) {
                    this.error(`Only Learn and the Playground may load these:\n${leaks.join('\n')}`)
                }

                const compiler = findCompiler(chunks)
                if (compiler.length) {
                    this.error(`No page may load the compiler itself:\n${compiler.join('\n')}`)
                }

                const sizeOf = (name: string) => {
                    const file = bundle[name]
                    return gzipSync(file.type === 'chunk' ? file.code : file.source).length / 1000
                }
                const runtime = Object.values(RUNTIME_FILES)
                    .filter((file) => file !== RUNTIME_FILES.iconsFont)
                    .map((file) => `${RUNTIME_FOLDER}/${file}`)
                for (const { page, hasEditor, limit } of LIMITS) {
                    const files = filesOfPage(chunks, page, hasEditor)
                    const sizes = [...files, ...(hasEditor ? runtime : [])].map(
                        (name) => [name, sizeOf(name)] as const,
                    )
                    const total = Math.round(sizes.reduce((sum, [, size]) => sum + size, 0))
                    const list = sizes.map(([name, size]) => `${name} ${size.toFixed(1)}`)
                    const text = `${page} loads ${total} kB of its own (gzip), of at most ${limit}`
                    if (total > limit) this.error(`${text}:\n${list.join('\n')}`)
                    this.info(text)
                }
            },
        },
    }
}
