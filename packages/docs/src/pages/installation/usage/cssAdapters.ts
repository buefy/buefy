// Code snippets used in the `CssAdapters` component.

export const firstAdapter = `
import { createApp } from 'vue'
import Buefy, { defineCssAdapter } from 'buefy'
import 'bootstrap/dist/css/bootstrap.css'
import App from './App.vue'

const adapter = defineCssAdapter(({ name, state }) => {
    switch (name) {
        case 'button':
            return [
                'btn',
                \`btn-\${state.type ?? 'secondary'}\`,
                state.size === 'small' && 'btn-sm',
                state.expanded && 'w-100',
            ]
        case 'input':
            return ['form-control', state.type === 'danger' && 'is-invalid']
        default:
            return undefined
    }
})

createApp(App).use(Buefy, { cssAdapter: adapter }).mount('#app')`

export const result = `
<!-- the template -->
<b-button type="is-primary" size="is-small" class="mt-2">Save</b-button>

<!-- without the adapter -->
<button class="button mt-2 is-small is-primary">Save</button>

<!-- with the adapter -->
<button class="btn btn-primary btn-sm mt-2">Save</button>`

export const list = `
app.use(Buefy, {
    // the first one is asked first
    cssAdapter: [ownButtons, packageAdapter],
})`

export const nuxt = `
// app.config.ts
// adapter.ts exports what defineCssAdapter() made
import { adapter } from '~/adapter'

export default defineAppConfig({
    buefy: { cssAdapter: adapter },
})`

export const neededCss = `
/* the page behind a modal or a menu must not scroll */
.is-clipped {
    overflow: hidden !important;
}
@media (max-width: 1023px) {
    .is-clipped-touch {
        overflow: hidden !important;
    }
}
/* the same with \`scroll="keep"\` */
.is-noscroll {
    position: fixed;
    overflow-y: hidden;
    width: 100%;
    bottom: 0;
}`
