import { createApp, h } from 'vue'
import { BButton, BuefyOptions } from 'buefy'

createApp({ render: () => h(BButton, () => 'Save') })
    .use(BuefyOptions, { defaultButtonRounded: true })
    .mount('#app')
