import { shallowRef } from 'vue'

export type Theme = 'light' | 'dark' | 'system'

const THEMES: Theme[] = ['light', 'dark', 'system']

export function isTheme(value: unknown): value is Theme {
    return THEMES.indexOf(value as Theme) >= 0
}

/*
 * The choice that every switcher on the page shows, because they all control the
 * same `<html>` element. It outlives them, for when storage is off or blocked.
 *
 * Never set it while rendering: a server shares this module between requests.
 */
export const currentTheme = shallowRef<Theme>()

/*
 * Bulma follows `prefers-color-scheme` when `data-theme` is missing.
 */
export function applyTheme(theme: Theme) {
    if (theme === 'system') {
        document.documentElement.removeAttribute('data-theme')
    } else {
        document.documentElement.setAttribute('data-theme', theme)
    }
}

/*
 * Reads the stored choice. Returns `undefined` if storage is off or blocked, and an
 * empty object if it works but holds no valid choice.
 */
export function readTheme(storageKey: string): { stored?: Theme } | undefined {
    if (!storageKey) return undefined
    try {
        const value = window.localStorage.getItem(storageKey)
        return { stored: value === 'light' || value === 'dark' ? value : undefined }
    } catch {
        return undefined
    }
}

export function storeTheme(storageKey: string, theme: Theme) {
    if (!storageKey) return
    try {
        if (theme === 'system') {
            window.localStorage.removeItem(storageKey)
        } else {
            window.localStorage.setItem(storageKey, theme)
        }
    } catch {
        // Storage is blocked or full: the choice lasts until the page is reloaded
    }
}
