// The one build command for Netlify: `npm run build:netlify` in packages/docs.
//
// Production gets the whole site, with the docs of every release (assemble-site.mjs). A
// preview of a pull request and a branch deploy get the docs of their own branch at the
// root, as fast as before. Netlify says which it is in CONTEXT.
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const docs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const run = (cwd, script) =>
    execFileSync('npm', ['run', script], {
        cwd,
        stdio: 'inherit',
        shell: process.platform === 'win32',
    })

// the docs are built against the built library
run(path.join(docs, '../buefy'), 'build')
run(docs, process.env.CONTEXT === 'production' ? 'build:site' : 'build')
