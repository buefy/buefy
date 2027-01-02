import type { App } from 'vue'

import './utils/vue-augmentation'
import allComponents from './components'

import { BuefyOptions } from './utils/BuefyOptions'
import { setVueInstance } from './utils/config'
import type { BuefyConfigOptions } from './utils/config'

/*
 * Also a named export, because the default import of a CommonJS module is its
 * whole `exports` in Node. This makes `app.use(Buefy)` work there (#4516).
 */
export function install(Vue: App, options: BuefyConfigOptions = {}) {
    setVueInstance(Vue)
    // Not with `Vue.use()`, so that an app can still use it to change the options
    BuefyOptions.install(Vue, options)
    // Components
    allComponents.forEach((component) => Vue.use(component))

    Vue.config.globalProperties.$buefy.globalNoticeInterval = undefined
}

const Buefy = { install }

export default Buefy

// export all components as vue plugin
export * from './components'
// export the props type of every component
export type * from './components/props'
// export programmatic component
export { DialogProgrammatic, useDialog } from './components/dialog'
export { LoadingProgrammatic, useLoading } from './components/loading'
export { ModalProgrammatic, useModal } from './components/modal'
export { NotificationProgrammatic, useNotification } from './components/notification'
export { SnackbarProgrammatic, useSnackbar } from './components/snackbar'
export { ToastProgrammatic, useToast } from './components/toast'
export { default as ConfigProgrammatic, useConfigComponent } from './utils/ConfigComponent'
export { BuefyOptions } from './utils/BuefyOptions'
export { default as Color } from './utils/color'
// export helpers
export * from './utils/helpers'
// exports types in config
export type * from './utils/config'
export { englishTexts } from './utils/texts'
export type { BuefyTextOptions, BuefyTexts } from './utils/texts'
export type {
    CssAdapterFunction,
    CssColor,
    CssPart,
    CssPartName,
    CssPartStates,
    CssSize,
} from './utils/cssParts'
export { defineCssAdapter } from './utils/defineCssAdapter'
export type { CssAdapter } from './utils/cssAdapter'
