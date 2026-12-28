import { MAIN_FILE, readProject, singleFile } from './project'
import type { Project } from './project'
import { tabStorage } from './storage'

const KEY = 'buefy-playground'

/** Code on its way from a lesson or an example to the Playground. */
export interface HandOver {
    files: Project
    /** The file that is open. */
    open: string
    /** What it is, to go after "This is", such as `your code from the lesson “Props”`. */
    from: string
}

/**
 * Leaves the code for the Playground, which runs it at once. Code in a link has to wait, because
 * anybody can write a link, but only this site can write into its storage.
 */
export function handOver(value: HandOver): void {
    tabStorage.set(KEY, JSON.stringify(value))
}

/** The same for the code of an example. */
export const handOverExample = (code: string, from: string) =>
    handOver({ files: singleFile(code), open: MAIN_FILE, from })

/** Returns what {@link handOver} left, once. */
export function takeOver(): HandOver | null {
    const text = tabStorage.get(KEY)
    tabStorage.set(KEY, null)
    try {
        const { files, open, from } = JSON.parse(text ?? '')
        const project = readProject(files)
        if (!project || typeof from !== 'string') return null
        return { files: project, open: Object.hasOwn(project, open) ? open : MAIN_FILE, from }
    } catch {
        return null
    }
}
