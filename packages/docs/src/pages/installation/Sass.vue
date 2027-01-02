<template>
    <div>
        <div class="content">
            <p>
                Customize Buefy with <strong>Sass</strong> by overriding Bulma variables before
                importing the framework. This guide covers both modern Sass (with <code>@use</code>)
                and legacy Sass (with <code>@import</code>) approaches.
            </p>
        </div>

        <div class="media">
            <div class="media-left">
                <p class="subtitle">1</p>
            </div>
            <div class="media-content">
                <h2 id="install-dependencies" class="subtitle">Install Dependencies</h2>
                <p class="content">Install Buefy and Dart Sass 1:</p>
                <InstallCommand code="npm install buefy sass@1" />
                <p class="content">
                    Keep the <code>@1</code> for now. Vite 8 does not accept Sass 2 yet, so npm can
                    stop with an <code>ERESOLVE</code> error.
                </p>
                <p class="content">
                    With pnpm, also run <code>pnpm add bulma</code>. Otherwise Sass can't find
                    <code>bulma/sass</code>, because pnpm hides the packages that only Buefy asks
                    for.
                </p>
                <p class="content">
                    Buefy needs Sass 1.79.0 or later. These versions work in
                    <code>package.json</code>. Only webpack needs <code>sass-loader</code>:
                </p>
                <CodeView :code="preformat(packageJsonSetup)" lang="json" expanded />
            </div>
        </div>

        <div class="media">
            <div class="media-left">
                <p class="subtitle">2</p>
            </div>
            <div class="media-content">
                <h2 id="modern-sass-with-use-recommended" class="subtitle">
                    Modern Sass with @use (Recommended)
                </h2>
                <p class="content">
                    Use the modern <code>@use</code> directive for better performance and cleaner
                    code:
                </p>
                <CodeView :code="preformat(sass)" lang="scss" expanded />
                <b-message type="is-info">
                    <div class="content">
                        <p>
                            <b>Modern Sass Benefits:</b>
                        </p>
                        <ul>
                            <li>Better performance and smaller bundles</li>
                            <li>Explicit namespace management</li>
                            <li>No global variable pollution</li>
                            <li>Future-proof syntax</li>
                        </ul>
                    </div>
                </b-message>
            </div>
        </div>

        <div class="media">
            <div class="media-left">
                <p class="subtitle">3</p>
            </div>
            <div class="media-content">
                <h2 id="legacy-sass-with-import" class="subtitle">Legacy Sass with @import</h2>
                <p class="content">
                    If your project still uses <code>@import</code>, this also works. Don't use it
                    in new projects:
                </p>
                <CodeView :code="preformat(sassLegacy)" lang="scss" expanded />
                <b-message type="is-warning">
                    <div class="content">
                        <p>
                            <b>Note:</b> The <code>@import</code> directive is deprecated and will
                            be removed in Dart Sass 3.0. Move to <code>@use</code> as in step 2. The
                            <a
                                href="https://sass-lang.com/documentation/cli/migrator/"
                                target="_blank"
                                rel="noopener"
                                >Sass migrator</a
                            >
                            can help, but check that your variables are inside
                            <code>with (...)</code> afterwards. If they are not, Sass builds without
                            an error and ignores your values.
                        </p>
                    </div>
                </b-message>
            </div>
        </div>

        <div class="media">
            <div class="media-left">
                <p class="subtitle">4</p>
            </div>
            <div class="media-content">
                <h2 id="build-tool-configuration" class="subtitle">Build Tool Configuration</h2>
                <h3 id="vite-configuration" class="title is-5 mt-4">Vite Configuration</h3>
                <p class="content">
                    Vite 6 and later need no settings for Sass. With Vite 5, choose the new Sass
                    API. Vite 5 uses the old one by default, which Sass 2 no longer has:
                </p>
                <CodeView :code="preformat(viteConfig)" lang="javascript" expanded />

                <h3 id="webpack-configuration" class="title is-5 mt-5">Webpack Configuration</h3>
                <p class="content">
                    Install the loaders with
                    <InstallCommand
                        code="npm install -D sass-loader@16 css-loader style-loader"
                        inline />, then add this rule:
                </p>
                <CodeView :code="preformat(webpackConfig)" lang="javascript" expanded />
            </div>
        </div>

        <div class="media">
            <div class="media-left">
                <p class="subtitle">5</p>
            </div>
            <div class="media-content">
                <h2 id="import-and-use-buefy" class="subtitle">Import and use Buefy</h2>
                <p class="content">Import and initialize Buefy in your Vue.js application:</p>
                <CodeView :code="preformat(importing)" lang="javascript" expanded />
                <b-message type="is-success">
                    <div class="content">
                        <p>
                            <b>Important:</b> When using Sass customization, do not import
                            <code>buefy/dist/css/buefy.css</code> as your custom Sass will generate
                            the CSS with your customizations.
                        </p>
                    </div>
                </b-message>
            </div>
        </div>

        <section>
            <SectionTitle id="which-stylesheet" class="title is-4"
                >Which stylesheet fits your app</SectionTitle
            >
            <div class="content">
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Your app</th>
                                <th>Load</th>
                                <th>Size with gzip</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td>
                                    Uses the look of Buefy, or changes it with
                                    <router-link to="/documentation/css-variables"
                                        >CSS variables</router-link
                                    >
                                </td>
                                <td><code>buefy.min.css</code>, which has Bulma</td>
                                <td>{{ sizes.styles }}</td>
                            </tr>
                            <tr>
                                <td>Loads all of Bulma already, and that should stay</td>
                                <td>Your Bulma, then <code>buefy-only.min.css</code></td>
                                <td>{{ sizes.stylesOnly }}, and {{ sizes.bulma }} for Bulma</td>
                            </tr>
                            <tr>
                                <td>Uses Tailwind</td>
                                <td>
                                    <code>buefy-no-reset-no-spacing.min.css</code> in a layer, as in
                                    <router-link to="/documentation/tailwind"
                                        >Buefy next to Tailwind</router-link
                                    >
                                </td>
                                <td>{{ sizes.stylesForTailwind }}</td>
                            </tr>
                            <tr>
                                <td>Sets Sass variables</td>
                                <td>The Sass files of Bulma and Buefy, as in step 2</td>
                                <td>{{ sizes.styles }}</td>
                            </tr>
                            <tr>
                                <td>Uses only some components, and has Sass</td>
                                <td>
                                    <router-link to="#load-less-css"
                                        >The Sass files that you need</router-link
                                    >
                                </td>
                                <td>From about 30 KB</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <p>
                    <code>buefy-only.css</code> has every component, but no rules of Bulma. With it,
                    an app that loads Bulma itself doesn't load it twice, and keeps its own values,
                    such as <code>$navbar-height</code>:
                </p>
            </div>
            <CodeView :code="preformat(ownBulma)" lang="javascript" expanded />
            <div class="content mt-4">
                <ul>
                    <li>
                        Load Bulma first, then <code>buefy-only.css</code>, then your own styles. In
                        another order, some styles override the wrong ones.
                    </li>
                    <li>
                        Load all of Bulma, with its themes and helpers. Components without the
                        styles of Bulma look broken.
                    </li>
                    <li>
                        Use Bulma 1.0.4 or later. With older versions, some inputs get a border in
                        the wrong color, and Bulma 0.9 doesn't work at all.
                    </li>
                    <li>
                        CSS variables and the main colors of your Bulma, such as
                        <code>$primary</code>, work in Buefy's rules too. Other Sass variables don't
                        reach them, because the file is already compiled. If you change the
                        breakpoints, the prefixes or the variables of inputs and dropdown items, or
                        add colors, use the Sass files as in step 2.
                    </li>
                </ul>
            </div>
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="load-less-css" class="title is-4"
                >Load only the styles you need</SectionTitle
            >
            <div class="content">
                <p>
                    The stylesheet of Buefy has every component, and all of Bulma. If your app uses
                    only some of them, load their Sass files instead of the two complete ones in
                    step 2. This example is for an app with buttons, inputs in fields, and modals:
                </p>
            </div>
            <CodeView :code="partsCode" lang="scss" expanded />
            <div class="content mt-4">
                <p>
                    With gzip, this example is about 30 KB. The complete stylesheet is
                    {{ sizes.styles }} (with Bulma 1.0.4). The themes of Bulma are the largest part
                    that you can't leave out.
                </p>
                <ul>
                    <li>
                        Keep the order: Bulma's folders as above, with <code>grid</code>,
                        <code>layout</code> and <code>base/skeleton</code> between the components
                        and the helpers, then Buefy. Sort the files in a folder by name. In another
                        order, some styles override the wrong ones.
                    </li>
                    <li>
                        Keep <code>as *</code>. Bulma and Buefy have files with the same name, and
                        Sass stops with an error without it.
                    </li>
                    <li>
                        Colors such as <code>is-primary</code> are part of each component, so they
                        still work.
                    </li>
                    <li>
                        Set your own colors, fonts, sizes and radius on
                        <code>bulma/sass/utilities</code>. Set other variables on the file that
                        defines them, such as <code>$speed-slow</code> on
                        <code>buefy/src/scss/utils/all</code>.
                    </li>
                    <li>
                        The rule at the end of the example colors icons, such as the icon of a field
                        with an error. Add other colors that you use for icons, such as
                        <code>white</code>.
                    </li>
                    <li>
                        Classes that you write yourself need their files too, such as
                        <code>grid/columns</code> for <code>columns</code>,
                        <code>helpers/spacing</code> for <code>mt-4</code>, or
                        <code>components/card</code> for <code>card</code>.
                    </li>
                    <li>
                        Sass doesn't tell you when a file is missing. If a component looks wrong,
                        check its row below first.
                    </li>
                </ul>
                <p>
                    Add these files for each component, and the rows of the components in the last
                    column. Bulma's files are in <code>bulma/sass/</code>, and Buefy's in
                    <code>buefy/src/scss/components/</code>.
                </p>
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Component</th>
                                <th>Bulma</th>
                                <th>Buefy</th>
                                <th>Also add</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="part in sassParts" :key="part.component">
                                <td>{{ part.component }}</td>
                                <td>
                                    <div v-for="file in part.bulma" :key="file">
                                        <code>{{ file }}</code>
                                    </div>
                                </td>
                                <td>
                                    <div v-for="file in part.buefy" :key="file">
                                        <code>{{ file }}</code>
                                    </div>
                                </td>
                                <td>{{ part.needs?.join(', ') }}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <p>
                    We don't recommend tools that remove unused CSS, such as PurgeCSS. Buefy puts
                    many class names together while the app runs, such as those of transitions and
                    colors. These tools don't find them and remove styles that you need.
                </p>
            </div>
            <hr class="is-medium" />
        </section>

        <div class="content">
            <h2 id="available-variables" class="title is-4">Available Variables</h2>
            <p>You can customize these key variables:</p>
            <ul>
                <li>
                    <strong>Colors:</strong> <code>$primary</code>, <code>$link</code>,
                    <code>$info</code>, <code>$success</code>, <code>$warning</code>,
                    <code>$danger</code>
                </li>
                <li>
                    <strong>Typography:</strong> <code>$family-sans-serif</code>,
                    <code>$size-1</code> to <code>$size-7</code>
                </li>
                <li>
                    <strong>Spacing:</strong> <code>$radius</code>, <code>$radius-small</code>,
                    <code>$radius-large</code>, <code>$radius-rounded</code>
                </li>
                <li>
                    <strong>Buefy specific</strong> (set on the <code>buefy/src/scss/buefy</code>
                    <code>@use</code>, not <code>bulma/sass</code>): <code>$speed-slow</code>,
                    <code>$speed-slower</code>
                </li>
            </ul>

            <h2 id="learn-more" class="title is-4 mt-0">Learn More</h2>
            <p>
                For a complete list of Bulma variables, visit the
                <a
                    href="https://bulma.io/documentation/customize/list-of-sass-variables/"
                    target="_blank"
                    rel="noopener">
                    Bulma Sass customization documentation </a
                >.
            </p>
            <p>
                For CSS Variables approach (no compilation required), see the
                <router-link to="/documentation/css-variables">CSS Variables section</router-link>.
            </p>
        </div>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import { BMessage } from 'buefy'

import CodeView from '@/components/CodeView.vue'
import InstallCommand from '@/components/InstallCommand.vue'
import sizes from '@/data/bundleSizes'
import { preformat } from '@/utils'

import {
    importing,
    ownBulma,
    sass,
    sassLegacy,
    packageJsonSetup,
    viteConfig,
    webpackConfig,
} from './usage/customization'
import { sassParts } from './usage/sassParts'
// the package test compiles this file
import partsCode from '../../../../buefy/test-package/src/parts.scss?raw'
import SectionTitle from '@/components/SectionTitle.vue'

export default defineComponent({
    components: {
        SectionTitle,
        BMessage,
        CodeView,
        InstallCommand,
    },
    data() {
        return {
            sass,
            sassLegacy,
            importing,
            ownBulma,
            packageJsonSetup,
            partsCode,
            sizes,
            sassParts,
            viteConfig,
            webpackConfig,
        }
    },
    methods: { preformat },
})
</script>
