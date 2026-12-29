import { createApp, h } from 'vue'
import App from './App.vue'
// After the styles in `App.vue`: icons override some of Buefy's
import 'virtual:site-icons.css'
import { createDocsRouter } from './router'
import { applyStoredLook } from './composables/useCustomizer'
import { TinyEmitter } from 'tiny-emitter' // https://github.com/scottcorgan/tiny-emitter/issues/47#issuecomment-1551817340

import { createNewEvent } from 'buefy'

import { installBuefy } from './utils/installBuefy'
// TODO: use vue3-progressbar?
// import VueProgressBar from 'vue-progressbar'
// TODO: use vue-gtag-next?
// import VueAnalytics from 'vue-analytics'

applyStoredLook()

// global Vue instance should be replaced with `vueApp`
const vueApp = createApp({
    mounted() {
        document.dispatchEvent(createNewEvent('render-event'))
    },
    render: () => h(App),
})

const router = createDocsRouter(vueApp)

vueApp.use(router)

// Webpack inserts `global` but Vite does not
// https://stackoverflow.com/a/73208485
window.global ||= window

vueApp.config.globalProperties.$eventHub = new TinyEmitter()

// allows access to `$eventHub` in all components
declare module 'vue' {
    interface ComponentCustomProperties {
        $eventHub: TinyEmitter
    }
}

installBuefy(vueApp)

// TODO: use vue3-progressbar?
/*
vueApp.use(VueProgressBar, {
    color: '#7957d5',
    failedColor: '#ff3860',
    transition: {
        speed: '0.2s',
        opacity: '0.1s'
    }
}) */
// TODO: use vue-gtag-next?
/*
vueApp.use(VueAnalytics, {
    id: 'UA-75199408-3',
    router
}) */

document.addEventListener('DOMContentLoaded', function () {
    vueApp.mount('#app')
})
