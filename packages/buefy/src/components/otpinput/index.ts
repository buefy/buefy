import type { App } from 'vue'

import Otpinput from './Otpinput.vue'

import { registerComponent } from '../../utils/plugins'

const Plugin = {
    install(Vue: App) {
        registerComponent(Vue, Otpinput)
    },
}

export default Plugin

export { Otpinput as BOtpinput }
