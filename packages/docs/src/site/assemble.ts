// The decisions behind the site that `scripts/assemble-site.mjs` puts together. Everything
// that touches the network or the disk is passed in, so that the tests can fake it.

import { RUNTIME_FOLDER } from '../learn/runtimeFiles.ts'

/** What `scripts/archive-docs.mjs` writes into each archive as `docs-version.json`. */
export interface ArchiveInfo {
    version: string
    pages: string[]
    /** `false` for docs that have one HTML file and route in the browser. */
    hasPageFiles: boolean
    /** Pages that were renamed, as `[from, to]`. Archives from before 3.4 have none. */
    redirects?: [from: string, to: string][]
}

/** One line of `/versions.json`. Docs frozen long ago read it, so only ever add fields. */
export interface SiteVersion {
    id: string
    version: string
    path: string
    tags: string[]
    pages: string[]
}

export interface SiteManifest {
    /** `id` of the newest release. */
    latest: string
    /** `id` of the docs at `/`: the stable release. */
    root: string
    versions: SiteVersion[]
    external: { label: string; url: string }[]
}

export interface PackedVersion extends ArchiveInfo {
    /** The minor, such as `3.3`. */
    id: string
}

export interface ArchiveSource {
    /** Names of all tags of the repository, such as `v3.3.3`. */
    listTags(): Promise<string[]>
    /** Whether the release has this file attached. */
    has(version: string, file: string): Promise<boolean>
    /** Unpacks the file of the release into `folder` of the site, `''` being the root. */
    unpack(version: string, file: string, folder: string): Promise<ArchiveInfo>
    log(message: string): void
}

export const ROOT_FILE = 'docs-root.tar.gz'
export const minorFile = (minor: string) => `docs-v${minor}.tar.gz`
/** npm tags worth a label in the menu. */
const LABELS = ['latest', 'stable']

/**
 * Full releases from `first` on, grouped by minor, newest first:
 * `[['3.10', ['3.10.1', '3.10.0']], ['3.9', ['3.9.0']]]`. Prereleases have no docs.
 */
export function releasesByMinor(tags: string[], first: [number, number]): [string, string[]][] {
    const minors = new Map<string, number[][]>()
    for (const tag of tags) {
        const match = /^v(\d+)\.(\d+)\.(\d+)$/.exec(tag)
        if (!match) continue
        const numbers = match.slice(1).map(Number)
        if (numbers[0] < first[0] || (numbers[0] === first[0] && numbers[1] < first[1])) continue
        const id = `${numbers[0]}.${numbers[1]}`
        minors.set(id, [...(minors.get(id) ?? []), numbers])
    }
    const newestFirst = (a: number[], b: number[]) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2]
    return [...minors.values()]
        .map((releases) => releases.sort(newestFirst))
        .sort((a, b) => newestFirst(a[0], b[0]))
        .map((releases) => [
            `${releases[0][0]}.${releases[0][1]}`,
            releases.map((numbers) => numbers.join('.')),
        ])
}

const minorOf = (version: string) => version.split('.').slice(0, 2).join('.')

/**
 * Unpacks the docs of the newest packed release of every minor, and those of the minor that
 * is `stable` at the root too. Throws, which fails the deploy and keeps the previous one
 * online, rather than put the wrong release at the root.
 */
export async function collectVersions(
    source: ArchiveSource,
    first: [number, number],
    stable: string,
): Promise<PackedVersion[]> {
    const versions: PackedVersion[] = []
    const root = minorOf(stable)
    for (const [minor, releases] of releasesByMinor(await source.listTags(), first)) {
        for (const version of releases) {
            const [hasMinor, hasRoot] = await Promise.all([
                source.has(version, minorFile(minor)),
                source.has(version, ROOT_FILE),
            ])
            // A release gets both files or none. One alone means that they are being
            // uploaded right now, or that the upload broke off.
            if (hasMinor !== hasRoot) {
                throw new Error(
                    `Release ${version} has ${hasMinor ? minorFile(minor) : ROOT_FILE} but not ` +
                        `${hasMinor ? ROOT_FILE : minorFile(minor)}. Its docs are being uploaded, ` +
                        'or the upload failed: run "Pack the docs of a release" for it again.',
                )
            }
            if (!hasMinor) {
                source.log(`Skipped ${version}: the release has no packed docs`)
                continue
            }
            const files = [[minorFile(minor), `v${minor}`]]
            if (minor === root) files.push([ROOT_FILE, ''])
            let info: ArchiveInfo | undefined
            for (const [file, folder] of files) {
                info = await source.unpack(version, file, folder)
                if (info.version !== version) {
                    throw new Error(
                        `${file} of release ${version} holds the docs of ${info.version}`,
                    )
                }
            }
            versions.push({ ...info!, id: minor })
            break
        }
    }
    if (!versions.some(({ id }) => id === root)) {
        throw new Error(`Found no packed docs of ${root}, which npm calls stable`)
    }
    // Docs from before 3.3 are a single page that routes in the browser. In a folder a rule
    // sends every address to it, but at the root that rule would also catch /api and /next/.
    if (!versions.find(({ id }) => id === root)!.hasPageFiles) {
        throw new Error(`The docs of ${root} can't be at the root: they lack a file per page`)
    }
    return versions
}

/**
 * `next` is the build of `main`. A label goes to the minor that the npm tag points into,
 * whichever patch of it is packed, and `latest` only to the newest minor.
 */
export function buildManifest(
    packed: PackedVersion[],
    next: { version: string; pages: string[] },
    distTags: Record<string, string> & { stable: string },
    external: SiteManifest['external'],
): SiteManifest {
    const latest = packed[0].id
    const root = minorOf(distTags.stable)
    const tagsOf = (id: string) =>
        LABELS.filter(
            (tag) =>
                typeof distTags[tag] === 'string' &&
                // a prerelease is not the release of its minor
                !distTags[tag].includes('-') &&
                minorOf(distTags[tag]) === id &&
                (tag !== 'latest' || id === latest),
        )
    return {
        latest,
        root,
        versions: [
            { id: 'next', version: next.version, path: '/next/', tags: [], pages: next.pages },
            ...packed.map(({ id, version, pages }) => ({
                id,
                version,
                path: id === root ? '/' : `/v${id}/`,
                tags: tagsOf(id),
                pages,
            })),
        ],
        external,
    }
}

/** The `[[redirects]]` of a netlify.toml that move a renamed page for good. */
export function parsePageRedirects(toml: string): [from: string, to: string][] {
    const redirects: [string, string][] = []
    for (const block of toml.split(/^\[\[?[\w.]+\]\]?[ \t]*$/m).slice(1)) {
        const value = (key: string) =>
            new RegExp(`^\\s*${key}\\s*=\\s*"?([^"\\n]*?)"?\\s*$`, 'm').exec(block)?.[1]
        const [from, to] = [value('from'), value('to')]
        if (value('status') !== '301' || !from?.startsWith('/') || !to?.startsWith('/')) continue
        if (from.includes('*') || from.startsWith('/api/')) continue
        redirects.push([from, to])
    }
    return redirects
}

export interface SiteFolder {
    /** `next` or `v3.3`. */
    folder: string
    hasPageFiles: boolean
    redirects: [from: string, to: string][]
}

/**
 * Lines for `_redirects`. Netlify takes the first rule that matches and never replaces a
 * file that exists, so the renamed pages of a folder come before its catch-all.
 */
export function redirectRules(folders: SiteFolder[]): string[] {
    return folders.flatMap(({ folder, hasPageFiles, redirects }) => [
        ...redirects.map(([from, to]) => `/${folder}${from}  /${folder}${to}  301`),
        // Docs with an HTML file per page answer with their own "not found" page. Older
        // ones have a single page that routes in the browser.
        hasPageFiles
            ? `/${folder}/*  /${folder}/404.html  404`
            : `/${folder}/*  /${folder}/index.html  200`,
    ])
}

/** Where the site build puts `learnLink.js`. */
export const LEARN_LINK_PATH = '/js/learn-link.js'

/**
 * The folder with the Learn that a root from before Learn leads to: the newest release that has
 * it, so that the lessons match what `npm install buefy` gives. `learn` is its address in the docs.
 */
export function learnFolder(packed: PackedVersion[], learn: string): string {
    const release = packed.find(({ pages }) => pages.includes(learn))
    return release ? `v${release.id}` : 'next'
}

/**
 * Lines for `_redirects`, for a root that is older than Learn. Not permanent, because the folder
 * changes with each minor and the root gets its own Learn later.
 */
export const learnRedirects = (learn: string, folder: string) => [
    `${learn}  /${folder}${learn}  302`,
    `${learn}/*  /${folder}${learn}/:splat  302`,
]

/** Loads the script that adds Learn to the menu of such a page. */
export function addLearnLink(html: string, learn: string, folder: string): string {
    // `defer`, because the script needs the body
    const script = `<script defer src="${LEARN_LINK_PATH}" data-learn="/${folder}${learn}"></script>`
    return html.replace('</head>', `${script}</head>`)
}

/**
 * Lines for `_headers`. Search engines list the root, which the folders repeat. The preview of
 * the Playground may load its files from the folder; `netlify.toml` says why.
 */
export function headerRules(folders: SiteFolder[]): string[] {
    return folders.flatMap(({ folder }) => [
        `/${folder}/*`,
        '  X-Robots-Tag: noindex',
        `/${folder}/${RUNTIME_FOLDER}/*`,
        '  Access-Control-Allow-Origin: *',
    ])
}
