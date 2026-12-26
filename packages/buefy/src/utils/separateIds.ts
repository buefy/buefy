import type { App } from 'vue'

// On the document, not in this module: each component's UMD bundle includes its own copy of this
// module, and what they open must still get different ids.
const COUNTER_KEY = Symbol.for('buefy.openedApps')

function countOpenedApp(): number {
    const holder = document as Document & { [COUNTER_KEY]?: number }
    return (holder[COUNTER_KEY] = (holder[COUNTER_KEY] ?? 0) + 1)
}

/**
 * Keeps the ids that `useId()` of Vue 3.5 makes in an app that is opened from code, such as a
 * modal, different from those on the page. Vue counts them for each app (#4729).
 *
 * @remarks
 * Call it after the app got the config of another one, and before it is mounted. Only
 * `idPrefix` is different then. Everything else is still read from and written to the shared
 * config. Older versions of Vue don't read `idPrefix`. Does nothing on a server, where nothing can
 * be opened.
 */
export function separateIds({ _context: context }: App) {
    if (typeof document === 'undefined') return
    const config = context.config as App['config'] & { idPrefix?: string }
    // `v` is Vue's default. Vue adds only digits and dashes to it, so an `o` can't be on the page.
    const idPrefix = `${config.idPrefix || 'v'}-o${countOpenedApp()}`
    context.config = new Proxy(config, {
        get: (target, key) => (key === 'idPrefix' ? idPrefix : Reflect.get(target, key)),
    })
}
