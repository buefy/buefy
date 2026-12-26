import { getConfig, setAppOptions, setSharedOptions } from './appConfig'
import config from './config'
import type { BuefyConfigOptions } from './config'
import { inject, type App, type InjectionKey } from 'vue'

export interface ConfigComponent {
    getOptions(): BuefyConfigOptions
    setOptions(options: BuefyConfigOptions): void
}

export const configInjectionKey = Symbol('Buefy Config Component') as InjectionKey<ConfigComponent>

export function useConfigComponent() {
    return inject(configInjectionKey)
}

/** Makes the `$buefy.config` of an app, which only changes the options of that app. */
export const createConfigComponent = (app: App): ConfigComponent => ({
    getOptions: () => getConfig(app),
    setOptions: (options) => setAppOptions(app, options),
})

/**
 * Knows no app, so `setOptions()` changes the options of every app and of the ones to come.
 */
export default {
    getOptions() {
        return config
    },
    setOptions: setSharedOptions,
} as ConfigComponent
