import { getCurrentInstance } from 'vue'
import type { App } from 'vue'

import config, { setOptions } from './config'
import type { BuefyConfig, BuefyConfigOptions } from './config'
import { merge } from './helpers'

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
 * `ConfigProgrammatic.setOptions()` changed. `undefined` means the same as `config`, until the
 * first app is installed.
 */
let shared: BuefyConfig | undefined

/**
 * The end of a list that only points forward. Apps catch up when they read their options, so
 * nothing has to know all apps, and changes that every app has seen are freed.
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
 * Read them when you need them, because `setOptions()` replaces the object. Without an app, or if
 * Buefy isn't installed on it, these are the options of all apps merged, which is what every app
 * had before 3.6. As long as there is one app, both are the same object.
 */
export const getConfig = (app: AppLike | null | undefined): BuefyConfig => {
    const state = (app?.config.globalProperties as GlobalProperties | undefined)?.[stateKey]
    return state ? optionsOf(state) : config
}

/**
 * The app of the component whose props Vue is resolving.
 *
 * @remarks
 * Only for the `default` function of a prop. Vue uses the default of a `type: Function` prop as the
 * value and calls it at any time, when there is no current component. Declare `type: [Function]`
 * there: then Vue calls `default` first, and it can return a function that remembers the app.
 */
export const currentApp = (): AppLike | undefined => getCurrentInstance()?.appContext

/** The options for the default value of a prop. The limits of {@link currentApp} apply. */
export const currentConfig = () => getConfig(currentApp())

/**
 * Changes the options of one app: `app.use(Buefy, options)`, `$buefy.config` and
 * `useConfigComponent()`.
 *
 * @remarks
 * Also merges them into `config`, for the code that doesn't look for its app yet (#4521).
 */
export const setAppOptions = (app: AppLike, options: BuefyConfigOptions) => {
    const properties = app.config.globalProperties as GlobalProperties
    shared ??= config
    const before = properties[stateKey] ? getConfig(app) : shared
    const after = merge<BuefyConfig>(config, options, true)
    properties[stateKey] = {
        // the same object for the only app, so that nothing can differ there
        config: before === config ? after : merge<BuefyConfig>(before, options, true),
        seen: lastChange,
    }
    setOptions(after)
}

/** Changes the options of every app, now and later: `ConfigProgrammatic.setOptions()`. */
export const setSharedOptions = (options: BuefyConfigOptions) => {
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
