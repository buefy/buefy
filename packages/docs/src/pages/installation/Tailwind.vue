<template>
    <div>
        <div class="content">
            <p>
                An app can use Buefy and
                <a href="https://tailwindcss.com" target="_blank" rel="noopener">Tailwind CSS</a> 4
                on the same page. Buefy's components keep the look of Bulma, and you can use the
                utilities of Tailwind for your own markup and to change a component.
            </p>
        </div>

        <section>
            <SectionTitle id="setup" class="title is-4">Set it up</SectionTitle>
            <div class="content">
                <p>
                    Install Tailwind 4
                    <a
                        href="https://tailwindcss.com/docs/installation"
                        target="_blank"
                        rel="noopener"
                        >as its docs explain</a
                    >. Then load both in one CSS file:
                </p>
            </div>
            <CodeView :code="preformat(mainCss)" lang="css" expanded />
            <CodeView :code="preformat(mainJs)" lang="javascript" expanded />
            <div class="content mt-4">
                <ul>
                    <li>
                        <code>buefy-no-reset-no-spacing.min.css</code> has Buefy and Bulma, without
                        Bulma's reset and without its spacing helpers, such as <code>mt-4</code>.
                        Tailwind has both. With gzip, the file is
                        {{ bundleSizes.stylesForTailwind }}.
                    </li>
                    <li>
                        A
                        <a
                            href="https://developer.mozilla.org/en-US/docs/Web/CSS/@layer"
                            target="_blank"
                            rel="noopener"
                            >layer</a
                        >
                        is a named group of styles, and a later layer wins over the ones before it.
                        Keep the line with their order at the top. Then utilities win over Buefy,
                        and Buefy wins over Tailwind's reset.
                    </li>
                    <li>
                        Don't load <code>buefy.css</code> as well. Styles outside of a layer win
                        over all layers, so the utilities would no longer change a component.
                    </li>
                </ul>
            </div>
            <CodeView :code="preformat(example)" lang="html" expanded />
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="who-wins" class="title is-4">Who wins</SectionTitle>
            <div class="content">
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Both set</th>
                                <th>Winner</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td>
                                    A style of a component, such as the padding of a button, and a
                                    utility on the same element
                                </td>
                                <td>Tailwind</td>
                            </tr>
                            <tr>
                                <td>
                                    A helper of Bulma, such as <code>has-text-danger</code> or
                                    <code>is-hidden</code>, and a utility
                                </td>
                                <td>Bulma, <router-link to="#important">always</router-link></td>
                            </tr>
                            <tr>
                                <td>
                                    The look of plain elements, such as links, <code>code</code> and
                                    the font of the page
                                </td>
                                <td>Bulma. Tailwind's reset is in a lower layer</td>
                            </tr>
                            <tr>
                                <td>Spacing, such as <code>p-6</code></td>
                                <td>Tailwind. Bulma's helpers are not in the file</td>
                            </tr>
                            <tr>
                                <td>Your own CSS outside of a layer, and one of the two</td>
                                <td>Your CSS, except over styles with <code>!important</code></td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <p>
                    A utility changes only the element that gets the class. For most components,
                    that is the outer one. For the parts inside, use
                    <router-link to="/documentation/css-variables">CSS variables</router-link>.
                </p>
            </div>
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="important" class="title is-4">
                Bulma's helpers beat utilities
            </SectionTitle>
            <div class="content">
                <p>
                    Nearly all helpers of Bulma use <code>!important</code>. For these styles, CSS
                    turns the order of the layers around: the lower layer wins. So with
                    <code>class="has-text-danger text-white"</code>, the text is red. Tailwind's
                    <code>text-white!</code> doesn't change that, and neither does
                    <code>!important</code> in your own CSS.
                </p>
                <p>
                    Don't use a helper of Bulma and a utility for the same thing on one element.
                    Remove the helper instead.
                </p>
            </div>
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="same-names" class="title is-4">Names that both have</SectionTitle>
            <div class="content">
                <p>
                    Bulma or Buefy and Tailwind {{ version }} share {{ spacing.length + 5 }} class
                    names. {{ spacing.length }} of them are spacing helpers. In Bulma,
                    <code>p-6</code> is 3rem, and in Tailwind it is 1.5rem. The stylesheet above
                    leaves Bulma's out, so they work as in Tailwind:
                </p>
                <ul>
                    <li v-for="row in spacingRows" :key="row[0]">
                        <template v-for="(name, index) in row" :key="name">
                            <template v-if="index">, </template>
                            <code>{{ name }}</code>
                        </template>
                    </li>
                </ul>
                <p>
                    If you move an app to this stylesheet, check your spacing. 0 to 4 are the same
                    in both, but 5 and 6 get smaller: from 1.5rem to 1.25rem, and from 3rem to
                    1.5rem. Bulma's <code>p-auto</code>, <code>marginless</code> and
                    <code>paddingless</code> are gone.
                </p>
                <p>Five names are left. For these, an element gets the styles of both:</p>
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>What happens</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td><code>collapse</code></td>
                                <td>
                                    Buefy puts it on every <code>b-collapse</code>. Tailwind's
                                    <code>visibility: collapse</code> would hide it, but the
                                    stylesheet above
                                    <router-link to="#more">prevents that</router-link>. The utility
                                    still works on your own elements.
                                </td>
                            </tr>
                            <tr>
                                <td><code>table</code></td>
                                <td>
                                    Buefy puts it on every <code>b-table</code>, where Tailwind's
                                    <code>display: table</code> changes nothing. On your own
                                    <code>div</code>, Bulma adds a background and other styles of
                                    its tables.
                                </td>
                            </tr>
                            <tr>
                                <td><code>container</code></td>
                                <td>It has the widths of Tailwind, and Bulma centers it.</td>
                            </tr>
                            <tr>
                                <td><code>block</code></td>
                                <td>
                                    Bulma adds a space of 1.5rem below, except for the last element.
                                    Add <code>mb-0</code> to remove it.
                                </td>
                            </tr>
                            <tr>
                                <td><code>grid</code></td>
                                <td>
                                    Bulma adds a gap of 0.75rem and as many columns as fit. Set your
                                    own, such as <code>grid-cols-3 gap-8</code>.
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <p>
                    To have no name in common at all, give the classes of Tailwind a prefix. You
                    then write <code>tw:p-6</code> and <code>tw:grid</code>. Use this line in place
                    of <code>@import 'tailwindcss'</code>:
                </p>
            </div>
            <CodeView :code="preformat(prefix)" lang="css" expanded />
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="dark-mode" class="title is-4">Dark mode</SectionTitle>
            <div class="content">
                <p>
                    By default, <code>dark:</code> in Tailwind follows the system only. If your app
                    has a
                    <router-link to="/documentation/theme-switching">Theme Switcher</router-link> or
                    sets <code>data-theme</code> itself, add this, so that both change together. It
                    doesn't follow Bulma's class <code>theme-dark</code>:
                </p>
            </div>
            <CodeView :code="preformat(darkVariant)" lang="css" expanded />
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="replace-bulma" class="title is-4">
                Can another framework replace Bulma?
            </SectionTitle>
            <div class="content">
                <p>
                    Yes, as an experiment: a
                    <router-link to="/documentation/css-adapters">CSS adapter</router-link> gives
                    Buefy's components the classes of Tailwind or another framework. Without one,
                    they need the styles of Bulma, and this page is about using Tailwind next to
                    them.
                </p>
                <p>
                    If you want to set the classes of every detail yourself, look at
                    <a href="https://oruga-ui.com" target="_blank" rel="noopener">Oruga</a>. See
                    <router-link to="/documentation/css-adapters#buefy-or-oruga"
                        >Buefy or Oruga?</router-link
                    >. To change how Buefy looks, see
                    <router-link to="/documentation/change-the-look">Change the Look</router-link>.
                </p>
            </div>
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="more" class="title is-4">More to know</SectionTitle>
            <div class="content">
                <ul>
                    <li>
                        <strong>A header above an open modal:</strong> Buefy's modals have a
                        <code>z-index</code> of 40, so a header with <code>z-50</code> covers them.
                        Use <code>z-30</code> or lower.
                    </li>
                    <li>
                        <strong>Hide a <code>b-collapse</code>:</strong> use <code>v-show</code>,
                        <code>hidden</code> or <code>invisible</code>. Your own
                        <code>visibility: hidden</code> only works with <code>!important</code> in
                        the <code>style</code> attribute, and not in a stylesheet. For one screen
                        size, use <code>md:hidden</code> instead of <code>md:invisible</code>.
                    </li>
                    <li>
                        <strong>The plugin <code>@tailwindcss/forms</code>:</strong> it styles all
                        form fields, which adds a second arrow to every <code>b-select</code>. Let
                        it style only fields with its classes, such as <code>form-select</code>:
                    </li>
                </ul>
            </div>
            <CodeView :code="preformat(forms)" lang="css" expanded />
        </section>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import CodeView from '@/components/CodeView.vue'
import SectionTitle from '@/components/SectionTitle.vue'
import bundleSizes from '@/data/bundleSizes'
import { preformat } from '@/utils'

import { darkVariant, example, forms, mainCss, mainJs, prefix } from './usage/tailwind'

// `src/scss/no-spacing.spec.ts` of Buefy fails when these are no longer all of the names
const sides = ['', 't', 'r', 'b', 'l', 'x', 'y']
const sizes = ['0', '1', '2', '3', '4', '5', '6']
const spacingRows = [
    ...sides.map((side) => [...sizes, 'auto'].map((size) => `m${side}-${size}`)),
    ...sides.map((side) => sizes.map((size) => `p${side}-${size}`)),
]

export default defineComponent({
    components: { CodeView, SectionTitle },
    data() {
        return {
            bundleSizes,
            darkVariant,
            example,
            forms,
            mainCss,
            mainJs,
            prefix,
            spacing: spacingRows.flat(),
            spacingRows,
            version: '4.3',
        }
    },
    methods: { preformat },
})
</script>
