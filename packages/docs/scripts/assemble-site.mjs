// Puts the whole site together in one folder for Netlify:
//
//   /            docs of the latest release
//   /v3.3/ ...   docs of the newest patch of every minor, frozen when it was released
//   /next/       docs of `main`, built just before this script runs
//   /versions.json, /_redirects, /_headers
//
// Nothing here is listed by hand. The releases come from the repository's tags, and the docs
// of each from the files that the release workflow attached to its GitHub release
// (see archive-docs.mjs). A release without those files is skipped.
//
// usage: node scripts/assemble-site.mjs <build of main for /next/> <out dir>
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const [nextDir, outDir] = process.argv.slice(2).map((dir) => path.resolve(dir))
const REPO = process.env.DOCS_REPO ?? 'https://github.com/buefy/buefy.git'
/** `{version}` and `{file}` are filled in. A `file://` address reads a local folder. */
const ARCHIVE_URL =
    process.env.DOCS_ARCHIVE_URL ??
    'https://github.com/buefy/buefy/releases/download/v{version}/{file}'
const DIST_TAGS_URL =
    process.env.DOCS_DIST_TAGS_URL ?? 'https://registry.npmjs.org/-/package/buefy/dist-tags'
/** Docs older than this were never packed. */
const FIRST_MINOR = [3, 1]
const EXTERNAL = [{ label: '0.9 for Vue 2', url: 'https://v2.buefy.org' }]

async function download(version, file) {
    const url = ARCHIVE_URL.replace('{version}', version).replace('{file}', file)
    if (url.startsWith('file://')) {
        const local = new URL(url).pathname
        return fs.existsSync(local) ? fs.readFileSync(local) : null
    }
    const response = await fetch(url)
    if (response.status === 404) return null
    if (!response.ok) throw new Error(`${url} answered ${response.status}`)
    return Buffer.from(await response.arrayBuffer())
}

function unpack(archive, dir) {
    fs.mkdirSync(dir, { recursive: true })
    execFileSync('tar', ['-xzf', '-', '-C', dir], { input: archive })
    const info = JSON.parse(fs.readFileSync(path.join(dir, 'docs-version.json'), 'utf8'))
    fs.rmSync(path.join(dir, 'docs-version.json'))
    return info
}

/** Full releases by minor, newest first: `[['3.3', ['3.3.3', '3.3.2', ...]], ...]`. */
function releasesByMinor() {
    const tags = execFileSync('git', ['ls-remote', '--tags', '--refs', REPO], { encoding: 'utf8' })
    const minors = new Map()
    for (const [, major, minor, patch] of tags.matchAll(/refs\/tags\/v(\d+)\.(\d+)\.(\d+)\n/g)) {
        const numbers = [+major, +minor, +patch]
        if (numbers[0] < FIRST_MINOR[0]) continue
        if (numbers[0] === FIRST_MINOR[0] && numbers[1] < FIRST_MINOR[1]) continue
        const id = `${major}.${minor}`
        minors.set(id, [...(minors.get(id) ?? []), numbers])
    }
    const newestFirst = (a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2]
    return [...minors]
        .map(([id, releases]) => [id, releases.sort(newestFirst)])
        .sort(([, a], [, b]) => newestFirst(a[0], b[0]))
        .map(([id, releases]) => [id, releases.map((numbers) => numbers.join('.'))])
}

async function distTags() {
    try {
        const response = await fetch(DIST_TAGS_URL)
        return response.ok ? await response.json() : {}
    } catch {
        // The menu only loses its "stable" label
        return {}
    }
}

fs.rmSync(outDir, { recursive: true, force: true })
fs.mkdirSync(outDir, { recursive: true })

const versions = []
let latest
for (const [minor, releases] of releasesByMinor()) {
    for (const version of releases) {
        const archive = await download(version, `docs-v${minor}.tar.gz`)
        if (!archive) continue
        if (!latest) {
            // The first one found is the latest release, and also lives at the root
            const root = await download(version, 'docs-root.tar.gz')
            if (!root) continue
            unpack(root, outDir)
            latest = minor
        }
        const info = unpack(archive, path.join(outDir, `v${minor}`))
        // Search engines get the pages at the root only
        fs.rmSync(path.join(outDir, `v${minor}`, 'sitemap.xml'), { force: true })
        versions.push({
            id: minor,
            version: info.version,
            path: minor === latest ? '/' : `/v${minor}/`,
            tags: [],
            pages: info.pages,
            hasPageFiles: info.hasPageFiles,
        })
        break
    }
}
// Fails the deploy, so that Netlify keeps serving the previous one
if (!latest) throw new Error('Found no packed docs of any release')

fs.cpSync(nextDir, path.join(outDir, 'next'), { recursive: true })
fs.rmSync(path.join(outDir, 'next', 'sitemap.xml'), { force: true })
const routes = JSON.parse(fs.readFileSync(new URL('../src/data/routes.json', import.meta.url)))
const { version: nextVersion } = JSON.parse(
    fs.readFileSync(new URL('../../../package.json', import.meta.url)),
)

for (const [tag, version] of Object.entries(await distTags())) {
    versions.find((entry) => entry.version === version)?.tags.push(tag)
}
const folders = [
    { folder: 'next', hasPageFiles: true },
    ...versions.map(({ id, hasPageFiles }) => ({ folder: `v${id}`, hasPageFiles })),
]
const manifest = {
    latest,
    versions: [
        {
            id: 'next',
            version: nextVersion,
            path: '/next/',
            tags: [],
            pages: Object.entries(routes)
                .filter(([key]) => key !== 'notfound')
                .map(([, route]) => route.path),
        },
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        ...versions.map(({ hasPageFiles, ...entry }) => entry),
    ],
    external: EXTERNAL,
}
fs.writeFileSync(path.join(outDir, 'versions.json'), JSON.stringify(manifest))

// Docs with an HTML file per page answer 404 with their own "not found" page. Older ones
// have a single page that routes in the browser. Neither rule replaces a file that exists.
const redirects = folders.map(({ folder, hasPageFiles }) =>
    hasPageFiles
        ? `/${folder}/*  /${folder}/404.html  404`
        : `/${folder}/*  /${folder}/index.html  200`,
)
fs.appendFileSync(path.join(outDir, '_redirects'), `${redirects.join('\n')}\n`)
// The root is what search engines should list. Everything else repeats it or is unreleased.
const headers = folders.map(({ folder }) => `/${folder}/*\n  X-Robots-Tag: noindex`)
fs.appendFileSync(path.join(outDir, '_headers'), `${headers.join('\n')}\n`)

console.log(
    `Assembled ${outDir}: latest ${latest}, versions ${manifest.versions.map(({ id }) => id).join(', ')}`,
)
