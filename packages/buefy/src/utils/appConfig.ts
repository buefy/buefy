import { getCurrentInstance, warn } from 'vue'
import type { App, ComponentPublicInstance } from 'vue'

import config, { setOptions } from './config'
import type { BuefyConfig, BuefyConfigOptions } from './config'
import type { CssAdapter } from './cssAdapter'
import { merge } from './helpers'
import { enableIconDrawing } from './iconDrawing'
import { isSSR } from './ssr'

/** An app, or the `appContext` of a component, which has the same `config`. */
type AppLike = Pick<App, 'config'>

/** One call of `ConfigProgrammatic.setOptions()`, for the apps that were installed before it. */
interface SharedChange {
    /**
     * A function, so that reading options doesn't need `merge()`. The bundles of single components
     * only read, and would all get bigger.
     */
    apply?: (config: BuefyConfig) => BuefyConfig
    next?: SharedChange
}

interface AppState {
    /**
     * What this belongs to, because an app can copy the properties of another one. One of the two is
     * enough: an opened modal shares the properties of the page, but can have its own `config`, and
     * an app can replace its properties by a copy.
     */
    owner: { properties: GlobalProperties; config: App['config'] }
    config: BuefyConfig
    /** The last shared change that `config` includes. */
    seen: SharedChange
}

/**
 * Where an app keeps its options.
 *
 * @remarks
 * On `globalProperties`, so that they are freed with the app, which matters on a server. The app of
 * an opened modal or toast has the same `globalProperties` (`copyAppContext()`). Each copy of the
 * library has its own symbol, because each has its own shared options too.
 */
const stateKey = Symbol('Buefy options')

type GlobalProperties = { [stateKey]?: AppState }

/**
 * The options that every new app starts with: the defaults, and what
 * `ConfigProgrammatic.setOptions()` changed. `undefined` means the same as `config`: until the
 * first app is installed, and always on a server.
 */
let shared: BuefyConfig | undefined

/**
 * The end of a list that only points forward. Apps catch up when they read their options, so
 * nothing has to know all apps, and changes that every app has seen are freed. An app that is
 * installed but never reads its options keeps the later changes in memory until it is freed itself.
 */
let lastChange: SharedChange = {}

const optionsOf = (state: AppState): BuefyConfig => {
    while (state.seen.next) {
        state.seen = state.seen.next
        state.config = state.seen.apply!(state.config)
    }
    return state.config
}

/**
 * The options of an app, for code that runs later than the default values of props: pass
 * `this.$.appContext` in a component, or the app that opens a programmatic component.
 *
 * @remarks
 * Read them when you need them, because `setOptions()` replaces the object.
 *
 * Without an app, or if Buefy isn't installed on it, these are the options of all apps merged, so
 * that `new ToastProgrammatic().open()` knows the options of the page. For the only app, both are
 * the same object. On a server, they are only the shared options: the merged ones could have data
 * of another visitor (#4521).
 */
export const getConfig = (app: AppLike | null | undefined): BuefyConfig => {
    // `names.map(resolveAlias)` passes a number
    const state = (app?.config?.globalProperties as GlobalProperties | undefined)?.[stateKey]
    return state ? optionsOf(state) : config
}

/**
 * The options for the default value of a prop.
 *
 * @remarks
 * Only for a `default` that Vue calls to get the value, because only then is there a current
 * component. Vue uses the `default` of a `type: Function` prop as the value itself and calls it at
 * any time: use {@link withConfig} there.
 */
export const currentConfig = () => getConfig(getCurrentInstance()?.appContext)

/**
 * Makes the `default` of a `type: Function` prop, which gets the options as its first argument.
 *
 * @remarks
 * It finds the app through `this`, so call such a prop as a method: `this.dateFormatter(date, this)`.
 * An app can also call it without a component, and then gets what {@link getConfig} returns without
 * an app. Don't use a factory with `type: [Function]` instead: apps that only replace `default` in
 * the props of a component would then break. Call it outside of `defineComponent()`, where
 * TypeScript would lose the types of the other props.
 */
export const withConfig = <Args extends unknown[], Result>(
    run: (config: BuefyConfig, ...args: Args) => Result,
): ((...args: Args) => Result) =>
    function (this: ComponentPublicInstance | undefined, ...args: Args) {
        return run(getConfig(this?.$?.appContext), ...args)
    }

/**
 * Makes one list of the `cssAdapter` option, and says so if something in it isn't from
 * `defineCssAdapter()`, as it would do nothing.
 *
 * @remarks
 * It is here and not where the option is used, so that it runs once and not for each element, and
 * an app without options doesn't load it.
 */
const readOptions = (options: BuefyConfigOptions): BuefyConfigOptions => {
    if (!options.cssAdapter) return options
    // a list may have empty places, as `[isDark && darkAdapter, adapter]` has
    const all: unknown[] = [options.cssAdapter].flat(Infinity).filter(Boolean)
    const cssAdapter = all.filter(
        (adapter): adapter is CssAdapter =>
            typeof adapter === 'function' && 'isCssAdapter' in adapter,
    )
    // Vue only prints this in development
    if (cssAdapter.length < all.length) warn('`cssAdapter` needs `defineCssAdapter()`.')
    return { ...options, cssAdapter }
}

/**
 * Changes the options of one app: `app.use(Buefy, options)`, `app.use(BuefyOptions, options)`,
 * `$buefy.config` and `useConfigComponent()`.
 *
 * @remarks
 * In a browser, also merges them into `config`, for code without an app. See {@link getConfig}.
 */
export const setAppOptions = (app: AppLike, given: BuefyConfigOptions) => {
    enableIconDrawing()
    const options = readOptions(given)
    const properties = app.config.globalProperties as GlobalProperties
    const own = properties[stateKey]
    const isOwn = own?.owner.properties === properties || own?.owner.config === app.config
    const state = isOwn ? own : undefined
    const before = state ? optionsOf(state) : (shared ?? config)
    const after = merge<BuefyConfig>(before, options, true)
    if (!isSSR) {
        shared ??= config
        // the same object for the only app, so that nothing can differ there
        setOptions(before === config ? after : merge<BuefyConfig>(config, options, true))
    }
    if (state) {
        // not a new state, because another app can have a copy of these `globalProperties`
        state.config = after
        if (state.owner.config === app.config) state.owner.properties = properties
    } else {
        properties[stateKey] = {
            owner: { properties, config: app.config },
            config: after,
            seen: lastChange,
        }
    }
}

/** Changes the options of every app, now and later: `ConfigProgrammatic.setOptions()`. */
export const setSharedOptions = (given: BuefyConfigOptions) => {
    enableIconDrawing()
    const options = readOptions(given)
    const before = config
    const after = merge<BuefyConfig>(before, options, true)
    if (shared) shared = merge<BuefyConfig>(shared, options, true)
    // a copy, because apps read it later
    const copy = { ...options }
    lastChange = lastChange.next = {
        apply: (own) => (own === before ? after : merge<BuefyConfig>(own, copy, true)),
    }
    setOptions(after)
}
