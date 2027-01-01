import { createApp, reactive, toRefs, type App } from 'vue'
import { expect, onTestFinished } from 'vitest'

import Buefy, { BSnackbar, BToast } from '../src'
import type { BuefyConfigOptions } from '../src'
import '../src/scss/versions/buefy-bulma-bundle.scss'

/**
 * `npm run test:browser:render-on-open` runs the tests again with menus that get their content
 * when they first open. A test that looks into a menu before it opens fails then.
 */
export const rendersOnOpen = import.meta.env.MODE === 'render-on-open'
const options = rendersOnOpen ? { defaultRenderOnOpen: true } : undefined

/** Mounts a template with all components on the page, and returns its data. */
export const mount = <T extends object>(
    template: string,
    data = {} as T,
    ownOptions?: BuefyConfigOptions,
): T => {
    const state = reactive(data) as T
    const host = document.createElement('div')
    document.body.append(host)
    const app: App = createApp({
        // the plugin doesn't register these two
        components: { BSnackbar, BToast },
        template,
        setup: () => ({ state, ...toRefs(state) }),
    })
    options || ownOptions ? app.use(Buefy, { ...options, ...ownOptions }) : app.use(Buefy)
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
