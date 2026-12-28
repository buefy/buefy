import type { OutputBundle, OutputChunk } from 'rollup'

/** Source files that a page needs besides those of every page. Without the path to `src/`. */
export type PageModules = Record<string, string[]>

/**
 * Reads which files the router imports for each page, from its source: Rollup's bundle doesn't
 * say which address a file is for.
 */
export function readPageModules(router: string, keys: string[]): PageModules {
    const imports = new Map<string, string[]>()
    // Everything after the last template is a child of it
    let template: string[] = []
    const templates = new Map(
        [...router.matchAll(/const (\w+) = \(\) => import\('@\/([^']+)'\)/g)].map(
            ([, name, file]) => [name, file],
        ),
    )
    const pattern =
        /\bcomponent: (\w+),\s*children|\broute\(\s*(?:'([^']+)'|key),\s*\(\) => import\('@\/([^']+)'\)/g
    for (const [, parent, key = 'learn/*', file] of router.matchAll(pattern)) {
        if (parent) template = [templates.get(parent)!]
        else imports.set(key, [...template, file])
    }
    return Object.fromEntries(
        keys.map((key) => {
            const files = imports.get(key) ?? (key.startsWith('learn/') && imports.get('learn/*'))
            if (!files) throw new Error(`Found no file of the page "${key}" in router/index.ts`)
            return [key, files]
        }),
    )
}

/**
 * The scripts and styles that load together with these source files, without those that
 * `index.html` asks for already.
 */
export function filesOf(modules: string[], bundle: OutputBundle): string[] {
    const chunks = Object.values(bundle).filter((file) => file.type === 'chunk')
    const found = new Set<string>()
    const add = (chunk: OutputChunk) => {
        if (found.has(chunk.fileName)) return
        found.add(chunk.fileName)
        for (const name of chunk.imports) {
            const imported = bundle[name]
            if (imported?.type === 'chunk') add(imported)
        }
        chunk.viteMetadata?.importedCss.forEach((name) => found.add(name))
    }
    chunks.filter(({ isEntry }) => isEntry).forEach(add)
    const loaded = new Set(found)
    for (const module of modules) {
        const chunk = chunks.find(({ moduleIds }) =>
            moduleIds.some((id) => id.split('?')[0].endsWith(`/src/${module}`)),
        )
        if (!chunk) throw new Error(`No script has ${module}`)
        add(chunk)
    }
    return [...found].filter((file) => !loaded.has(file))
}

/**
 * Tags that load the files of a page together with the main script. Otherwise the browser first
 * hears of them when that script runs.
 *
 * Styles are only fetched. The router adds them when it opens the page, in the usual order.
 */
export function preloadTags(files: string[], base: string): string {
    return files
        .map((file) =>
            file.endsWith('.css')
                ? `<link rel="preload" as="style" crossorigin href="${base}${file}">`
                : `<link rel="modulepreload" crossorigin href="${base}${file}">`,
        )
        .join('\n      ')
}
