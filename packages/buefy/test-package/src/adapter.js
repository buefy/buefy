import { createApp, h } from 'vue'
import Buefy, { BButton, defineCssAdapter } from 'buefy'

const cssAdapter = defineCssAdapter(({ name, state }) =>
    name === 'button' ? ['btn', `btn-${state.type}`] : undefined,
)

createApp({ render: () => h(BButton, { type: 'is-primary' }, () => 'Save') })
    .use(Buefy, { cssAdapter })
    .mount('#app')
