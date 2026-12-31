// Code snippets used in the `Customization` component.
//
// Vite may confuse these examples with the legitimate code and try to compile
// them, if they are in the component (.vue) file.

export const sass = `
// Modern Sass with @use directive (Dart Sass 1.79.0+)
@use "bulma/sass" with (
  // Set your custom colors
  $primary: #8c67ef,
  $link: #8c67ef,
  $info: #3e8ed0,
  $success: #48c78e,
  $warning: #ffe08a,
  $danger: #f14668,

  // Your own colors, for type="is-brand"
  $custom-colors: ("brand": (#8c67ef, #fff)),
  
  // Custom typography
  $family-sans-serif: ("Nunito", BlinkMacSystemFont, -apple-system, "Segoe UI", "Roboto", "Oxygen", "Ubuntu", "Cantarell", "Fira Sans", "Droid Sans", "Helvetica Neue", "Helvetica", "Arial", sans-serif),
  
  // Custom spacing and sizing
  $size-1: 3rem,
  $size-2: 2.5rem,
  $size-3: 2rem,
  $size-4: 1.5rem,
  $size-5: 1.25rem,
  $size-6: 1rem,
  $size-7: 0.75rem,
  
  // Border radius
  $radius-small: 2px,
  $radius: 4px,
  $radius-large: 6px,
  $radius-rounded: 9999px
);

// Import Buefy styles
// Buefy specific variables (not part of bulma/sass) are configured here
@use "buefy/src/scss/buefy" with (
  $speed-slow: 150ms,
  $speed-slower: 250ms
);
`

export const sassLegacy = `
// Set the variables before the imports. Don't use "~" before the names.
$primary: #8c67ef;
$link: #8c67ef;

@import "bulma/sass";
@import "buefy/src/scss/buefy";
`

export const ownBulma = `
import 'bulma/css/bulma.css' // or the CSS that you compile from Bulma
import 'buefy/dist/css/versions/buefy-only.css'
`

export const importing = `
import { createApp } from 'vue'
import Buefy from 'buefy'
import './main.scss' // your Sass file from step 2

const app = createApp({})
app.use(Buefy)
app.mount('#app')`

export const packageJsonSetup = `
{
  "devDependencies": {
    "sass": "^1.79.0",
    "sass-loader": "^16.0.0"
  }
}`

export const viteConfig = `
// vite.config.js, only for Vite 5
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  css: {
    preprocessorOptions: {
      scss: {
        api: 'modern-compiler'
      }
    }
  }
})`

export const webpackConfig = `
// webpack.config.js
module.exports = {
  module: {
    rules: [
      {
        test: /\\.scss$/,
        use: ['style-loader', 'css-loader', 'sass-loader'],
      },
    ],
  },
};`
