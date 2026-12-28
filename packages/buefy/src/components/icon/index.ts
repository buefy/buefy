import type { App } from 'vue'

import Icon from './Icon.vue'

import { registerComponent } from '../../utils/plugins'

const Plugin = {
    install(Vue: App) {
        registerComponent(Vue, Icon)
    },
}

export default Plugin

export { Icon as BIcon }

export type {
    IconAlias,
    SvgIconAlias,
    ComponentIconAlias,
    CssIconAlias,
    IconAliases,
} from '../../utils/config'

export { resolveAlias, getIconAliases } from '../../utils/iconAliases'

export type { IconAdapter, IconMeaning, IconRendering, IconRequest } from '../../utils/iconAdapters'

export { componentIcons, pathIcons } from '../../utils/iconAdapters'
export { buefyIcons } from '../../utils/buefyIcons'
