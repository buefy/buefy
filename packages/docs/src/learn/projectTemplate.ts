import { INSTALLED_BUEFY } from './docs'
import indexHtml from './project/index.html?raw'
import mainTs from './project/main.ts?raw'
import packageJson from './project/package.json?raw'
import viteConfig from './project/vite.config.ts?raw'
import { shownPath } from './project'
import type { Project } from './project'

/**
 * The files around the reader's code that the explorer shows. Nobody can change them, and the
 * preview does what `main.ts` says without running it. See `shownPath()` for the paths.
 */
export const TEMPLATE_FILES: Project = {
    'main.ts': mainTs,
    '/package.json': packageJson.replace(/("buefy": )"[^"]*"/, `$1"${INSTALLED_BUEFY}"`),
}

/** All files of a project that runs outside of these docs. */
export const completeProject = (files: Project): Record<string, string> =>
    Object.fromEntries(
        Object.entries({
            ...files,
            ...TEMPLATE_FILES,
            '/index.html': indexHtml,
            '/vite.config.ts': viteConfig,
        }).map(([path, text]) => [shownPath(path), text]),
    )
