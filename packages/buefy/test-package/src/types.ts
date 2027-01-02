import { createApp } from 'vue'
import Buefy, {
    BButton,
    BuefyOptions,
    defineCssAdapter,
    getIconAliases,
    resolveAlias,
    useToast,
} from 'buefy'
import type { BTableProps, BuefyConfigOptions } from 'buefy'

const options: BuefyConfigOptions = { defaultIconPack: 'fa' }
export const app = createApp(BButton).use(Buefy, options)
export const table: BTableProps = { data: [] }
export const open = () => useToast().open('Saved')
export const viaGlobal = () => app.config.globalProperties.$buefy.toast.open('Saved')

// @ts-expect-error - must be a string. Fails if the types resolve to `any`.
export const wrong: BuefyConfigOptions = { defaultIconPack: 1 }

export const configure = () => app.config.globalProperties.$buefy.config.setOptions(options)
// @ts-expect-error - there is no such method. Fails if the config is `any`.
export const wrongConfig = () => app.config.globalProperties.$buefy.config.missing()

// Valid as a callback, although `map` passes the index where an app can be.
export const aliases = ['check'].map(resolveAlias)
export const allAliases = [0].map(getIconAliases)
export const aliasOfApp = resolveAlias('check', app)
export const aliasesOfApp = getIconAliases(app)
// @ts-expect-error - a number is not an app. Fails if the parameter is `any`.
export const wrongApp = resolveAlias('check', 1)

export const withOptions = createApp(BButton).use(BuefyOptions, options).use(BuefyOptions)
export const locale = withOptions.config.globalProperties.$buefy.config.getOptions().defaultLocale
// @ts-expect-error - must be a string. Fails if the options are `any`.
export const wrongOptions = () => BuefyOptions.install(app, { defaultIconPack: 1 })

export const withAdapter: BuefyConfigOptions = {
    cssAdapter: defineCssAdapter(({ name, state }) =>
        name === 'button' ? [state.size, state.loading && 'busy'] : undefined,
    ),
}
// @ts-expect-error - a plain function does nothing.
export const wrongAdapter: BuefyConfigOptions = { cssAdapter: () => '' }
