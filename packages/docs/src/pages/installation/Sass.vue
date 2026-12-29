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
import { preformat } from '@/utils'

import {
    importing,
    sass,
    sassLegacy,
    packageJsonSetup,
    viteConfig,
    webpackConfig,
} from './usage/customization'

export default defineComponent({
    components: {
        BMessage,
        CodeView,
        InstallCommand,
    },
    data() {
        return {
            sass,
            sassLegacy,
            importing,
            packageJsonSetup,
            viteConfig,
            webpackConfig,
        }
    },
    methods: { preformat },
})
</script>
