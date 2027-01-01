// Puts the whole site together in one folder for Netlify:
//
//   /            docs of the stable release, which is what the npm tag `stable` points at
//   /v3.3/ ...   docs of the newest patch of every minor, frozen when it was released
//   /next/       docs of `main`, built just before this script runs
//   /versions.json, /_redirects, /_headers, /netlify.toml
//
// Nothing here is listed by hand. The releases come from the repository's tags, and the docs
// of each from the files that the release workflow attached to its GitHub release (see
// archive-docs.mjs). The rules are in src/site/assemble.ts, which has the tests.
//
// usage: node scripts/assemble-site.mjs <build of main for /next/> <out dir>
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import {
    addLearnLink,
    buildManifest,
    collectVersions,
    headerRules,
    LEARN_LINK_PATH,
    learnFolder,
    learnRedirects,
    parsePageRedirects,
    redirectRules,
} from '../src/site/assemble.ts'
import { nextVersion } from '../src/site/nextVersion.ts'

const docs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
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
/** Files of the build of `main` that every copy of the docs reads from the root. */
const SHARED_FILES = ['supporters.json', 'supporters.live.json']

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'))
const urlOf = (version, file) => ARCHIVE_URL.replace('{version}', version).replace('{file}', file)

/** Asks once more when the server doesn't answer in time or the connection breaks. */
async function request(url, options, timeout) {
    const once = () => fetch(url, { ...options, signal: AbortSignal.timeout(timeout) })
    return once().catch(() => once())
}

const source = {
    async listTags() {
        const tags = execFileSync('git', ['ls-remote', '--tags', '--refs', REPO], {
            encoding: 'utf8',
            timeout: 60_000,
        })
        return [...tags.matchAll(/refs\/tags\/(\S+)/g)].map(([, tag]) => tag)
    },
    async has(version, file) {
        const url = urlOf(version, file)
        if (url.startsWith('file://')) return fs.existsSync(fileURLToPath(url))
        const response = await request(url, { method: 'HEAD' }, 30_000)
        if (response.status === 404) return false
        if (!response.ok) throw new Error(`${url} answered ${response.status}`)
        return true
    },
    async unpack(version, file, folder) {
        const url = urlOf(version, file)
        let archive
        if (url.startsWith('file://')) {
            archive = fs.readFileSync(fileURLToPath(url))
        } else {
            const response = await request(url, {}, 120_000)
            if (!response.ok) throw new Error(`${url} answered ${response.status}`)
            archive = Buffer.from(await response.arrayBuffer())
        }
        const dir = path.join(outDir, folder)
        fs.mkdirSync(dir, { recursive: true })
        execFileSync('tar', ['-xzf', '-', '-C', dir], { input: archive })
        const info = readJson(path.join(dir, 'docs-version.json'))
        fs.rmSync(path.join(dir, 'docs-version.json'))
        // Search engines get the pages at the root only
        if (folder) fs.rmSync(path.join(dir, 'sitemap.xml'), { force: true })
        return info
    },
    log: (message) => console.log(message),
}

/** Needed to know which release is stable, so the build fails without it. */
async function readDistTags() {
    const response = await request(DIST_TAGS_URL, {}, 15_000)
    if (!response.ok) throw new Error(`${DIST_TAGS_URL} answered ${response.status}`)
    const tags = await response.json()
    if (!/^\d+\.\d+\.\d+$/.test(tags.stable)) throw new Error('npm has no stable release')
    return tags
}

fs.rmSync(outDir, { recursive: true, force: true })
fs.mkdirSync(outDir, { recursive: true })

// Throws when the releases are in a state it can't trust. That fails the deploy, and
// Netlify keeps serving the previous one.
const distTags = await readDistTags()
const packed = await collectVersions(source, FIRST_MINOR, distTags.stable)

fs.cpSync(nextDir, path.join(outDir, 'next'), { recursive: true })
fs.rmSync(path.join(outDir, 'next', 'sitemap.xml'), { force: true })
// The root is frozen at its release, but the supporters change. Their images stay in /next/.
for (const file of SHARED_FILES) {
    if (fs.existsSync(path.join(nextDir, file))) {
        fs.copyFileSync(path.join(nextDir, file), path.join(outDir, file))
    }
}

const routes = readJson(path.join(docs, 'src/data/routes.json'))
const next = {
    version: nextVersion(readJson(path.join(docs, '../../package.json')).version),
    pages: Object.entries(routes)
        .filter(([key]) => key !== 'notfound')
        .map(([, route]) => route.path),
}
const manifest = buildManifest(packed, next, distTags, EXTERNAL)
const root = packed.find(({ id }) => id === manifest.root)
fs.writeFileSync(path.join(outDir, 'versions.json'), JSON.stringify(manifest))

// The rules of `main` for the mock API, the headers and the renamed pages apply to the
// whole site. Netlify reads this file from the published folder, after `_redirects`.
const toml = fs.readFileSync(path.join(docs, 'netlify.toml'), 'utf8')
fs.writeFileSync(path.join(outDir, 'netlify.toml'), toml)
const renamed = parsePageRedirects(toml)
for (const [from, to] of renamed) {
    // Harmless while the root still has the old page, because a file wins over a rule
    if (!root.pages.includes(to) && !root.pages.includes(from)) {
        console.log(`${from} redirects to ${to}, which the docs of ${root.version} lack`)
    }
}
const folders = [
    { folder: 'next', hasPageFiles: true, redirects: renamed },
    ...packed.map(({ id, hasPageFiles, redirects }) => ({
        folder: `v${id}`,
        hasPageFiles,
        redirects: redirects ?? [],
    })),
]
// The docs at the root can be older than Learn. Then they link to the one of the newest release,
// until a release that has it is stable.
const learn = routes.learn.path
if (!root.pages.includes(learn)) {
    const learnIn = learnFolder(packed, learn)
    const inFolder = new RegExp(`^(${folders.map(({ folder }) => folder).join('|')})[\\\\/]`)
    for (const file of fs.readdirSync(outDir, { recursive: true })) {
        if (!file.endsWith('.html') || inFolder.test(file)) continue
        const page = path.join(outDir, file)
        fs.writeFileSync(page, addLearnLink(fs.readFileSync(page, 'utf8'), learn, learnIn))
    }
    fs.copyFileSync(path.join(docs, 'src/site/learnLink.js'), path.join(outDir, LEARN_LINK_PATH))
    fs.appendFileSync(
        path.join(outDir, '_redirects'),
        `${learnRedirects(learn, learnIn).join('\n')}\n`,
    )
    console.log(`Linked Learn in /${learnIn}/ from the docs of ${root.version}`)
}
fs.appendFileSync(path.join(outDir, '_redirects'), `${redirectRules(folders).join('\n')}\n`)
fs.appendFileSync(path.join(outDir, '_headers'), `${headerRules(folders).join('\n')}\n`)

const ids = manifest.versions.map(({ id }) => id).join(', ')
console.log(`Assembled ${outDir}: ${root.version} at the root, versions ${ids}`)
