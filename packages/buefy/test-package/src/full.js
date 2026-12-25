import { createApp, h, resolveComponent } from 'vue'
import Buefy from 'buefy'

const app = createApp({
    render: () => h(resolveComponent('BButton'), { type: 'is-primary' }, () => 'Save'),
})
app.use(Buefy)
app.mount('#app')
app.config.globalProperties.$buefy.toast.open('Saved')
