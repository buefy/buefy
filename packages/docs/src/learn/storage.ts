/**
 * Access to what the browser stores, which can be blocked, full, or changed by hand. Then
 * nothing is stored, and Learn works without it.
 */
function safe(getStorage: () => Storage) {
    return {
        get(key: string): string | null {
            try {
                return getStorage().getItem(key)
            } catch {
                return null
            }
        },
        /** Returns whether it is stored now. `null` removes the key. */
        set(key: string, value: string | null): boolean {
            try {
                if (value === null) getStorage().removeItem(key)
                else getStorage().setItem(key, value)
                return true
            } catch {
                return false
            }
        },
    }
}

/** Stays in this browser. */
export const longStorage = safe(() => window.localStorage)
/** Goes away with the tab. */
export const tabStorage = safe(() => window.sessionStorage)
