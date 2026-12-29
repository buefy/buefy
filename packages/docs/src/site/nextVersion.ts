/**
 * The version that the docs of `main` go by in the menu. Between two releases, `main` still
 * has the number of the last one, so it is named after the minor that comes next. The menu of
 * docs frozen at 3.4 or earlier lists `main` only when its version is a prerelease.
 */
export function nextVersion(version: string): string {
    if (version.includes('-')) return version
    const [major, minor] = version.split('.').map(Number)
    return `${major}.${minor + 1}.0-dev`
}
