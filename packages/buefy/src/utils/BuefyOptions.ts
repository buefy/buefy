import type { App } from 'vue'

import { setAppOptions } from './appConfig'
import type { BuefyConfigOptions } from './config'
import { configInjectionKey, createConfigComponent } from './ConfigComponent'
import type { ConfigComponent } from './ConfigComponent'

/**
 * By the `config` and the `globalProperties` of the app, because an opened modal shares only the
 * second, and an app can replace them. Not looked up in what the app provides, because an app can
 * take that over from another one, and would then change its options.
 */
const configs = new WeakMap<object, ConfigComponent>()

/**
 * Sets the options of an app without registering any components, for apps that import only the
 * ones they need: `app.use(BuefyOptions, { defaultIconPack: 'fas' })`.
 *
 * @remarks
 * Also provides `$buefy.config` and `useConfigComponent()`. The full plugin does the same, so an
 * app with `app.use(Buefy, options)` doesn't need it. If it uses both, in any order, the options are
 * merged and the last ones win. Vue ignores a second `app.use()` of the same plugin: change the
 * options with `$buefy.config.setOptions()` then.
 */
export const BuefyOptions = {
    install(app: App, options: BuefyConfigOptions = {}) {
        setAppOptions(app, options)

        const properties = app.config.globalProperties
        let config = configs.get(app.config) ?? configs.get(properties)
        if (!config) {
            config = createConfigComponent(app)
            configs.set(app.config, config).set(properties, config)
        }
        // only once, because Vue warns if an app provides something twice
        const provides = app._context.provides as Record<symbol, unknown>
        if (provides[configInjectionKey as symbol] !== config) {
            app.provide(configInjectionKey, config)
        }
        // a plugin of a single component may have made it already
        properties.$buefy ??= {} as typeof properties.$buefy
        properties.$buefy.config = config
    },
}
