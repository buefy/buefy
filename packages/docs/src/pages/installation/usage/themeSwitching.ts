// Code of the Theme Switching guide.
// Kept in a separate file, so that Vite doesn't compile the code as project source

import siteThemesScss from '@/assets/scss/_themes.scss?raw'

export const dataTheme = `
<!-- No attribute: Bulma follows the operating system -->
<html>

<!-- Always dark -->
<html data-theme="dark">

<!-- A theme of your own -->
<html data-theme="ocean">
`

export const addSwitcher = `
<template>
    <b-theme-switcher />
</template>

<script setup>
// Only if you don't register all components with app.use(Buefy)
import { BThemeSwitcher } from 'buefy'
</script>
`

export const listThemes = `
<b-theme-switcher
    variant="dropdown"
    :themes="[
        'light',
        'dark',
        { value: 'ocean', label: 'Ocean' },
        { value: 'night', label: 'Night' },
        'system',
    ]" />
`

export const headScript = `
<script>
    try {
        var theme = localStorage.getItem('theme')
        if (['light', 'dark', 'ocean', 'night'].indexOf(theme) >= 0) {
            document.documentElement.setAttribute('data-theme', theme)
        }
    } catch (e) {
        // Storage is blocked: follow the system
    }
</script>
`

export const ownCss = `
.my-card {
    /* Bulma's variables change with the theme */
    background-color: var(--bulma-scheme-main);
    color: var(--bulma-text);
}

/* Other values need both rules */
[data-theme='dark'] .my-card {
    background-image: url('card-dark.png');
}
@media (prefers-color-scheme: dark) {
    :root:not([data-theme]) .my-card {
        background-image: url('card-dark.png');
    }
}
`

// The themes of this website, without the comments for it
export const themeSass = siteThemesScss.replace(/^(\/\/.*\n)+/, '')

export const themeCss = `
/* A light theme */
[data-theme='ocean'] {
    --bulma-white-on-scheme-l: 35%;
    --bulma-black-on-scheme-l: 4%;
    --bulma-light-on-scheme-l: 36%;
    --bulma-dark-on-scheme-l: 21%;
    --bulma-text-on-scheme-l: 29%;
    --bulma-primary-on-scheme-l: 21%;
    --bulma-link-on-scheme-l: 58%;
    --bulma-info-on-scheme-l: 25%;
    --bulma-success-on-scheme-l: 23%;
    --bulma-warning-on-scheme-l: 23%;
    --bulma-danger-on-scheme-l: 40%;
    --bulma-scheme-brightness: light;
    --bulma-scheme-main-l: 100%;
    --bulma-scheme-main-bis-l: 98%;
    --bulma-scheme-main-ter-l: 96%;
    --bulma-soft-l: 90%;
    --bulma-bold-l: 20%;
    --bulma-soft-invert-l: 20%;
    --bulma-bold-invert-l: 90%;
    --bulma-background-l: 96%;
    --bulma-border-weak-l: 93%;
    --bulma-border-l: 86%;
    --bulma-text-weak-l: 48%;
    --bulma-text-l: 29%;
    --bulma-text-strong-l: 21%;
    --bulma-text-title-l: 14%;
    --bulma-hover-background-l-delta: -5%;
    --bulma-active-background-l-delta: -10%;
    --bulma-hover-border-l-delta: -10%;
    --bulma-active-border-l-delta: -20%;
    --bulma-hover-color-l-delta: -5%;
    --bulma-active-color-l-delta: -10%;
    --bulma-shadow-h: 221deg;
    --bulma-shadow-s: 14%;
    --bulma-shadow-l: 4%;

    /* Your colors */
    --bulma-scheme-h: 200;
    --bulma-scheme-s: 60%;
    --bulma-text-h: 200deg;
    --bulma-text-s: 40%;
    --bulma-primary-h: 200deg;
    --bulma-primary-s: 90%;
    --bulma-primary-l: 30%;
    --bulma-primary-invert-l: 100%;
    --bulma-input-border-strength: 1.3;
}

/* A dark theme */
[data-theme='night'] {
    --bulma-white-on-scheme-l: 100%;
    --bulma-black-on-scheme-l: -51%;
    --bulma-light-on-scheme-l: 96%;
    --bulma-dark-on-scheme-l: 56%;
    --bulma-text-on-scheme-l: 54%;
    --bulma-primary-on-scheme-l: 41%;
    --bulma-link-on-scheme-l: 73%;
    --bulma-info-on-scheme-l: 70%;
    --bulma-success-on-scheme-l: 53%;
    --bulma-warning-on-scheme-l: 53%;
    --bulma-danger-on-scheme-l: 70%;
    --bulma-scheme-brightness: dark;
    --bulma-scheme-main-l: 9%;
    --bulma-scheme-main-bis-l: 11%;
    --bulma-scheme-main-ter-l: 13%;
    --bulma-soft-l: 20%;
    --bulma-bold-l: 90%;
    --bulma-soft-invert-l: 90%;
    --bulma-bold-invert-l: 20%;
    --bulma-background-l: 14%;
    --bulma-border-weak-l: 21%;
    --bulma-border-l: 24%;
    --bulma-text-weak-l: 53%;
    --bulma-text-l: 71%;
    --bulma-text-strong-l: 93%;
    --bulma-text-title-l: 100%;
    --bulma-hover-background-l-delta: 5%;
    --bulma-active-background-l-delta: 10%;
    --bulma-hover-border-l-delta: 10%;
    --bulma-active-border-l-delta: 20%;
    --bulma-hover-color-l-delta: 5%;
    --bulma-active-color-l-delta: 10%;
    --bulma-shadow-h: 0deg;
    --bulma-shadow-s: 0%;
    --bulma-shadow-l: 100%;

    /* Your colors */
    --bulma-scheme-h: 270;
    --bulma-scheme-s: 40%;
    --bulma-text-h: 270deg;
    --bulma-text-s: 30%;
    --bulma-primary-h: 300deg;
    --bulma-primary-s: 80%;
    --bulma-primary-l: 75%;
    --bulma-primary-invert-l: 10%;
    --bulma-input-border-strength: 1.4;
}
`

export const noFade = `
<template>
    <b-theme-switcher @update:model-value="stopFade" />
</template>

<script setup>
function stopFade() {
    const root = document.documentElement
    root.classList.add('no-transition')
    // Two frames later, the new colors are on the screen
    requestAnimationFrame(() =>
        requestAnimationFrame(() => root.classList.remove('no-transition')),
    )
}
</script>

<style>
html.no-transition *,
html.no-transition *::before,
html.no-transition *::after {
    transition: none !important;
}
</style>
`

export const nuxtConfig = `
// nuxt.config.ts
const themeScript = \`
try {
    var theme = localStorage.getItem('theme')
    if (['light', 'dark', 'ocean', 'night'].indexOf(theme) >= 0) {
        document.documentElement.setAttribute('data-theme', theme)
    }
} catch (e) {
    // Storage is blocked: follow the system
}
\`

export default defineNuxtConfig({
    // Makes the server render Buefy's components in a production build
    build: { transpile: ['buefy'] },
    app: {
        head: {
            script: [{ innerHTML: themeScript }],
        },
    },
})
`

export const nuxtCookie = `
<template>
    <b-theme-switcher v-model="theme" storage-key="" />
</template>

<script setup>
// A cookie is sent with every request, so the server knows the choice
const theme = useCookie('theme', {
    default: () => 'system',
    maxAge: 60 * 60 * 24 * 365,
})

useHead({
    htmlAttrs: {
        'data-theme': () => (theme.value === 'system' ? undefined : theme.value),
    },
})
</script>
`
