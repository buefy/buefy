import { createSSRApp, defineAsyncComponent, h } from 'vue'

import Buefy, {
    BAutocomplete,
    BDropdown,
    BSnackbar,
    BSteps,
    BTabs,
    BToast,
    buefyIcons,
    componentIcons,
    defineCssAdapter,
} from '../src'
import type { CssAdapterFunction } from '../src'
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

/** Stands for an icon of a library of components. */
const HomeIcon = {
    render: () => h('svg', { viewBox: '0 0 24 24' }, [h('path', { d: 'M3,12L12,3L21,12V21H3Z' })]),
}

/** For the tests with adapters: one icon of the app, and Buefy's own. */
export const testIcons = [
    componentIcons({ home: HomeIcon, check: HomeIcon, cog: HomeIcon }),
    buefyIcons,
]

/** Puts the whole state into the classes, so that a server with another state is noticed. */
export const testAdapter: CssAdapterFunction = ({ name, state }) => [
    `x-${name}`,
    ...Object.entries(state).map(([key, value]) => `x-${key}-${value}`),
]

/** A parent of an app that starts open, also on a server. */
const startOpen = (parent: object) => ({ extends: parent, data: () => ({ isActive: true }) })

/** The same app for the server and the browser. */
export const createTestApp = (
    template: string,
    create = createSSRApp,
    // the server would use the language of the computer
    defaultLocale = 'en-US',
    /** With {@link testIcons}. Not the adapters themselves, because a server gets only data. */
    withIcons = false,
    /** With {@link testAdapter}. */
    withAdapter = false,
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
            OpenDropdown: startOpen(BDropdown),
            OpenAutocomplete: startOpen(BAutocomplete),
            // a new one for each app, as it remembers that it's loaded
            AsyncTab: loadLater(),
            // a server has loaded it for an earlier request, but the browser hasn't
            SharedAsyncTab: typeof window === 'undefined' ? sharedTab : loadLater(),
        },
        template,
        data: templateData,
    })
    return app.use(Buefy, {
        defaultLocale,
        icons: withIcons ? testIcons : null,
        // without this, an app has the shared one of `TEST_ADAPTER`
        ...(withAdapter && { cssAdapter: defineCssAdapter(testAdapter) }),
    })
}
