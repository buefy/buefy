import type { App } from 'vue'
import ThemeSwitcher from './ThemeSwitcher.vue'
import { registerComponent } from '../../utils/plugins'

const Plugin = {
    install(Vue: App) {
        registerComponent(Vue, ThemeSwitcher)
    },
}

export default Plugin

export { ThemeSwitcher as BThemeSwitcher }
