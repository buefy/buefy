// Code snippets used in the `Tailwind` component.

export const mainCss = `
/* main.css */
@layer theme, base, buefy, components, utilities;

@import 'tailwindcss';
@import 'buefy/dist/css/versions/buefy-no-reset-no-spacing.min.css' layer(buefy);`

export const mainJs = `
import { createApp } from 'vue'
import Buefy from 'buefy'
import App from './App.vue'
import './main.css' // no other stylesheet of Buefy

createApp(App).use(Buefy).mount('#app')`

export const example = `
<!-- The type gives the color, and the utilities change the rest -->
<b-button type="is-primary" class="rounded-full p-6">Save</b-button>`

// in place of the first import of `mainCss`
export const prefix = `
@import 'tailwindcss' prefix(tw);`

export const forms = `
@plugin '@tailwindcss/forms' {
    strategy: class;
}`

// the browser tests of Buefy use this one, in `test-browser/tailwind/input.css`
export const darkVariant = `
@custom-variant dark {
    &:where([data-theme='dark'], [data-theme='dark'] *) {
        @slot;
    }
    @media (prefers-color-scheme: dark) {
        &:where(:root:not([data-theme]), :root:not([data-theme]) *) {
            @slot;
        }
    }
}`
