import type { App } from 'vue'
import { ConfigProgrammatic, Dialog, Loading, Modal, Notification, Snackbar, Toast } from 'buefy'

/**
 * Sets up `$buefy` and what `useDialog()` and the like need, without the components.
 *
 * @remarks
 * `app.use(Buefy)` puts all components into the script that every page waits for, which is half
 * of it. So each file imports the components in its template. `installBuefy.spec.ts` finds those
 * that don't: Vue would show an empty element, and only warns in development.
 */
export function installBuefy(app: App) {
    for (const plugin of [Dialog, Loading, Modal, Notification, Snackbar, Toast]) app.use(plugin)
    app.config.globalProperties.$buefy.config = ConfigProgrammatic
}
