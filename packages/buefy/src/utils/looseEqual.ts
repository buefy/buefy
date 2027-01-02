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

/**
 * Whether `v-model` checks a checkbox with this value. An array or a `Set` has the values of all
 * checked ones.
 *
 * @internal
 */
export function isChecked(value: unknown, nativeValue: unknown, trueValue: unknown = true) {
    if (Array.isArray(value)) return value.some((item) => looseEqual(item, nativeValue))
    if (value instanceof Set) return value.has(nativeValue)
    return looseEqual(value, trueValue)
}

function isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null
}
