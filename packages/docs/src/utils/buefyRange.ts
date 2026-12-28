/** What npm knows about Buefy, or `null` when npm could not be asked. */
export interface Published {
    versions: string[]
    distTags: Record<string, string>
}

/** Negative when `a` is the older version. A prerelease is older than its release. */
export function compareVersions(a: string, b: string): number {
    const parse = (version: string) => {
        const [core, ...pre] = version.split('-')
        return { core: core.split('.').map(Number), pre: pre.join('-') }
    }
    const [x, y] = [parse(a), parse(b)]
    for (let i = 0; i < 3; i++) {
        if (x.core[i] !== y.core[i]) return x.core[i] - y.core[i]
    }
    if (!x.pre || !y.pre) return x.pre ? -1 : y.pre ? 1 : 0
    return x.pre.localeCompare(y.pre, 'en', { numeric: true })
}

/**
 * The Buefy that the StackBlitz examples of these docs install.
 *
 * Docs of 3.3.3 ask for `~3.3.3`, so an example keeps running against the minor it was
 * written for, even while the release is still on its way to npm. Docs of a prerelease ask
 * for exactly it. `main` can be ahead of npm: then nothing has all it describes, and the
 * examples get the newest of `latest` and `rc` rather than a version that doesn't install.
 */
export function chooseRange(version: string, published: Published | null): string {
    if (!version.includes('-')) return `~${version}`
    if (!published || published.versions.includes(version)) return version
    const candidates = [published.distTags.latest, published.distTags.rc].filter(Boolean)
    return candidates.sort(compareVersions).pop() ?? 'latest'
}

/** Asks npm, and gives up after a few seconds rather than hold the build. */
export async function fetchPublished(): Promise<Published | null> {
    try {
        const response = await fetch('https://registry.npmjs.org/buefy', {
            headers: { accept: 'application/vnd.npm.install-v1+json' },
            signal: AbortSignal.timeout(10_000),
        })
        if (!response.ok) return null
        const data = await response.json()
        return { versions: Object.keys(data.versions), distTags: data['dist-tags'] }
    } catch {
        return null
    }
}
