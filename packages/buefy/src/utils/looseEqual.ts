/*
 * Compares two values by content, like `v-model` of Vue does for a checkbox. Vue doesn't
 * export its own function.
 *
 * @internal
 */
export function looseEqual(a: unknown, b: unknown): boolean {
    if (a === b) return true
    if (a instanceof Date || b instanceof Date) {
        return a instanceof Date && b instanceof Date && a.getTime() === b.getTime()
    }
    if (Array.isArray(a) || Array.isArray(b)) {
        return (
            Array.isArray(a) &&
            Array.isArray(b) &&
            a.length === b.length &&
            a.every((item, i) => looseEqual(item, b[i]))
        )
    }
    if (isObject(a) || isObject(b)) {
        if (!isObject(a) || !isObject(b)) return false
        const keys = Object.keys(a)
        return (
            keys.length === Object.keys(b).length &&
            keys.every((key) => key in b && looseEqual(a[key], b[key]))
        )
    }
    return String(a) === String(b)
}

function isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null
}
