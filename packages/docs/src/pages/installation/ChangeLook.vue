<template>
    <div>
        <div class="content">
            <p>
                Buefy takes its colors, corners, fonts and shadows from Bulma's variables. Change
                the variables, and Buefy looks different. There are several ways to do it. This page
                helps you choose one.
            </p>
        </div>

        <section>
            <SectionTitle id="which-way-to-choose" class="title is-4">
                Which way to choose
            </SectionTitle>
            <div class="content">
                <table>
                    <thead>
                        <tr>
                            <th>You want to</th>
                            <th>Use</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Change a color, the corners or the font</td>
                            <td>
                                A few CSS variables, as in the
                                <router-link to="#example">example</router-link>. You don't need
                                Sass.
                            </td>
                        </tr>
                        <tr>
                            <td>
                                Change your colors once, and let Bulma calculate the shades and the
                                text colors
                            </td>
                            <td>
                                <router-link to="/documentation/sass">Sass variables</router-link>.
                                You need Sass in your build.
                            </td>
                        </tr>
                        <tr>
                            <td>Try colors on a sample website first</td>
                            <td>
                                A palette from
                                <router-link to="#realtime-colors">Realtime Colors</router-link>.
                                You need Sass in your build.
                            </td>
                        </tr>
                        <tr>
                            <td>Change the look while the app runs</td>
                            <td>
                                <router-link to="#while-the-app-runs">CSS variables</router-link>
                                from JavaScript
                            </td>
                        </tr>
                        <tr>
                            <td>Offer light and dark mode</td>
                            <td>
                                The
                                <router-link to="#light-and-dark-mode">Theme Switcher</router-link>
                            </td>
                        </tr>
                        <tr>
                            <td>Get a different look without choosing the values yourself</td>
                            <td>
                                A
                                <router-link to="#ready-made-looks">ready-made look</router-link>
                                from <code>@buefy/themes</code>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="example" class="title is-4"> Example: your own look </SectionTitle>
            <div class="content">
                <p>The same form, first with Buefy's stylesheet only, then with the CSS below:</p>
            </div>
            <div class="columns">
                <figure class="column">
                    <img
                        :src="lookBefore"
                        width="420"
                        height="376"
                        alt="A form with Buefy's default look: turquoise buttons and rounded corners" />
                    <figcaption class="has-text-centered">Before</figcaption>
                </figure>
                <figure class="column">
                    <img
                        :src="lookAfter"
                        width="420"
                        height="376"
                        alt="The same form with violet buttons, square corners and a serif font" />
                    <figcaption class="has-text-centered">After</figcaption>
                </figure>
            </div>
            <CodeView :code="preformat(exampleLook)" lang="css" expanded />
            <div class="content">
                <ul>
                    <li>
                        The order matters. Import this file after
                        <code>buefy/dist/css/buefy.css</code>.
                    </li>
                    <li>
                        With CSS variables, Bulma doesn't choose a new text color for you. If your
                        color is dark, set <code>--bulma-primary-invert-l</code> to
                        <code>100%</code> for white text.
                    </li>
                    <li>
                        Check the contrast in light and in dark mode. An outlined button uses your
                        color for its text, on a white or a dark background. The violet of this
                        example is too dark for outlined buttons in dark mode (3.8:1), so set a
                        lighter one there if you use them.
                    </li>
                </ul>
                <p>
                    For all the variables, and a tool to try colors, see
                    <router-link to="/documentation/css-variables">CSS Variables</router-link>. The
                    pages of most components list their variables.
                </p>
            </div>
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="realtime-colors" class="title is-4">
                A palette from Realtime Colors
            </SectionTitle>
            <div class="content">
                <p>
                    <a
                        href="https://www.realtimecolors.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        >Realtime Colors</a
                    >
                    is a free website that shows your colors on a sample page. To use them in Buefy:
                </p>
                <ol>
                    <li>Choose your colors there, and open <strong>Export</strong>.</li>
                    <li>
                        On the <strong>Custom Code</strong> tab, replace the text in the field with
                        the template below.
                    </li>
                    <li>
                        Copy the result into your Sass file. It replaces the two
                        <code>@use</code> rules from the
                        <router-link to="/documentation/sass">Sass page</router-link>.
                    </li>
                </ol>
            </div>
            <CodeView :code="preformat(realtimeColors)" lang="scss" expanded />
            <div class="content mt-4">
                <ul>
                    <li>
                        Primary and secondary become <code>is-primary</code> and
                        <code>is-secondary</code>. The accent color is for links and
                        <code>is-link</code>.
                    </li>
                    <li>
                        Text and background have a light and a dark version. The other colors are
                        the same in both, as they are on the sample page when you copy them.
                    </li>
                    <li>
                        Inputs, buttons without a color, and borders keep the shades of Bulma, so
                        they don't take on your background color.
                    </li>
                    <li>
                        Check the contrast in both modes. Outlined buttons use your color for their
                        text, so a light color is hard to read on a light page, and a dark one on a
                        dark page.
                    </li>
                </ul>
            </div>
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="while-the-app-runs" class="title is-4">
                While the app runs
            </SectionTitle>
            <div class="content">
                <p>
                    CSS variables work in the browser, so your code can change them at any time.
                    Sass variables can't do this: they are fixed when you build the app.
                </p>
            </div>
            <CodeView :code="preformat(setAtRuntime)" lang="javascript" expanded />
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="light-and-dark-mode" class="title is-4">
                Light and dark mode
            </SectionTitle>
            <div class="content">
                <p>
                    Buefy is already dark on a system that uses dark mode. To let your users choose,
                    add a <code>b-theme-switcher</code>. See
                    <router-link to="/documentation/theme-switching">Theme Switching</router-link>,
                    which also shows how to add themes of your own.
                </p>
            </div>
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="borders-of-fields" class="title is-4">
                Borders of fields
            </SectionTitle>
            <div class="content">
                <p>
                    Inputs, selects and radios have a stronger border than other parts, with a
                    contrast of 3:1 in light and in dark mode, so that everyone can see where to
                    type. Pickers, autocompletes, tag inputs and number inputs have the same border.
                    Before Buefy 3.6, it was as light as the other borders. To get that look back,
                    set one variable:
                </p>
            </div>
            <CodeView :code="preformat(lightFieldBorders)" lang="css" expanded />
            <div class="content mt-4">
                <p>Or, with Sass:</p>
            </div>
            <CodeView :code="preformat(lightFieldBordersSass)" lang="scss" expanded />
            <div class="content mt-4">
                <ul>
                    <li>
                        The value is a number without a unit: <code>0.5</code>, not
                        <code>50%</code>. Below 1, the contrast is less than 3:1, and higher numbers
                        are stronger. You can also set the CSS variable on a part of the page.
                    </li>
                    <li>
                        The border follows the lightness of your page,
                        <code>--bulma-scheme-main-l</code>, and keeps its contrast there. On a page
                        with a middle tone, don't use numbers between 0 and 1: the border can get
                        the color of the page.
                    </li>
                    <li>
                        If you set <code>--bulma-border-l</code>, fields follow it only if your
                        border is stronger than theirs. A lighter one changes the other parts only.
                    </li>
                    <li>
                        Fields and radios with a type, such as <code>is-warning</code>, get a darker
                        or lighter border in the same color where it would be hard to see. This also
                        works for your own colors. Only the border changes, and only in browsers
                        that can calculate with colors: Chrome 122, Firefox 135, Safari 18 and
                        later. Others show the usual color.
                    </li>
                    <li>
                        Radios without a type have the primary color when they are checked or the
                        pointer is on them, so their border changes in the same way.
                    </li>
                    <li>
                        <code>is-white</code>, <code>is-light</code>, <code>is-black</code> and
                        <code>is-dark</code> fields keep their border, because they are for a
                        background of another color. Radios don't: the border of a checked
                        <code>is-white</code> or <code>is-light</code> radio is gray on a light
                        page.
                    </li>
                    <li>
                        The values of Bulma's Sass variables <code>$input-border-l</code> and
                        <code>$input-border-color</code> stay as you set them.
                    </li>
                    <li>
                        With a colorful <code>--bulma-scheme-s</code>, check the contrast. The Ocean
                        and Night themes of this website need 1.3 and 1.4 to reach 3:1.
                    </li>
                </ul>
            </div>
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="reduced-motion" class="title is-4">Reduced motion</SectionTitle>
            <div class="content">
                <p>
                    Some people get dizzy or distracted by things that move, and ask their system
                    for less motion. For them, overlays, menus, notices and slides of Buefy appear
                    and disappear at once, and colors change without a fade. Events such as
                    <code>after-leave</code> stay the same. Spinners still turn, because they show
                    that something is working, and a carousel with <code>autoplay</code> still
                    changes its slides.
                </p>
                <p>
                    Buefy sets four CSS variables of Bulma for it. If you set them yourself, or use
                    animations of your own, also think of these users. To get the motion back for
                    everyone, set the variables again after Buefy's stylesheet:
                </p>
            </div>
            <CodeView :code="preformat(keepMotion)" lang="css" expanded />
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="high-contrast" class="title is-4">High contrast</SectionTitle>
            <div class="content">
                <p>
                    Contrast themes of Windows replace the colors of a page with a few colors that
                    the user chose, and remove shadows and gradients. Buefy then gives buttons,
                    boxes and other parts an edge, and shows what is chosen or focused in the colors
                    of the system. Your own colors have no effect there. Other CSS variables, such
                    as the width of the outline, still do.
                </p>
                <p>
                    If you show something only by a background or a shadow of your own, add a border
                    or a system color for it in <code>@media (forced-colors: active)</code>. Inside
                    a chosen part, such as a selected table row, text keeps a color from your own
                    styles and can be hard to read. Set it to <code>inherit</code> there.
                </p>
            </div>
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="ready-made-looks" class="title is-4">Ready-made looks</SectionTitle>
            <div class="content">
                <p>
                    <a
                        href="https://github.com/buefy/themes"
                        target="_blank"
                        rel="noopener noreferrer"
                        >@buefy/themes</a
                    >
                    is a separate package with three looks. They are only CSS, and you don't change
                    your components. This section is about version 0.1.0, which needs Buefy 3.1.0 or
                    later.
                </p>
                <ul>
                    <li>
                        <code>elevated</code> keeps your colors and corners. It has softer shadows,
                        a clearer focus ring and calmer motion.
                    </li>
                    <li>
                        <code>fluent</code> has a blue primary color, a gray page background, the
                        fonts of the system and smaller corners. It is inspired by Microsoft's
                        Fluent design.
                    </li>
                    <li>
                        <code>glass</code> keeps your colors. It has rounder corners, and dropdowns,
                        modal cards, snackbars and toasts without a color look like frosted glass.
                        Add the class <code>is-glass</code> to a navbar for the same effect.
                    </li>
                </ul>
            </div>
            <InstallCommand :code="installThemes" />
            <div class="content mt-4">
                <p>To use one look in the whole app, import it:</p>
            </div>
            <CodeView :code="preformat(oneTheme)" lang="javascript" expanded />
            <div class="content mt-4">
                <p>
                    To change between looks while the app runs, import all of them. Nothing changes
                    until you set <code>data-buefy-theme</code> on <code>&lt;html&gt;</code>:
                </p>
            </div>
            <CodeView :code="preformat(allThemes)" lang="javascript" expanded />
            <CodeView :code="preformat(chooseTheme)" lang="html" expanded />

            <SectionTitle id="with-the-theme-switcher" :level="3" class="title is-5 mt-5">
                With the Theme Switcher
            </SectionTitle>
            <div class="content">
                <p>
                    The look and light or dark mode are two separate choices.
                    <code>data-buefy-theme</code> sets the look, and the Theme Switcher sets
                    <code>data-theme</code>. Every look has a light and a dark version. With the
                    import of all looks above, this component offers both choices:
                </p>
            </div>
            <CodeView :code="preformat(withSwitcher)" lang="html" expanded />
            <div class="content mt-4">
                <p>
                    The Theme Switcher saves its choice. The look is not saved in this example. The
                    code is for an app that runs in the browser only.
                </p>
                <p>Limits of version 0.1.0:</p>
                <ul>
                    <li>
                        <code>fluent</code> keeps its own colors and corners: the
                        <code>:root</code> variables of the example above don't change them.
                        <code>glass</code> keeps its own corners.
                    </li>
                    <li>
                        Use the looks with the light, dark and system themes. They don't know
                        <router-link to="/documentation/theme-switching#your-own-themes"
                            >themes of your own</router-link
                        >. With <code>glass</code> and <code>fluent</code>, parts of such a theme
                        follow the light or dark mode of the system instead, and text can become
                        unreadable.
                    </li>
                </ul>
            </div>
        </section>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import CodeView from '@/components/CodeView.vue'
import InstallCommand from '@/components/InstallCommand.vue'
import SectionTitle from '@/components/SectionTitle.vue'
import { preformat } from '@/utils'

import lookAfter from '@/assets/theming/look-after.png'
import lookBefore from '@/assets/theming/look-before.png'

import {
    allThemes,
    chooseTheme,
    exampleLook,
    installThemes,
    keepMotion,
    lightFieldBorders,
    lightFieldBordersSass,
    oneTheme,
    setAtRuntime,
    withSwitcher,
} from './usage/changeLook'
// the package test compiles this file
import realtimeColors from '../../../../buefy/test-package/src/realtime-colors.txt?raw'

export default defineComponent({
    components: { CodeView, InstallCommand, SectionTitle },
    data() {
        return {
            allThemes,
            chooseTheme,
            exampleLook,
            installThemes,
            keepMotion,
            lightFieldBorders,
            lightFieldBordersSass,
            lookAfter,
            lookBefore,
            oneTheme,
            realtimeColors,
            setAtRuntime,
            withSwitcher,
        }
    },
    methods: { preformat },
})
</script>

<style scoped>
/* Without a line, only a small difference in color would show that these are links */
td a {
    text-decoration: underline;
}

figure img {
    display: block;
    height: auto;
    margin: 0 auto;
}
</style>
