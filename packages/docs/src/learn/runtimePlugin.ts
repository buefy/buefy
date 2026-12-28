import * as fs from 'node:fs'
import * as path from 'node:path'
import { build, transformWithEsbuild } from 'vite'
import type { Connect, Plugin } from 'vite'

import { charactersOf, readMdi, readSources, subset, wordsIn } from '../icons/siteIcons'
import { RUNTIME_FILES, RUNTIME_FOLDER } from './runtimeFiles'

type Source = string | Uint8Array

const MIME_TYPES: Record<string, string> = {
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.woff2': 'font/woff2',
}

/** Every icon has its place in one of these private areas of Unicode. */
const ALL_ICONS = 'U+F0000-F1FFF, U+E000-F8FF'

/**
 * Splits the icons into two WOFF2 files, next to the stylesheet: a small one for the icons that
 * the examples use, and one with all. Browsers load a file only for the characters in its range.
 *
 * @param common - The characters in the small file.
 * @throws When the stylesheet has another form than expected, for example after an update.
 */
export function useIconsFont(css: string, common: Iterable<string>): string {
    const face = (file: string, range: string) =>
        `@font-face{font-family:"Material Design Icons";src:url("${file}") format("woff2");font-weight:normal;font-style:normal;unicode-range:${range}}`
    const codes = [...common].map((text) => `U+${text.codePointAt(0)!.toString(16)}`)
    let count = 0
    const result = css.replace(/@font-face\s*{[^}]*}/g, () => {
        count++
        // Where both have a character, the browser takes the last one
        return (
            face(RUNTIME_FILES.iconsFont, ALL_ICONS) +
            face(RUNTIME_FILES.commonIconsFont, codes.join(','))
        )
    })
    if (count !== 1 || !css.includes('"Material Design Icons"')) {
        throw new Error('The stylesheet of the icons has changed: adapt runtimePlugin.ts')
    }
    return result.replace(/\/\*# sourceMappingURL=.*?\*\//, '')
}

/**
 * Packs the compiler and all it needs into one file, which the frame of the compiler loads.
 *
 * @param isSmall - Saves another 11 kB (gzip), but takes ten seconds instead of one.
 */
async function packCompiler(folder: string, isSmall: boolean): Promise<string> {
    const result = await build({
        configFile: false,
        root: folder,
        logLevel: 'warn',
        plugins: [withoutJsxPlugin()],
        build: {
            write: false,
            target: 'esnext',
            minify: isSmall ? 'terser' : 'esbuild',
            modulePreload: false,
            rollupOptions: {
                input: path.join(folder, 'compilerFrame.ts'),
                output: { inlineDynamicImports: true },
            },
        },
    })
    const [output] = [result].flat().flatMap((item) => ('output' in item ? item.output : []))
    if (output.type !== 'chunk' || output.imports.length) {
        throw new Error('The compiler has to be one file')
    }
    return output.code
}

/** Reads the files of the runtime. `packages` is the folder with all packages of the repository. */
function createReaders(
    packages: string,
    isBuild: () => boolean,
): Record<string, () => Promise<Source>> {
    const modules = path.join(packages, '../node_modules')
    const read = (file: string) => {
        if (!fs.existsSync(file)) {
            throw new Error(
                `${file} is missing. The preview runs the built library: ` +
                    'run "npm -w buefy run build" first.',
            )
        }
        return fs.readFileSync(file)
    }
    const { pack, fonts } = readMdi(modules)
    const commonIcons = () => {
        const words = wordsIn(readSources(packages), pack.prefix)
        return [...charactersOf(pack)].flatMap(([name, text]) => (words.has(name) ? [text] : []))
    }
    return {
        // The development build, because the other one has no warnings to show to the reader.
        // It has comments and long names, and is less than half the size without them.
        [RUNTIME_FILES.vue]: async () => {
            const file = path.join(modules, 'vue/dist/vue.runtime.esm-browser.js')
            const { code } = await transformWithEsbuild(read(file).toString(), file, {
                minify: true,
                legalComments: 'inline',
                sourcemap: false,
                target: 'esnext',
            })
            return code
        },
        [RUNTIME_FILES.buefy]: async () => read(path.join(packages, 'buefy/dist/buefy.esm.min.js')),
        [RUNTIME_FILES.buefyCss]: async () =>
            read(path.join(packages, 'buefy/dist/css/buefy.min.css')),
        [RUNTIME_FILES.iconsCss]: async () =>
            useIconsFont(
                read(path.join(modules, '@mdi/font/css/materialdesignicons.min.css')).toString(),
                commonIcons(),
            ),
        [RUNTIME_FILES.iconsFont]: async () =>
            read(path.join(modules, '@mdi/font/fonts/materialdesignicons-webfont.woff2')),
        [RUNTIME_FILES.commonIconsFont]: () => subset(fonts[0], commonIcons()),
        [RUNTIME_FILES.compiler]: () =>
            packCompiler(path.join(packages, 'docs/src/learn'), isBuild()),
    }
}

/**
 * Puts Vue, the built Buefy, its CSS and the icons into the site, for the preview of Learn and
 * the Playground.
 *
 * @remarks
 * The preview has no origin of its own (see `previewDocument.ts`), so it loads them like another
 * site would. In production `netlify.toml` and `headerRules()` in `site/assemble.ts` send the
 * header that allows it. The two servers of Vite get it here, and also for the mock API, which
 * is open to other sites in production too.
 */
export function learnRuntimePlugin(packages: string): Plugin {
    let base = '/'
    let isBuild = false
    const readers = createReaders(packages, () => isBuild)

    const allowPreview: Connect.NextHandleFunction = (request, response, next) => {
        const { pathname } = new URL(request.url!, 'http://localhost')
        const inSite = pathname.startsWith(base) ? pathname.slice(base.length) : ''
        if (inSite.startsWith(`${RUNTIME_FOLDER}/`) || pathname.startsWith('/api/')) {
            response.setHeader('Access-Control-Allow-Origin', '*')
        }
        next()
    }

    return {
        name: 'learn-runtime',
        configResolved(config) {
            base = config.base
            isBuild = config.command === 'build'
        },
        configureServer(server) {
            const cache = new Map<string, Promise<Source>>()
            // It takes a second to pack, so only again after a change
            server.watcher.on('change', (file) => {
                if (path.dirname(file).endsWith('/src/learn')) cache.delete(RUNTIME_FILES.compiler)
            })
            server.middlewares.use(allowPreview)
            server.middlewares.use(`${base}${RUNTIME_FOLDER}`, async (request, response) => {
                const name = new URL(request.url!, 'http://localhost').pathname.slice(1)
                if (!Object.hasOwn(readers, name)) {
                    response.statusCode = 404
                    response.end()
                    return
                }
                try {
                    // Buefy may be built again while this server runs
                    if (name.startsWith('buefy')) cache.delete(name)
                    if (!cache.has(name)) cache.set(name, readers[name]())
                    const source = await cache.get(name)!
                    response.setHeader('Content-Type', MIME_TYPES[path.extname(name)])
                    response.setHeader('Cache-Control', 'no-cache')
                    response.end(source)
                } catch (error) {
                    server.config.logger.error((error as Error).message)
                    response.statusCode = 500
                    response.end()
                }
            })
        },
        configurePreviewServer(server) {
            server.middlewares.use(allowPreview)
        },
        async generateBundle() {
            for (const [name, read] of Object.entries(readers)) {
                this.emitFile({
                    type: 'asset',
                    fileName: `${RUNTIME_FOLDER}/${name}`,
                    source: await read(),
                })
            }
        },
    }
}

/**
 * Keeps the JSX compiler of `@vue/repl` out of the build. `compileSfc()` refuses JSX, but the
 * file of 4 MB would still be part of every packed version of the docs.
 */
function withoutJsxPlugin(): Plugin {
    const ID = '\0learn-no-jsx'
    return {
        name: 'learn-without-jsx',
        apply: 'build',
        enforce: 'pre',
        resolveId(id, importer) {
            if (/^\.\/jsx-[\w-]+\.js$/.test(id) && importer?.includes('@vue/repl/')) return ID
        },
        load(id) {
            if (id === ID) return 'export const transformJSX = (code) => code'
        },
    }
}
