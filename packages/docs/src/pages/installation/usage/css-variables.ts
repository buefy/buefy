// Code snippets used in the `CssVariables` component.

export const sassComparisonExample = `/* ── Approach A: Sass variables (requires recompilation) ──────────────────── */

// main.scss
@use "bulma/sass" with (
  $primary: #8A2BE2,      // BlueViolet
  $family-sans-serif: ("Inter", sans-serif)
);
@use "buefy/src/scss/buefy";

/* Pros: type-safe overrides, compile-time errors, no extra HTTP round-trips  */
/* Cons: must rebuild after every change; cannot change at runtime             */


/* ── Approach B: CSS Variables (no recompilation needed) ─────────────────── */

/* custom.css  — load this after buefy.css */
:root {
  /* Override Bulma's CSS custom properties directly in the browser */
  --bulma-primary-h: 271deg;    /* hue for BlueViolet */
  --bulma-primary-s: 76%;
  --bulma-primary-l: 53%;
  --bulma-primary-invert-l: 100%; /* white text on this darker color */
  --bulma-family-primary: "Inter", sans-serif;
}

/* Pros: no build step; swap themes at runtime with one line of JavaScript    */
/* Cons: only works in browsers that support CSS custom properties (all modern)*/`

export const howVariablesWorkExample = `/* A component sets many of its variables on its own element: */

/* packages/buefy/src/scss/components/_checkbox.scss (simplified) */
.b-checkbox {
  --bulma-checkbox-active-background-color: var(--bulma-primary);
  --bulma-checkbox-size: 1.25em;
  --bulma-checkbox-border-color: var(--bulma-primary);
  /* … more vars … */
}


/* ── How to override ─────────────────────────────────────────────────────── */

/* A value on :root or on a parent element does not reach the checkbox, because
   the checkbox sets its own value. Select the component instead. */

/* 1. Every checkbox (a checkbox with a type, such as is-danger, keeps its color) */
.b-checkbox {
  --bulma-checkbox-size: 1.5em;
  --bulma-checkbox-active-background-color: #8A2BE2;
}

/* 2. Only the checkboxes inside .my-form */
.my-form .b-checkbox {
  --bulma-checkbox-size: 2em;
}

/* 3. Only this one element (use sparingly) */
/* <b-checkbox style="--bulma-checkbox-size: 3em">Big checkbox</b-checkbox> */


/* ── Another primary color for a part of the page ────────────────────────── */

.my-section {
  --bulma-primary-h: 300deg;                /* buttons and tags */
  --bulma-primary: hsl(300deg, 100%, 41%);  /* checkboxes and switches */
}`

export const colorSystemExample = `/* Bulma uses HSL (Hue · Saturation · Lightness) split across three variables.
   This lets Bulma auto-generate tinted/shaded variants from a single color. */

:root {
  /* ── Primary color ────────────────────────────────────── */
  --bulma-primary-h: 171deg;    /* hue: 0–360 — controls "which color" */
  --bulma-primary-s: 100%;      /* saturation: 0–100% */
  --bulma-primary-l: 41%;       /* lightness: 0–100% */

  /* Bulma then derives these from them (values in the light theme): */
  /* --bulma-primary       → hsl(171, 100%, 41%)   (the base color)    */
  /* --bulma-primary-light → hsl(171, 100%, 91%)   (light shade)       */
  /* --bulma-primary-dark  → hsl(171, 100%, 11%)   (dark shade)        */
  /* --bulma-primary-soft  → hsl(171, 100%, 90%)   (soft background)   */
  /* --bulma-primary-bold  → hsl(171, 100%, 20%)   (strong color)      */
  /* --bulma-primary-on-scheme → hsl(171, 100%, 21%) (text in this color on the page) */
}

/* Tip: To shift primary from teal → purple, only change the hue: */
:root {
  --bulma-primary-h: 271deg;   /* purple, keeps the same saturation/lightness */
  --bulma-primary-invert-l: 100%; /* white text: purple is darker than teal */
}`

export const completeThemeExample = `/* ── Complete custom theme ───────────────────────────────────────────────── */
/* Drop this in your global CSS (after buefy.css) to apply a brand theme.    */

:root {
  /* Brand colors */
  --bulma-primary-h: 271deg;
  --bulma-primary-s: 76%;
  --bulma-primary-l: 53%;
  --bulma-primary-invert-l: 100%; /* white text on the primary color */

  --bulma-link-h: 225deg;
  --bulma-link-s: 95%;
  --bulma-link-l: 55%;

  --bulma-info-h: 207deg;
  --bulma-info-s: 61%;
  --bulma-info-l: 53%;

  --bulma-success-h: 141deg;
  --bulma-success-s: 53%;
  --bulma-success-l: 53%;

  --bulma-warning-h: 44deg;
  --bulma-warning-s: 100%;
  --bulma-warning-l: 50%;

  --bulma-danger-h: 348deg;
  --bulma-danger-s: 100%;
  --bulma-danger-l: 61%;

  /* Typography */
  --bulma-family-primary: "Inter", "Segoe UI", system-ui, sans-serif;
  --bulma-family-code: "JetBrains Mono", "Fira Code", monospace;
  --bulma-body-font-size: 1rem;  /* base font size */
  --bulma-weight-semibold: 600;

  /* Shape */
  --bulma-radius-small: 4px;
  --bulma-radius:       8px;
  --bulma-radius-large: 12px;

  /* Elevation */
  --bulma-shadow: 0 4px 16px -2px rgba(0, 0, 0, 0.12), 0 2px 4px -1px rgba(0, 0, 0, 0.08);
}`

export const basicExample = `
/* Override Bulma CSS variables to customize Buefy themes.
   These are Bulma's own values: change the ones that you want to be different. */
:root {
  /* Primary color */
  --bulma-primary-h: 171deg;
  --bulma-primary-s: 100%;
  --bulma-primary-l: 41%;
  
  /* Link color */
  --bulma-link-h: 233deg;
  --bulma-link-s: 100%;
  --bulma-link-l: 63%;
  
  /* Success color */
  --bulma-success-h: 153deg;
  --bulma-success-s: 53%;
  --bulma-success-l: 53%;
  
  /* Warning color */
  --bulma-warning-h: 42deg;
  --bulma-warning-s: 100%;
  --bulma-warning-l: 53%;
  
  /* Danger color */
  --bulma-danger-h: 348deg;
  --bulma-danger-s: 100%;
  --bulma-danger-l: 70%;
}`

export const advancedExample = `
/* Advanced CSS Variables customization */
:root {
  /* Typography */
  --bulma-family-primary: "Helvetica Neue", Arial, sans-serif;
  --bulma-body-font-size: 0.9375rem;
  --bulma-body-line-height: 1.6;
  
  /* Spacing */
  --bulma-block-spacing: 1.5rem;
  --bulma-control-height: 2.5em;
  --bulma-control-padding-vertical: calc(0.5em - 1px);
  --bulma-control-padding-horizontal: calc(0.75em - 1px);
  
  /* Border radius */
  --bulma-radius-small: 2px;
  --bulma-radius: 4px;
  --bulma-radius-large: 6px;
  --bulma-radius-rounded: 9999px;
  
  /* Shadows */
  --bulma-shadow: 0 0.5em 1em -0.125em rgba(10, 10, 10, 0.1), 0 0px 0 1px rgba(10, 10, 10, 0.02);
}`

export const componentExample = `
/* Component-specific customization */
.button {
  /* Override button variables locally */
  --bulma-button-weight: 700;
  --bulma-button-padding-vertical: 0.75em;
  --bulma-button-padding-horizontal: 1.5em;
}

.input, .textarea, .select select {
  /* Override input variables locally */
  --bulma-control-border-width: 2px;
  --bulma-input-focus-shadow-size: 0 0 0 0.125em;
}

.card {
  /* Override card variables locally */
  --bulma-card-shadow: 0 0.25em 0.5em rgba(10, 10, 10, 0.1);
  --bulma-card-radius: 0.5rem;
}`

export const darkModeExample = `
/* Buefy already has a dark theme. Set only what you want to be different in it.
   Don't set these on :root alone: the light theme would change too. */

/* Dark chosen by the user: data-theme="dark" on <html> */
[data-theme="dark"] {
  --bulma-scheme-h: 270;
  --bulma-scheme-s: 40%;
}

/* Dark from the system setting */
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --bulma-scheme-h: 270;
    --bulma-scheme-s: 40%;
  }
}`

export const vueUsage = `
import { createApp } from 'vue'
import Buefy from 'buefy'
import 'buefy/dist/css/buefy.css'
import './custom.css' // your variables, after Buefy's stylesheet
import App from './App.vue'

const app = createApp(App)
app.use(Buefy)
app.mount('#app')`
