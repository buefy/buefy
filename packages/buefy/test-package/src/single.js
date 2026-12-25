import { createApp, h } from 'vue'
import { BButton } from 'buefy'

createApp({
    render: () => h(BButton, { type: 'is-primary' }, () => 'Save'),
}).mount('#app')
