// localStorage throws when the browser blocks site data. The site has to keep working
// then, just without remembering anything.

export function readStorage(key: string): string | null {
    try {
        return localStorage.getItem(key)
    } catch {
        return null
    }
}

export function writeStorage(key: string, value: string): void {
    try {
        localStorage.setItem(key, value)
    } catch {
        // blocked or full: the value lasts until the page is reloaded
    }
}

export function removeStorage(key: string): void {
    try {
        localStorage.removeItem(key)
    } catch {
        // blocked: nothing was stored
    }
}
