import { createSSRApp } from 'vue'

import Buefy, { BSnackbar, BToast } from '../src'
import { templateData } from './templates'

/** The same app for the server and the browser. */
export const createTestApp = (template: string) => {
    const app = createSSRApp({
        // the plugin doesn't register these two
        components: { BSnackbar, BToast },
        template,
        data: templateData,
    })
    return app.use(Buefy)
}
