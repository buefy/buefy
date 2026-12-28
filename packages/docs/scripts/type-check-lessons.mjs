/**
 * Checks the types in the solutions of the lessons.
 *
 * A `solution/` has only the files that differ from the start of its lesson, so its imports go
 * to files that aren't there. This puts both together, as the editor of the lesson does, and runs
 * vue-tsc on that. The rest of `npm run type-check` leaves the solutions out.
 */
import { spawnSync } from 'node:child_process'
import { cpSync, globSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const docs = fileURLToPath(new URL('..', import.meta.url))
// In the docs and not in the folder for temporary files, so that the packages are found
const folder = mkdtempSync(join(docs, '.lessons-'))

try {
    for (const solution of globSync('src/pages/learn/lessons/*/*/solution', { cwd: docs })) {
        const lesson = dirname(solution)
        const target = join(folder, basename(dirname(lesson)), basename(lesson))
        cpSync(join(docs, lesson), target, {
            recursive: true,
            filter: (file) => !['solution', 'Text.vue'].includes(basename(file)),
        })
        cpSync(join(docs, solution), target, { recursive: true })
    }
    // The paths in the main one are relative to it, so they stay as they are
    const config = { extends: '../tsconfig.types.json', include: ['**/*'], exclude: [] }
    writeFileSync(join(folder, 'tsconfig.json'), JSON.stringify(config))

    const { status } = spawnSync('vue-tsc', ['--noEmit', '-p', folder], {
        cwd: docs,
        stdio: 'inherit',
        // For Windows, where the command is a script
        shell: process.platform === 'win32',
    })
    process.exitCode = status ?? 1
} finally {
    rmSync(folder, { recursive: true, force: true })
}
