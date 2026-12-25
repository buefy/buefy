import { createSSRApp, defineAsyncComponent } from 'vue'

import Buefy, { BSnackbar, BToast } from '../src'
import { templateData } from './templates'

const WrappedTab = {
    props: { label: String },
    template: '<b-tab-item :label="label">{{ label }}</b-tab-item>',
}
const WrappedStep = {
    props: { label: String },
    template: '<b-step-item :label="label">{{ label }}</b-step-item>',
}

/** The same app for the server and the browser. */
export const createTestApp = (template: string, create = createSSRApp) => {
    const app = create({
        // the plugin doesn't register these two
        components: {
            BSnackbar,
            BToast,
            WrappedTab,
            WrappedStep,
            // a new one for each app, as it remembers that it's loaded
            AsyncTab: defineAsyncComponent(
                () => new Promise((resolve) => setTimeout(() => resolve(WrappedTab), 20)),
            ),
        },
        template,
        data: templateData,
    })
    // the server would use the language of the computer
    return app.use(Buefy, { defaultLocale: 'en-US' })
}
