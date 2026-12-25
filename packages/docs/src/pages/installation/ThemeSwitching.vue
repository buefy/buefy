<template>
    <div>
        <div class="content">
            <p>
                Buefy takes its colors from Bulma, and Bulma has a light and a dark theme. This
                guide shows how to let your users choose between them, how to add themes of your
                own, and how to use the theme in your own code. It uses the
                <router-link to="/documentation/themeswitcher">Theme Switcher</router-link>
                component. That page lists all its variants and options.
            </p>
            <b-message type="is-info">
                The examples control this website: your choice here is remembered as its theme, like
                in the navbar.
            </b-message>
        </div>

        <section>
            <h2 id="how-bulma-themes-work" class="title is-4">
                <router-link to="#how-bulma-themes-work"> # </router-link>
                How Bulma themes work
            </h2>
            <div class="content">
                <p>
                    A theme is a set of CSS variables, such as
                    <code>--bulma-scheme-main</code> for the background of the page and
                    <code>--bulma-text</code> for the text. Bulma's and Buefy's components take
                    their colors from these variables, so another set changes the whole page.
                </p>
                <p>
                    The <code>data-theme</code> attribute of <code>&lt;html&gt;</code> decides which
                    theme is used:
                </p>
            </div>
            <CodeView :code="preformat(dataTheme)" lang="html" expanded />
            <div class="content">
                <p>
                    Without the attribute, Bulma uses the CSS media query
                    <code>prefers-color-scheme</code>, which tells whether the user's system is set
                    to light or dark. The page then changes together with the system.
                </p>
                <p>
                    So a Buefy app is already dark on a dark system, without any code. You only need
                    a switcher to let users choose something else.
                </p>
            </div>
            <hr class="is-medium" />
        </section>

        <section>
            <h2 id="add-the-switcher" class="title is-4">
                <router-link to="#add-the-switcher"> # </router-link>
                Add the switcher
            </h2>
            <div class="content">
                <p>
                    Put a <code>b-theme-switcher</code> where it is always visible, for example in
                    your navbar or footer. It needs no props and no other code.
                </p>
            </div>
            <CodeView :code="preformat(addSwitcher)" lang="html" expanded />
            <div class="content">
                <p>It offers the light theme, the dark theme and the system theme, and it:</p>
                <ul>
                    <li>
                        sets <code>data-theme</code> on <code>&lt;html&gt;</code> to
                        <code>light</code> or <code>dark</code>, and removes the attribute for the
                        system theme
                    </li>
                    <li>
                        saves the choice in <code>localStorage</code> under the key
                        <code>theme</code>, and removes the key for the system theme
                    </li>
                    <li>applies the saved choice again on the next visit</li>
                    <li>stays in sync with every other switcher on the page</li>
                </ul>
                <p>
                    It can also look like a dropdown, a row of buttons, radio buttons, a toggle or a
                    single button, and it can show your own icons and labels. See the
                    <router-link to="/documentation/themeswitcher">Theme Switcher</router-link>
                    page.
                </p>
            </div>
            <hr class="is-medium" />
        </section>

        <Example :component="ExThemeNavbar" :code="ExThemeNavbarCode" title="In a navbar">
            <p>
                Put the switcher in a plain <code>div</code> with the class
                <code>navbar-item</code>. A <code>b-navbar-item</code> closes the mobile menu when a
                button inside it is clicked. At the end of the navbar, set <code>position</code> so
                that the menu of the dropdown opens towards the middle of the page.
            </p>
        </Example>

        <section>
            <h2 id="your-own-themes" class="title is-4">
                <router-link to="#your-own-themes"> # </router-link>
                Your own themes
            </h2>
            <div class="content">
                <p>
                    Buefy doesn't include any themes besides Bulma's two. For ready-made ones, see
                    <router-link to="/documentation/change-the-look#ready-made-looks"
                        >Change the Look</router-link
                    >. A theme of your own is a name and a set of values for Bulma's variables. The
                    examples are Ocean and Night, the two themes of this website.
                </p>
                <p>
                    With <router-link to="/documentation/sass">Sass</router-link>, start from
                    Bulma's <code>light-theme</code> or <code>dark-theme</code> and then set the
                    variables that you want to change. Don't leave the first step out: on a dark
                    system, the colors that you don't set would come from Bulma's dark theme. Load
                    this after Bulma and Buefy.
                </p>
            </div>
            <CodeView :code="preformat(themeSass)" lang="scss" expanded />
            <div class="content">
                <p>
                    Without Sass, set the same variables yourself, after Buefy's stylesheet. These
                    are all the ones that differ between Bulma's light and dark themes:
                </p>
            </div>
            <CodeView :code="preformat(themeCss)" lang="css" />
            <div class="content">
                <p>
                    Then add the names to <code>themes</code>. A theme without a label is shown by
                    its name.
                </p>
            </div>
            <CodeView :code="preformat(listThemes)" lang="html" expanded />
            <div class="content">
                <p>
                    Try it in the navbar of this website, or in the
                    <router-link to="/documentation/themeswitcher#your-own-themes"
                        >example</router-link
                    >
                    on the Theme Switcher page. To list your themes once for every switcher of your
                    app, with their labels and icons, set
                    <code>defaultThemeSwitcherThemes</code> in the
                    <router-link to="/documentation/themeswitcher#icons-of-another-pack"
                        >constructor options</router-link
                    >.
                </p>
            </div>
            <hr class="is-medium" />
        </section>

        <section>
            <h2 id="avoid-a-flash-of-the-wrong-theme" class="title is-4">
                <router-link to="#avoid-a-flash-of-the-wrong-theme"> # </router-link>
                Avoid a flash of the wrong theme
            </h2>
            <div class="content">
                <p>
                    The switcher can only apply the saved choice once Vue has loaded. Until then,
                    the page shows the theme of the system. Add this script to the
                    <code>&lt;head&gt;</code> of your page to apply the choice before anything is
                    shown. It must be a plain inline script: no <code>defer</code>, no
                    <code>async</code> and no <code>type="module"</code>.
                </p>
            </div>
            <CodeView :code="preformat(headScript)" lang="html" expanded />
            <div class="content">
                <p>
                    List the names of your themes, and use your own key if you set
                    <code>storage-key</code>. With a strict Content Security Policy, inline scripts
                    need a nonce or a hash.
                </p>
            </div>
            <hr class="is-medium" />
        </section>

        <section>
            <h2 id="your-own-css" class="title is-4">
                <router-link to="#your-own-css"> # </router-link>
                Your own CSS
            </h2>
            <div class="content">
                <p>
                    Use Bulma's variables for your own colors, and they change with the theme. For
                    anything else, a rule for <code>[data-theme="dark"]</code> alone is not enough:
                    it doesn't apply while the page follows a dark system. Add a rule for that case
                    too, and for each dark theme of your own.
                </p>
            </div>
            <CodeView :code="preformat(ownCss)" lang="css" expanded />
            <hr class="is-medium" />
        </section>

        <Example
            :component="ExThemeIsDark"
            :code="ExThemeIsDarkCode"
            title="Read the theme in your code"
            vertical>
            <p>
                Use <code>v-model</code> to read the choice, or to change it from your code. The
                <code>change</code> event tells you when the user picks a theme. See
                <router-link to="/documentation/themeswitcher#with-v-model"
                    >With v-model</router-link
                >
                for how it works together with the saved choice.
            </p>
            <p>
                The choice can be <code>system</code>, which doesn't tell you what the page looks
                like. If you need that in JavaScript, for example to pass colors to a chart, read
                Bulma's <code>--bulma-scheme-brightness</code> variable. It is <code>dark</code> in
                Bulma's dark theme and in every theme that starts from it, so it also works for your
                own themes. The function below keeps a ref up to date, with or without a switcher on
                the page.
            </p>
        </Example>

        <section>
            <h2 id="switch-without-a-fade" class="title is-4">
                <router-link to="#switch-without-a-fade"> # </router-link>
                Switch without a fade
            </h2>
            <div class="content">
                <p>
                    Elements with a CSS transition on their colors fade to the new theme, each at
                    its own speed. To change everything at once, turn transitions off while the
                    theme changes. <code>update:modelValue</code> is emitted on every change of the
                    theme, also when another switcher was used, so one switcher that is always on
                    the page is enough.
                </p>
            </div>
            <CodeView :code="preformat(noFade)" lang="html" expanded />
            <hr class="is-medium" />
        </section>

        <Example
            :component="ExThemeControl"
            :code="ExThemeControlCode"
            title="Your own control"
            vertical>
            <p>
                If no variant fits, put your own control in the default slot. It gets the current
                choice as <code>theme</code>, the list of <code>themes</code> with their labels, and
                <code>setTheme</code> to call with the name of the picked theme. Saving, restoring
                and syncing still work, so you don't need to touch <code>data-theme</code> or
                <code>localStorage</code> yourself. This button goes through all themes, one per
                click.
            </p>
        </Example>

        <section>
            <h2 id="server-side-rendering-and-nuxt" class="title is-4">
                <router-link to="#server-side-rendering-and-nuxt"> # </router-link>
                Server-side rendering and Nuxt
            </h2>
            <div class="content">
                <p>
                    The switcher renders on a server, and it doesn't cause a hydration mismatch: it
                    reads <code>localStorage</code> only after it is mounted. But the server can't
                    read <code>localStorage</code>, so its HTML has no <code>data-theme</code>, and
                    the switcher shows the system theme (or the value of <code>v-model</code>) until
                    the page is hydrated. The script from
                    <router-link to="#avoid-a-flash-of-the-wrong-theme"
                        >Avoid a flash of the wrong theme</router-link
                    >
                    still sets the theme of the page in time. In Nuxt, add it in
                    <code>nuxt.config.ts</code>:
                </p>
            </div>
            <CodeView :code="preformat(nuxtConfig)" lang="typescript" expanded />
            <div class="content">
                <p>
                    If the server should render the right theme itself, it has to know the choice.
                    Keep it in a cookie instead: turn the storage of the switcher off with an empty
                    <code>storage-key</code>, bind the cookie with <code>v-model</code>, and render
                    <code>data-theme</code> from it. Then you don't need the script. Do this for
                    every switcher of your app, with the same cookie.
                </p>
            </div>
            <CodeView :code="preformat(nuxtCookie)" lang="html" expanded />
            <div class="content">
                <p>
                    See <router-link to="/documentation/start">Start</router-link> for how to add
                    Buefy to a Nuxt project.
                </p>
            </div>
        </section>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BMessage } from 'buefy'

import { preformat, shallowFields } from '@/utils'
import CodeView from '@/components/CodeView.vue'
import Example from '@/components/Example.vue'

import {
    addSwitcher,
    dataTheme,
    headScript,
    listThemes,
    noFade,
    nuxtConfig,
    nuxtCookie,
    ownCss,
    themeCss,
    themeSass,
} from './usage/themeSwitching'

import ExThemeNavbar from './examples/ExThemeNavbar.vue'
import ExThemeNavbarCode from './examples/ExThemeNavbar.vue?raw'

import ExThemeIsDark from './examples/ExThemeIsDark.vue'
import ExThemeIsDarkCode from './examples/ExThemeIsDark.vue?raw'

import ExThemeControl from './examples/ExThemeControl.vue'
import ExThemeControlCode from './examples/ExThemeControl.vue?raw'

export default defineComponent({
    components: { BMessage, CodeView, Example },
    data() {
        return {
            addSwitcher,
            dataTheme,
            headScript,
            listThemes,
            noFade,
            nuxtConfig,
            nuxtCookie,
            ownCss,
            themeCss,
            themeSass,
            ...shallowFields({ ExThemeNavbar, ExThemeIsDark, ExThemeControl }),
            ExThemeNavbarCode,
            ExThemeIsDarkCode,
            ExThemeControlCode,
        }
    },
    methods: { preformat },
})
</script>
