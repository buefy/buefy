import { computed, ref, shallowRef } from 'vue'

import { isFilePath, MAIN_FILE, MAX_FILES } from './project'
import type { Project } from './project'
import { TEMPLATE_FILES } from './projectTemplate'

const NEW_COMPONENT = `<script setup lang="ts">
</script>

<template>
    <div></div>
</template>
`

/** The files of a lesson or of the Playground, and the one that is open. */
export function useProject(
    initialFiles: Project,
    options: {
        open?: string
        /** Files that the reader can only look at, besides those of the template. */
        readonly?: string[]
    } = {},
) {
    /** The reader's files. Give it another object to change it. */
    const files = shallowRef(initialFiles)
    const openPath = ref(options.open ?? MAIN_FILE)
    const allFiles = computed((): Project => ({ ...files.value, ...TEMPLATE_FILES }))

    const isLocked = (path: string) =>
        Object.hasOwn(TEMPLATE_FILES, path) || !!options.readonly?.includes(path)

    /** Path of the file in the editor. */
    const open = computed({
        get: () => (Object.hasOwn(allFiles.value, openPath.value) ? openPath.value : MAIN_FILE),
        set: (path) => (openPath.value = path),
    })
    /** Text of the file in the editor. */
    const source = computed({
        get: () => allFiles.value[open.value],
        set: (text) => {
            // The editor also reports what it has just been given, which is no edit
            if (isLocked(open.value) || text === files.value[open.value]) return
            files.value = { ...files.value, [open.value]: text }
        },
    })

    function load(newFiles: Project, path = MAIN_FILE) {
        files.value = newFiles
        open.value = path
    }

    /** What is wrong with a path for a new file, or for the file that has the path `from`. */
    function checkPath(path: string, from?: string): string | null {
        if (path === from) return null
        // On Windows and macOS, where StackBlitz projects go, two such files are the same one
        const isSame = (other: string) => other.toLowerCase() === path.toLowerCase()
        if (Object.keys(allFiles.value).some((other) => other !== from && isSame(other))) {
            return 'A file with this name exists already.'
        }
        if (!isFilePath(path)) {
            return 'Use letters, numbers and hyphens, one folder at most, and end with .vue, .ts, .js or .css.'
        }
        const isFull = !from && Object.keys(files.value).length >= MAX_FILES
        return isFull ? `A project has at most ${MAX_FILES} files.` : null
    }

    function create(path: string) {
        const text = path.endsWith('.vue') ? NEW_COMPONENT : ''
        load({ ...files.value, [path]: text }, path)
    }

    /** The app and the locked files have to stay where they are. */
    const isFixed = (path: string) => path === MAIN_FILE || isLocked(path)

    function rename(from: string, to: string) {
        const entries = Object.entries(files.value)
        load(
            Object.fromEntries(entries.map(([path, text]) => [path === from ? to : path, text])),
            to,
        )
    }

    /** Returns a function that brings the file back. */
    function remove(path: string) {
        const { [path]: text, ...others } = files.value
        load(others)
        return () => {
            if (!checkPath(path)) load({ ...files.value, [path]: text }, path)
        }
    }

    return {
        files,
        allFiles,
        open,
        source,
        load,
        isLocked,
        isFixed,
        checkPath,
        create,
        rename,
        remove,
    }
}

export type LiveProject = ReturnType<typeof useProject>
