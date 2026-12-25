// The same app as single.js without Buefy, to compare the sizes
import { createApp, h } from 'vue'

createApp({
    render: () => h('button', { class: 'button is-primary' }, 'Save'),
}).mount('#app')
