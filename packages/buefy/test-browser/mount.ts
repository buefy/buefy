import { createApp, reactive, type App } from 'vue'
import { expect, onTestFinished } from 'vitest'

import Buefy from '../src'
import '../src/scss/versions/buefy-bulma-bundle.scss'

/** Mounts a template with all components on the page, and returns its data. */
export const mount = <T extends object>(template: string, data = {} as T): T => {
    const state = reactive(data) as T
    const host = document.createElement('div')
    document.body.append(host)
    const app: App = createApp({ template, setup: () => ({ state }) })
    app.use(Buefy)
    const warnings: string[] = []
    app.config.warnHandler = (message) => {
        warnings.push(message)
    }
    app.mount(host)
    onTestFinished(() => {
        app.unmount()
        host.remove()
        expect(warnings).toEqual([])
    })
    return state
}
