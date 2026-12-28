/** The files of the reader's code. The paths start in the folder `src`. */
export type Project = Record<string, string>

export const MAIN_FILE = 'App.vue'
export const MAX_FILES = 12
/** Of all files together. */
export const MAX_LENGTH = 200 * 1000

/**
 * One folder at most, and no name starts with a dot, so `..` is out too. That way no path can
 * replace a file around the reader's code, such as `package.json`.
 */
const PATH = /^([a-z][\w-]*\/)?[A-Za-z][\w.-]*\.(vue|ts|js|css)$/
const MAX_PATH_LENGTH = 80
/** The start of the app, which is the same in every project. */
const START_FILE = 'main.ts'

export const singleFile = (code: string): Project => ({ [MAIN_FILE]: code })

export const isFilePath = (path: string) =>
    path.length <= MAX_PATH_LENGTH && PATH.test(path) && path !== START_FILE

/** How the reader knows a file. A path with a slash at the start is not in `src`. */
export const shownPath = (path: string) => (path.startsWith('/') ? path.slice(1) : `src/${path}`)
export const nameOfFile = (path: string) => path.slice(path.lastIndexOf('/') + 1)

/**
 * Returns the files of something that comes from a link or from storage, where others can write.
 * Files with another path are left out.
 *
 * @returns `null` for anything that has no files, or too much of them.
 */
export function readFiles(value: unknown): Project | null {
    if (typeof value !== 'object' || value === null) return null
    const entries = Object.entries(value)
    if (entries.length > MAX_FILES + 2) return null
    const files = entries.filter(([path]) => isFilePath(path))
    if (files.length > MAX_FILES || files.some(([, text]) => typeof text !== 'string')) return null
    const length = files.reduce((sum, [, text]) => sum + text.length, 0)
    return length > MAX_LENGTH ? null : Object.fromEntries(files)
}

/** The same for files that must be a whole app. */
export function readProject(value: unknown): Project | null {
    const files = readFiles(value)
    return files && Object.hasOwn(files, MAIN_FILE) ? files : null
}

/** The paths whose text isn't the same in both, or that only one of them has. */
export function changedFiles(a: Project, b: Project): string[] {
    const paths = new Set([...Object.keys(a), ...Object.keys(b)])
    return [...paths].filter((path) => a[path] !== b[path])
}

/** Where the import goes, before an ending is added. `null` if that is outside of `src`. */
function toPath(from: string, target: string): string | null {
    const parts = target.startsWith('@/') ? [] : from.split('/').slice(0, -1)
    for (const part of target.replace(/^@\//, '').split('/')) {
        if (part === '..') {
            if (!parts.length) return null
            parts.pop()
        } else if (part && part !== '.') parts.push(part)
    }
    return parts.join('/')
}

export const isLocalImport = (target: string) => /^(\.{1,2}|@)\//.test(target)

/**
 * Finds the file of an import as Vite does. It adds the endings of scripts, but not `.vue`.
 *
 * @returns The path, or a sentence for the reader that says what is wrong.
 */
export function resolveImport(
    files: Project,
    from: string,
    target: string,
): { path: string } | { error: string } {
    const path = toPath(from, target)
    if (path === null) return { error: `“${target}” is outside of the folder src.` }

    const candidates = [path, `${path}.js`, `${path}.ts`, `${path}/index.js`, `${path}/index.ts`]
    // TypeScript names the file that it will become
    if (!from.endsWith('.js')) candidates.push(path.replace(/\.js$/, '.ts'))
    const found = candidates.find((candidate) => Object.hasOwn(files, candidate))
    if (found) return { path: found }

    if (Object.hasOwn(files, `${path}.vue`)) {
        return { error: `“${target}” needs its ending: “${target}.vue”.` }
    }
    const similar = Object.keys(files).find((file) =>
        [...candidates, `${path}.vue`].some((name) => name.toLowerCase() === file.toLowerCase()),
    )
    const hint = similar ? ` Did you mean ${shownPath(similar)}? Capital letters count.` : ''
    return { error: `There is no file “${target}”.${hint}` }
}
