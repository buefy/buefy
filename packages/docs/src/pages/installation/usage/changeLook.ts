// Code snippets used in the `ChangeLook` component.
//
// Vite may confuse these examples with the legitimate code and try to compile
// them, if they are in the component (.vue) file.

export const exampleLook = `
/* Load this after Buefy's stylesheet */
:root {
    /* A violet primary color instead of turquoise */
    --bulma-primary-h: 262deg;
    --bulma-primary-s: 65%;
    --bulma-primary-l: 60%;
    /* White text on the primary color */
    --bulma-primary-invert-l: 100%;

    /* The same violet for links and tabs */
    --bulma-link-h: 262deg;
    --bulma-link-s: 65%;
    --bulma-link-l: 60%;
    --bulma-link-invert-l: 100%;

    /* Square corners */
    --bulma-radius-small: 0;
    --bulma-radius: 0;
    --bulma-radius-medium: 0;
    --bulma-radius-large: 0;

    /* A serif font */
    --bulma-family-primary: Georgia, 'Times New Roman', serif;
}
`

export const setAtRuntime = `
// Change the hue of the primary color, for example to the user's choice
document.documentElement.style.setProperty('--bulma-primary-h', '262deg')

// Go back to the value of your stylesheet
document.documentElement.style.removeProperty('--bulma-primary-h')
`

export const installThemes = `npm install @buefy/themes`

export const oneTheme = `
import 'buefy/dist/css/buefy.css'
import '@buefy/themes/fluent' // or /elevated, or /glass
`

export const allThemes = `
import 'buefy/dist/css/buefy.css'
import '@buefy/themes'
`

export const chooseTheme = `
<html data-buefy-theme="fluent">
`

export const withSwitcher = `
<script setup>
import { ref, watchEffect } from 'vue'

const look = ref('fluent')

watchEffect(() => {
    if (look.value) {
        document.documentElement.dataset.buefyTheme = look.value
    } else {
        delete document.documentElement.dataset.buefyTheme
    }
})
</script>

<template>
    <b-field label="Look">
        <b-select v-model="look">
            <option value="">Buefy</option>
            <option value="elevated">Elevated</option>
            <option value="fluent">Fluent</option>
            <option value="glass">Glass</option>
        </b-select>
    </b-field>

    <b-field label="Light or dark">
        <b-theme-switcher />
    </b-field>
</template>
`

export const lightFieldBorders = `
:root {
    --bulma-input-border-strength: 0;
}
`

export const lightFieldBordersSass = `
@use "buefy/src/scss/buefy" with (
    $input-border-strength: 0
);
`

export const keepMotion = `
@media (prefers-reduced-motion: reduce) {
    :root,
    [data-theme="light"],
    .theme-light {
        --bulma-duration: 294ms;
        --bulma-speed: 86ms;
        --bulma-speed-slow: 150ms;
        --bulma-speed-slower: 250ms;
    }
}
`
