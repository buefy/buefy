import { createSSRApp, defineAsyncComponent } from 'vue'

import Buefy, { BSnackbar, BSteps, BTabs, BToast } from '../src'
import { templateData } from './templates'

const WrappedTab = {
    props: { label: String },
    template: '<b-tab-item :label="label">{{ label }}</b-tab-item>',
}
const WrappedStep = {
    props: { label: String },
    template: '<b-step-item :label="label">{{ label }}</b-step-item>',
}

/**
 * A parent of an app, with a template of its own that has the list below the items. Without
 * `render: undefined`, a server would use the one of the parent instead of compiling this.
 */
const listBelow = (parent: object) => ({
    extends: parent,
    template: `<div>
        <section><slot /></section>
        <ul><li v-for="item in items" :key="item.uniqueValue">{{ item.label }}</li></ul>
    </div>`,
    render: undefined,
})

const loadLater = () =>
    defineAsyncComponent(
        () =>
            new Promise<typeof WrappedTab>((resolve) => setTimeout(() => resolve(WrappedTab), 20)),
    )

const sharedTab = loadLater()

/** The same app for the server and the browser. */
export const createTestApp = (
    template: string,
    create = createSSRApp,
    // the server would use the language of the computer
    defaultLocale = 'en-US',
) => {
    const app = create({
        // the plugin doesn't register these two
        components: {
            BSnackbar,
            BToast,
            WrappedTab,
            WrappedStep,
            TabsWithListBelow: listBelow(BTabs),
            StepsWithListBelow: listBelow(BSteps),
            // a new one for each app, as it remembers that it's loaded
            AsyncTab: loadLater(),
            // a server has loaded it for an earlier request, but the browser hasn't
            SharedAsyncTab: typeof window === 'undefined' ? sharedTab : loadLater(),
        },
        template,
        data: templateData,
    })
    return app.use(Buefy, { defaultLocale })
}
