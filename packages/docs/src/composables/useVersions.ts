import { computed, ref } from 'vue'
import buefyPackage from '../../../../package.json'

/** One line of the version menu, as listed in `/versions.json`. */
export interface DocsVersion {
    /** A minor such as `3.3`, or `next` for the docs of `main`. */
    id: string
    /** The release these docs were built from, such as `3.3.3`. */
    version: string
    /** Where these docs live, with slashes on both ends. The stable release lives at `/`. */
    path: string
    /** npm tags that point at this minor, such as `latest` and `stable`. */
    tags: string[]
    /** Paths of the pages these docs have, such as `/documentation/table`. */
    pages: string[]
}

export interface VersionManifest {
    /** `id` of the newest release. */
    latest: string
    /** `id` of the stable release, which has its docs at `/`. */
    root: string
    versions: DocsVersion[]
    /** Docs that live on another site, such as Buefy for Vue 2. */
    external: { label: string; url: string }[]
}

/** Where this build is served from: `/`, `/next/` or `/v3.3/`. */
export const BASE = import.meta.env.BASE_URL
export const BUILD_VERSION: string = buefyPackage.version

// Read when the page loads and not baked into the build, so that docs frozen at an old
// release still list the versions that came out after them.
const manifest = ref<VersionManifest | null>(null)
let request: Promise<void> | undefined

/**
 * Keeps the versions that have everything the menu needs. A newer site may list things
 * that docs frozen today don't understand, and those must not break their navbar.
 */
export function readManifest(data: VersionManifest): VersionManifest | null {
    if (!Array.isArray(data?.versions)) return null
    const isText = (value: unknown) => typeof value === 'string' && value !== ''
    const versions = data.versions
        .filter(
            (version) =>
                [version?.id, version.version].every(isText) &&
                /^\/([\w.-]+\/)?$/.test(version.path) &&
                Array.isArray(version.pages),
        )
        .map((version) => ({ ...version, tags: Array.isArray(version.tags) ? version.tags : [] }))
    const external = (Array.isArray(data.external) ? data.external : []).filter(
        (link) => isText(link?.label) && /^https:\/\//.test(link.url),
    )
    return { latest: data.latest, root: data.root, versions, external }
}

function load(): Promise<void> {
    request ??= fetch('/versions.json')
        .then((response) => (response.ok ? response.json() : null))
        .then((data: VersionManifest | null) => {
            if (data) manifest.value = readManifest(data)
        })
        // A preview of a pull request has no such file. It shows its own version only.
        .catch(() => {})
    return request
}

/** The address of `path` (such as `/documentation/table`) in another version's docs. */
export function pageIn(version: DocsVersion, path: string, hash = ''): string {
    if (!version.pages.includes(path)) return version.path
    return version.path.replace(/\/$/, '') + path + hash
}

/** Whether a version is a release candidate or another prerelease. */
export const isPrerelease = (version: string) => version.includes('-')

/**
 * Keeps the menu short, however many minors there will be: the release candidate if there
 * is one, the latest and the stable release, and the version being read. The rest is one
 * click away. Between two release candidates the docs of `main` are not in the menu.
 */
export function splitVersions(
    manifest: VersionManifest | null,
    current?: DocsVersion,
): { main: DocsVersion[]; others: DocsVersion[] } {
    if (!manifest) return { main: [], others: [] }
    const versions = manifest.versions.filter(
        (version) => version.id !== 'next' || version === current || isPrerelease(version.version),
    )
    const isMain = (version: DocsVersion) =>
        version === current || ['next', manifest.latest, manifest.root].includes(version.id)
    const others = versions.filter((version) => !isMain(version))
    // one version takes no more room than the button that would hide it
    if (others.length < 2) return { main: versions, others: [] }
    return { main: versions.filter(isMain), others }
}

export function useVersions() {
    if (typeof fetch === 'function') load()

    const current = computed<DocsVersion | undefined>(() => {
        const versions = manifest.value?.versions ?? []
        const match = /^\/v(\d+\.\d+)\/$/.exec(BASE)
        if (match) return versions.find(({ id }) => id === match[1])
        return versions.find(({ path }) => path === BASE)
    })
    const stable = computed(() =>
        manifest.value?.versions.find(({ id }) => id === manifest.value?.root),
    )
    return { manifest, current, stable }
}
