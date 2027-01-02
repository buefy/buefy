<template>
    <div>
        <SectionTitle id="installing-buefy" class="title"> Installing Buefy </SectionTitle>

        <b-message type="is-warning" size="is-medium">
            For all installation methods, you need
            <strong><a href="https://vuejs.org" target="_blank">Vue.js</a> version 3.2+</strong>. To
            upgrade an app that uses Vue 2, see
            <router-link to="/documentation/migration">Migrating from Vue 2</router-link>.
        </b-message>

        <b-tabs v-model="activeTab" type="is-boxed">
            <!-- ── Tab 1: NPM ───────────────────────────────────────────── -->
            <b-tab-item label="NPM" icon="npm">
                <p class="subtitle is-spaced">
                    The recommended way — install from the
                    <a href="https://www.npmjs.com/package/buefy" target="_blank">npm registry</a>
                    and bundle with Vite or Webpack.
                </p>

                <SectionTitle id="installation" :level="3" class="title is-4">
                    Installation
                </SectionTitle>
                <InstallCommand code="npm install buefy" version-note />

                <hr />

                <SectionTitle id="latest-or-stable" :level="3" class="title is-4">
                    Latest or stable
                </SectionTitle>
                <div class="content">
                    <p>Buefy has two npm tags for full releases:</p>
                    <ul>
                        <li>
                            <code>latest</code> is the newest release, with the newest features and
                            fixes. <InstallCommand code="npm install buefy" inline /> uses it.
                        </li>
                        <li>
                            <code>stable</code> is the newest release that has proven itself in real
                            apps. The maintainers choose it, so it can be older than
                            <code>latest</code>, or the same version.
                        </li>
                    </ul>
                    <p>
                        Use <code>latest</code> for most projects. Use <code>stable</code> if you
                        prefer to wait until others have tried a release:
                    </p>
                </div>
                <InstallCommand code="npm install buefy@stable --save-exact" />
                <div class="content">
                    <p>
                        The option at the end keeps you on that version. Without it, an update of
                        your packages can move you to a newer release that isn't marked as stable
                        yet. To move to a newer stable release, run the command again.
                    </p>
                </div>

                <hr />

                <SectionTitle id="full-bundle" :level="3" class="title is-4">
                    Full bundle
                </SectionTitle>
                <b-message type="is-success">
                    <div class="content">
                        The full bundle has every component. Its minified files, with gzip:
                        <ul>
                            <li>
                                <strong>script</strong> — <strong>{{ sizes.script }}</strong>
                            </li>
                            <li>
                                <strong>style</strong> — <strong>{{ sizes.styles }}</strong>, with
                                Bulma
                            </li>
                        </ul>
                    </div>
                </b-message>
                <div class="is-flex is-align-items-center is-justify-content-space-between mb-2">
                    <p class="has-text-weight-semibold">main.ts / main.js</p>
                    <StackBlitzEdit :code="stackblitzNpmExample" title="Buefy — Full Bundle" />
                </div>
                <CodeView :code="preformat(importingBundle)" lang="javascript" expanded />

                <hr />

                <SectionTitle id="individual-components" :level="3" class="title is-4">
                    Individual components
                </SectionTitle>
                <p class="content">
                    Register only the components you need. Your bundler then leaves out the script
                    of the others. The stylesheet stays the same.
                </p>

                <p class="has-text-weight-semibold mb-2">Register as Vue plugins (main.ts)</p>
                <CodeView
                    :code="preformat(importingComponentsAsVuePlugins)"
                    lang="javascript"
                    expanded />

                <p class="has-text-weight-semibold mb-2 mt-4">Or import directly inside a SFC</p>
                <div class="is-flex is-align-items-center is-justify-content-space-between mb-2">
                    <span class="is-size-7">App.vue</span>
                    <StackBlitzEdit
                        :code="stackblitzIndividualExample"
                        title="Buefy — Individual Components" />
                </div>
                <CodeView :code="preformat(importingIndividualComponents)" lang="html" expanded />

                <b-message type="is-info" class="mt-4">
                    To include per-component styles, see the
                    <router-link to="/documentation/sass">Customization</router-link> section.
                </b-message>

                <hr />

                <SectionTitle id="typescript" :level="3" class="title is-4">
                    TypeScript
                </SectionTitle>
                <div class="content">
                    <p>
                        Types are included. Each component has a type for its props and events,
                        named after the component, such as <code>BTableProps</code> or
                        <code>BTreeProps</code>:
                    </p>
                </div>
                <CodeView :code="preformat(typescriptProps)" lang="typescript" expanded />

                <p class="has-text-weight-semibold mt-4 mb-2">Global component types</p>
                <div class="content">
                    <p>
                        When you register the full plugin with <code>app.use(Buefy)</code>, you can
                        opt in to template type-checking for all globally registered components by
                        adding <code>buefy/global</code> to <code>types</code> in your
                        <code>tsconfig.json</code>. In many Vite projects, add it to
                        <code>tsconfig.app.json</code> instead, because <code>types</code> in the
                        root <code>tsconfig.json</code> has no effect. If <code>types</code> is
                        already set (for example, <code>"vite/client"</code>), add
                        <code>"buefy/global"</code> to the existing list:
                    </p>
                </div>
                <CodeView :code="preformat(typescriptGlobalTsconfig)" lang="json" expanded />
                <div class="content">
                    <p>
                        In TypeScript 5 and earlier, setting <code>types</code> stops TypeScript
                        from automatically including other <code>@types/*</code> packages unless you
                        list them too. If your config does not already set <code>types</code>, you
                        can add a triple-slash reference in a <code>.d.ts</code> file (such as
                        <code>env.d.ts</code>):
                    </p>
                </div>
                <CodeView :code="preformat(typescriptGlobalReference)" lang="typescript" expanded />
                <div class="content">
                    <p>Or add a type-only import in <code>main.ts</code>:</p>
                </div>
                <CodeView :code="preformat(typescriptGlobalImport)" lang="typescript" expanded />
                <div class="content">
                    <p>
                        This is opt-in so existing builds do not gain new template type errors, and
                        apps that import components individually do not get it. Apps that use the
                        Nuxt module already get component types and do not need this file.
                        <code>BSnackbar</code> and <code>BToast</code> are programmatic-only and are
                        not registered by <code>app.use(Buefy)</code>, so they are omitted. Template
                        prop checking requires Vue 3.4 or later (Vue 3.5 or later in ES module apps
                        using <code>nodenext</code> or <code>node16</code> module resolution).
                    </p>
                </div>
            </b-tab-item>

            <!-- ── Tab 2: CDN ───────────────────────────────────────────── -->
            <b-tab-item label="CDN" icon="web">
                <p class="subtitle is-spaced">
                    No build step required — drop these tags into any HTML file.
                </p>

                <SectionTitle id="cdn-links" :level="3" class="title is-4">
                    CDN links
                </SectionTitle>
                <div class="content">
                    <ul>
                        <li>
                            CSS:
                            <a
                                href="https://unpkg.com/buefy/dist/css/buefy.min.css"
                                target="_blank">
                                https://unpkg.com/buefy/dist/css/buefy.min.css
                            </a>
                        </li>
                        <li>
                            JS (full bundle):
                            <a href="https://unpkg.com/buefy/dist/buefy.min.js" target="_blank">
                                https://unpkg.com/buefy/dist/buefy.min.js
                            </a>
                        </li>
                        <li>
                            JS (individual component example):
                            <a
                                href="https://unpkg.com/buefy/dist/components/collapse"
                                target="_blank">
                                https://unpkg.com/buefy/dist/components/&lt;name&gt;
                            </a>
                        </li>
                    </ul>
                </div>

                <hr />

                <SectionTitle id="cdn-usage-example" :level="3" class="title is-4">
                    Usage example
                </SectionTitle>
                <CodeView :code="preformat(importingCDNHtml)" lang="html" expanded />

                <b-message type="is-warning" class="mt-4">
                    <strong>Note:</strong> CDN usage bypasses the Vue compiler, so
                    <code>&lt;script setup&gt;</code> and SFC syntax are not available. Use the
                    Options API with <code>createApp()</code> as shown above.
                </b-message>
            </b-tab-item>

            <!-- ── Tab 3: GitHub Packages ───────────────────────────────── -->
            <b-tab-item label="GitHub Packages" icon="github">
                <p class="subtitle is-spaced">
                    Install the latest <strong>development release</strong> directly from the
                    <a href="https://github.com/buefy/buefy/pkgs/npm/buefy" target="_blank">
                        GitHub Packages registry
                    </a>
                    to test unreleased features.
                </p>

                <b-message type="is-danger">
                    Dev releases are published from the <strong>main</strong> branch and may be
                    unstable. Do not use in production.
                </b-message>

                <SectionTitle id="step-1-generate-a-pat" :level="3" class="title is-5">
                    Step 1 — Generate a GitHub Personal Access Token
                </SectionTitle>
                <div class="content">
                    <ol>
                        <li>
                            Go to
                            <a href="https://github.com/settings/tokens/new" target="_blank">
                                GitHub → Settings → Developer settings → Personal access tokens </a
                            >.
                        </li>
                        <li>Create a token with the <strong>read:packages</strong> scope.</li>
                        <li>Copy the generated token.</li>
                    </ol>
                </div>

                <SectionTitle id="step-2-configure-npm" :level="3" class="title is-5">
                    Step 2 — Configure npm for the <code>@buefy</code> scope
                </SectionTitle>
                <p class="content">
                    Add the following to your project's <code>.npmrc</code> file (or
                    <code>~/.npmrc</code> for a user-level config), replacing
                    <code>YOUR_GITHUB_PAT</code> with the token you generated:
                </p>
                <CodeView :code="preformat(githubPackagesNpmrc)" lang="ini" expanded />
                <b-message type="is-info">
                    Never commit your PAT to source control. Use an environment variable like
                    <code>${'$'}{GITHUB_TOKEN}</code> in CI, or add <code>.npmrc</code> to
                    <code>.gitignore</code>.
                </b-message>

                <SectionTitle id="step-3-install" :level="3" class="title is-5">
                    Step 3 — Install
                </SectionTitle>
                <InstallCommand :code="githubPackagesInstall" />

                <SectionTitle id="step-4-usage" :level="3" class="title is-5">
                    Step 4 — Usage
                </SectionTitle>
                <CodeView :code="preformat(githubPackagesUsage)" lang="javascript" expanded />
            </b-tab-item>
        </b-tabs>

        <hr />

        <!-- ── Framework tutorials ─────────────────────────────────────── -->
        <SectionTitle id="framework-tutorials" class="title"> Framework tutorials </SectionTitle>
        <p class="subtitle">Step-by-step guides for getting started with popular frameworks</p>

        <b-tabs v-model="frameworkTab" type="is-toggle">
            <!-- Vite + Vue 3 ─────────────────────────────────────────────── -->
            <b-tab-item label="Vite + Vue 3" icon="lightning-bolt">
                <div class="is-flex is-justify-content-flex-end mb-5">
                    <b-button
                        type="is-primary"
                        icon-right="open-in-new"
                        @click="openViteStackBlitz">
                        Try on StackBlitz
                    </b-button>
                </div>

                <div class="media mb-5">
                    <div class="media-left">
                        <span class="tag is-primary is-medium is-rounded">1</span>
                    </div>
                    <div class="media-content">
                        <h3 class="title is-5">Create a new Vite project</h3>
                        <InstallCommand :code="viteCreateProject" />
                        <p class="content">
                            If npm asks to install <code>create-vite</code>, press Enter.
                        </p>
                    </div>
                </div>

                <div class="media mb-5">
                    <div class="media-left">
                        <span class="tag is-primary is-medium is-rounded">2</span>
                    </div>
                    <div class="media-content">
                        <h3 class="title is-5">Install Buefy and icon packs</h3>
                        <InstallCommand :code="tutorialInstallDeps" version-note />
                    </div>
                </div>

                <div class="media mb-5">
                    <div class="media-left">
                        <span class="tag is-primary is-medium is-rounded">3</span>
                    </div>
                    <div class="media-content">
                        <h3 class="title is-5">Configure <code>src/main.ts</code></h3>
                        <CodeView :code="preformat(viteMainTs)" lang="javascript" expanded />
                    </div>
                </div>

                <div class="media mb-5">
                    <div class="media-left">
                        <span class="tag is-primary is-medium is-rounded">4</span>
                    </div>
                    <div class="media-content">
                        <h3 class="title is-5">Use a component in <code>src/App.vue</code></h3>
                        <p class="content">Replace everything in the file with this:</p>
                        <CodeView :code="preformat(firstComponent)" lang="html" expanded />
                    </div>
                </div>

                <div class="media mb-5">
                    <div class="media-left">
                        <span class="tag is-primary is-medium is-rounded">5</span>
                    </div>
                    <div class="media-content">
                        <h3 class="title is-5">Start the dev server</h3>
                        <InstallCommand code="npm run dev" />
                        <b-message type="is-success" class="mt-3">
                            Open
                            <a href="http://localhost:5173" target="_blank">localhost:5173</a>. You
                            see a Buefy button that counts your clicks. To learn what each part of
                            the code does, take the lesson
                            <router-link :to="{ name: 'learn/first-steps/first-component' }"
                                >Your first component</router-link
                            >.
                        </b-message>
                    </div>
                </div>
            </b-tab-item>

            <!-- Nuxt ─────────────────────────────────────────────────────── -->
            <b-tab-item label="Nuxt" icon="alpha-n-circle">
                <div class="is-flex is-justify-content-flex-end mb-5">
                    <b-button
                        type="is-primary"
                        icon-right="open-in-new"
                        @click="openNuxtStackBlitz">
                        Try Nuxt 3 on StackBlitz
                    </b-button>
                </div>

                <div class="content">
                    <p>
                        The official module
                        <a href="https://github.com/buefy/nuxt" target="_blank">@buefy/nuxt</a> sets
                        up Buefy for you. It is a public preview, so its options can still change
                        before version 1.0.
                    </p>
                </div>

                <b-message type="is-info">
                    These steps are for Nuxt 4, which keeps your code in the folder
                    <code>app/</code>. In a Nuxt 3 project, use <code>app.vue</code> instead of
                    <code>app/app.vue</code>. The module needs Nuxt 3.21 or later.
                </b-message>

                <div class="media mb-5">
                    <div class="media-left">
                        <span class="tag is-primary is-medium is-rounded">1</span>
                    </div>
                    <div class="media-content">
                        <h3 class="title is-5">Create a new Nuxt project</h3>
                        <InstallCommand :code="nuxtCreateProject" />
                        <p class="content">
                            Nuxt asks a few questions. Press Enter at each one to take the default.
                        </p>
                    </div>
                </div>

                <div class="media mb-5">
                    <div class="media-left">
                        <span class="tag is-primary is-medium is-rounded">2</span>
                    </div>
                    <div class="media-content">
                        <h3 class="title is-5">Install Buefy, its module and an icon pack</h3>
                        <InstallCommand :code="nuxtInstallDeps" version-note />
                        <p class="content">
                            With pnpm, this can end with <code>ERR_PNPM_IGNORED_BUILDS</code>. The
                            packages are installed, so you can go on.
                        </p>
                    </div>
                </div>

                <div class="media mb-5">
                    <div class="media-left">
                        <span class="tag is-primary is-medium is-rounded">3</span>
                    </div>
                    <div class="media-content">
                        <h3 class="title is-5">Configure <code>nuxt.config.ts</code></h3>
                        <p class="content">
                            Add the module, and the stylesheet of the icon pack. Keep your other
                            settings. The module loads the CSS of Buefy itself.
                        </p>
                        <CodeView :code="preformat(nuxtConfigTs)" lang="javascript" expanded />
                    </div>
                </div>

                <div class="media mb-5">
                    <div class="media-left">
                        <span class="tag is-primary is-medium is-rounded">4</span>
                    </div>
                    <div class="media-content">
                        <h3 class="title is-5">Use a component in <code>app/app.vue</code></h3>
                        <p class="content">Replace everything in the file with this:</p>
                        <CodeView :code="preformat(firstComponent)" lang="html" expanded />
                    </div>
                </div>

                <div class="media mb-5">
                    <div class="media-left">
                        <span class="tag is-primary is-medium is-rounded">5</span>
                    </div>
                    <div class="media-content">
                        <h3 class="title is-5">Start the dev server</h3>
                        <InstallCommand code="npm run dev" />
                        <b-message type="is-success" class="mt-3">
                            Open
                            <a href="http://localhost:3000" target="_blank">localhost:3000</a>. You
                            see a Buefy button that counts your clicks.
                        </b-message>
                    </div>
                </div>

                <div class="content">
                    <p>
                        All components of Buefy now work in every page without imports, and so do
                        <code>useToast()</code>, <code>useDialog()</code> and the others that open
                        something from code. Components that you don't use stay out of the
                        JavaScript of your app.
                    </p>
                    <ul>
                        <li>
                            <router-link to="/documentation/better-defaults#nuxt"
                                >Set the options of Buefy</router-link
                            >
                            in <code>nuxt.config.ts</code> and <code>app.config.ts</code>.
                        </li>
                        <li>
                            <a href="https://github.com/buefy/nuxt#readme" target="_blank"
                                >Read about the module</a
                            >: your own Sass, themes, and what needs care when a server renders your
                            pages.
                        </li>
                        <li>
                            <a
                                href="https://github.com/buefy/nuxt/blob/main/MIGRATION.md"
                                target="_blank"
                                >Move an app to the module</a
                            >
                            that adds Buefy with its own plugin, or with <code>nuxt-buefy</code>.
                        </li>
                    </ul>
                </div>
            </b-tab-item>
        </b-tabs>

        <hr />

        <!-- ── Icons setup ──────────────────────────────────────────────── -->
        <SectionTitle id="icons" class="title"> Icons </SectionTitle>
        <p class="subtitle">
            Several components use icons. Add one of these CDN links to your
            <code>&lt;head&gt;</code>:
        </p>
        <CodeView title="Material Design Icons (default)" :code="materialIcons" expanded />
        <CodeView title="Font Awesome 6" :code="fontAwesome6" expanded />
        <div class="content">
            <blockquote>
                <p>
                    Buefy does not bundle any icon pack — import it however you prefer (NPM, CDN,
                    etc.).
                </p>
                <p>
                    If you use Font Awesome 6, update your
                    <router-link to="/documentation/constructor-options"
                        >constructor options</router-link
                    >
                    to set <code>defaultIconPack: 'fas'</code>.
                </p>
            </blockquote>
        </div>

        <hr />

        <!-- ── Next steps ───────────────────────────────────────────────── -->
        <SectionTitle id="next-steps" class="title"> Next steps </SectionTitle>
        <div class="columns">
            <div class="column">
                <div class="card">
                    <div class="card-content">
                        <h3 class="title is-5">
                            <b-icon icon="view-dashboard" type="is-primary" />
                            Browse components
                        </h3>
                        <p class="content">
                            Explore all available UI components with live demos and API
                            documentation.
                        </p>
                    </div>
                    <footer class="card-footer">
                        <router-link to="/documentation" class="card-footer-item">
                            View all components
                        </router-link>
                    </footer>
                </div>
            </div>
            <div class="column">
                <div class="card">
                    <div class="card-content">
                        <h3 class="title is-5">
                            <b-icon icon="palette" type="is-info" />
                            Customization
                        </h3>
                        <p class="content">
                            Customize colors, sizes, and more with Sass variables or CSS custom
                            properties.
                        </p>
                    </div>
                    <footer class="card-footer">
                        <router-link to="/documentation/sass" class="card-footer-item">
                            With Sass
                        </router-link>
                        <router-link to="/documentation/css-variables" class="card-footer-item">
                            CSS Variables
                        </router-link>
                    </footer>
                </div>
            </div>
            <div class="column">
                <div class="card">
                    <div class="card-content">
                        <h3 class="title is-5">
                            <b-icon icon="cog" type="is-warning" />
                            Global options
                        </h3>
                        <p class="content">
                            Configure default icon packs, sizes, and other global Buefy settings.
                        </p>
                    </div>
                    <footer class="card-footer">
                        <router-link
                            to="/documentation/constructor-options"
                            class="card-footer-item">
                            Constructor options
                        </router-link>
                    </footer>
                </div>
            </div>
        </div>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import { BButton, BIcon, BMessage, BTabs, BTabItem } from 'buefy'
import sdk from '@stackblitz/sdk'

import CodeView from '@/components/CodeView.vue'
import InstallCommand from '@/components/InstallCommand.vue'
import SectionTitle from '@/components/SectionTitle.vue'
import StackBlitzEdit from '@/components/StackBlitzEdit.vue'
import { preformat } from '@/utils'
import sizes from '@/data/bundleSizes'
import { createCustomNuxtProject, createCustomVueProject } from '@/utils/stackBlitz'

import {
    firstComponent,
    fontAwesome6,
    githubPackagesInstall,
    githubPackagesNpmrc,
    githubPackagesUsage,
    typescriptGlobalImport,
    typescriptGlobalReference,
    typescriptGlobalTsconfig,
    typescriptProps,
    importingBundle,
    importingCDNHtml,
    importingComponentsAsVuePlugins,
    importingIndividualComponents,
    materialIcons,
    nuxtConfigTs,
    nuxtCreateProject,
    nuxtInstallDeps,
    stackblitzIndividualExample,
    stackblitzNpmExample,
    viteCreateProject,
    tutorialInstallDeps,
    viteMainTs,
} from './usage/start'

export default defineComponent({
    components: {
        BButton,
        BIcon,
        BMessage,
        BTabs,
        BTabItem,
        CodeView,
        InstallCommand,
        SectionTitle,
        StackBlitzEdit,
    },
    data() {
        return {
            activeTab: 0,
            frameworkTab: 0,
            sizes,
            importingBundle,
            importingComponentsAsVuePlugins,
            importingIndividualComponents,
            importingCDNHtml,
            githubPackagesNpmrc,
            githubPackagesInstall,
            githubPackagesUsage,
            typescriptGlobalImport,
            typescriptGlobalReference,
            typescriptGlobalTsconfig,
            typescriptProps,
            materialIcons,
            fontAwesome6,
            stackblitzNpmExample,
            stackblitzIndividualExample,
            viteCreateProject,
            tutorialInstallDeps,
            viteMainTs,
            firstComponent,
            nuxtCreateProject,
            nuxtInstallDeps,
            nuxtConfigTs,
        }
    },
    methods: {
        preformat,
        openViteStackBlitz() {
            const project = createCustomVueProject(stackblitzNpmExample, 'Buefy — Vite + Vue 3')
            sdk.openProject(project, { openFile: 'src/App.vue', newWindow: true })
        },
        openNuxtStackBlitz() {
            const project = createCustomNuxtProject('Buefy — Nuxt 3')
            sdk.openProject(project, { openFile: 'app.vue', newWindow: true })
        },
    },
})
</script>

<style scoped>
/* A file name has a background, which would cover the line above it when the text wraps. */
h3:has(code),
.message:has(code) {
    line-height: 1.8;
}
</style>
