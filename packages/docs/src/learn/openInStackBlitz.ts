import type { Project } from './project'
import { completeProject } from './projectTemplate'

const load = () => import('@stackblitz/sdk')
let sdk: Awaited<ReturnType<typeof load>>['default'] | undefined

/**
 * Loads the SDK. For the moment before the click, because browsers block a new tab that opens too
 * long after it.
 */
export async function prepareStackBlitz(): Promise<void> {
    sdk ??= (await load().catch(() => undefined))?.default
}

/**
 * Sends the files to StackBlitz, in a new tab. Only a click of the reader may call this.
 *
 * @returns `false` when the SDK can't load, for example without a connection.
 */
export async function openInStackBlitz(files: Project, title: string): Promise<boolean> {
    // No `await` when it is there, so that the tab opens within the click
    if (!sdk) await prepareStackBlitz()
    sdk?.openProject(
        { title, description: 'From buefy.org', template: 'node', files: completeProject(files) },
        { openFile: 'src/App.vue', newWindow: true },
    )
    return !!sdk
}
