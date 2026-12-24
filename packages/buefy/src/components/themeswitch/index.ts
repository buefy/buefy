import type { App } from 'vue'
import ThemeSwitch from './ThemeSwitch.vue'
import { registerComponent } from '../../utils/plugins'

const Plugin = {
    install(Vue: App) {
        registerComponent(Vue, ThemeSwitch)
    },
}

export default Plugin

export { ThemeSwitch as BThemeSwitch }
