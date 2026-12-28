import { MAIN_FILE, readProject } from './project'
import type { Project } from './project'
import { tabStorage } from './storage'

const KEY = 'buefy-playground'

/** The reader's own code on its way from a lesson to the Playground. */
export interface HandOver {
    files: Project
    /** The file that is open. */
    open: string
    /** Title of the lesson. */
    lesson: string
}

/**
 * Leaves the code for the Playground, which runs it at once. Code in a link has to wait, because
 * anybody can write a link, but only this site can write into its storage.
 */
export function handOver(value: HandOver): void {
    tabStorage.set(KEY, JSON.stringify(value))
}

/** Returns what {@link handOver} left, once. */
export function takeOver(): HandOver | null {
    const text = tabStorage.get(KEY)
    tabStorage.set(KEY, null)
    try {
        const { files, open, lesson } = JSON.parse(text ?? '')
        const project = readProject(files)
        if (!project || typeof lesson !== 'string') return null
        return { files: project, open: Object.hasOwn(project, open) ? open : MAIN_FILE, lesson }
    } catch {
        return null
    }
}
