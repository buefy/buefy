import { shallowRef } from 'vue'

/*
 * Follows the operating system. Every other theme is the value of `data-theme`.
 */
export const SYSTEM = 'system'

/*
 * The choice that every switch on the page shows, because they all control the
 * same `<html>` element. It outlives them, for when storage is off or blocked.
 *
 * Never set it while rendering: a server shares this module between requests.
 */
export const currentTheme = shallowRef<string>()

/*
 * Bulma follows `prefers-color-scheme` when `data-theme` is missing.
 */
export function applyTheme(theme: string) {
    if (theme === SYSTEM) {
        document.documentElement.removeAttribute('data-theme')
    } else {
        document.documentElement.setAttribute('data-theme', theme)
    }
}

/*
 * Reads what is stored: `null` if nothing is, `undefined` if storage is off or blocked.
 */
export function readTheme(storageKey: string): string | null | undefined {
    if (!storageKey) return undefined
    try {
        return window.localStorage.getItem(storageKey)
    } catch {
        return undefined
    }
}

export function storeTheme(storageKey: string, theme: string) {
    if (!storageKey) return
    try {
        if (theme === SYSTEM) {
            window.localStorage.removeItem(storageKey)
        } else {
            window.localStorage.setItem(storageKey, theme)
        }
    } catch {
        // Storage is blocked or full: the choice lasts until the page is reloaded
    }
}
