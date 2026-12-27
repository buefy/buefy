// Builds the docs of the checked-out release twice, for `/` and for `/v<minor>/`, and packs
// each build into `archive/`. The release workflow attaches the two files to the GitHub
// release, and `assemble-site.mjs` puts them on the site. Needs the library built first.
// usage: node scripts/archive-docs.mjs [out dir]
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { parsePageRedirects } from '../src/site/assemble.ts'

const docs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const out = path.resolve(process.argv[2] ?? path.join(docs, 'archive'))
const { version } = JSON.parse(fs.readFileSync(path.join(docs, '../../package.json'), 'utf8'))
const minor = version.split('.').slice(0, 2).join('.')
const routes = JSON.parse(fs.readFileSync(path.join(docs, 'src/data/routes.json'), 'utf8'))
const pages = Object.entries(routes)
    .filter(([key]) => key !== 'notfound')
    .map(([, route]) => route.path)
const redirects = parsePageRedirects(fs.readFileSync(path.join(docs, 'netlify.toml'), 'utf8'))

fs.mkdirSync(out, { recursive: true })
for (const [name, base] of [
    ['root', '/'],
    [`v${minor}`, `/v${minor}/`],
]) {
    const dist = path.join(docs, `dist-${name}`)
    execFileSync('npx', ['vite', 'build', '--base', base, '--outDir', dist, '--emptyOutDir'], {
        cwd: docs,
        stdio: 'inherit',
    })
    // What the site's version menu needs to know about this build
    fs.writeFileSync(
        path.join(dist, 'docs-version.json'),
        JSON.stringify({
            version,
            pages,
            redirects,
            hasPageFiles: fs.existsSync(path.join(dist, '404.html')),
        }),
    )
    execFileSync('tar', ['-czf', path.join(out, `docs-${name}.tar.gz`), '-C', dist, '.'])
    fs.rmSync(dist, { recursive: true })
}
console.log(`Packed the docs of ${version} into ${out}`)
