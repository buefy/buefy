import { createApp, reactive, toRefs, type App } from 'vue'
import { onTestFinished } from 'vitest'

import Buefy, { BSnackbar, BToast } from '../src'
import '../src/scss/versions/buefy-bulma-bundle.scss'

/** Mounts a template with all components on the page, and returns its data. */
export const mount = <T extends object>(template: string, data = {} as T): T => {
    const state = reactive(data) as T
    const host = document.createElement('div')
    document.body.append(host)
    const app: App = createApp({
        // the plugin doesn't register these two
        components: { BSnackbar, BToast },
        template,
        setup: () => ({ state, ...toRefs(state) }),
    })
    app.use(Buefy)
    // so that the test fails
    app.config.warnHandler = (message) => {
        throw new Error(`Vue warning: ${message}`)
    }
    app.mount(host)
    onTestFinished(() => {
        app.unmount()
        host.remove()
        // a dialog stays when its parent is removed
        document.querySelectorAll('body > .dialog').forEach((el) => el.remove())
    })
    return state
}
