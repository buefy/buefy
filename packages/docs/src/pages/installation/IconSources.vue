<template>
    <div>
        <div class="content">
            <p>
                Buefy shows its icons with an icon font,
                <a href="https://pictogrammers.com/library/mdi/" target="_blank"
                    >Material Design Icons</a
                >
                by default. Without the font, the arrows of a Pagination or the eye of a password
                field are empty places. With the <code>icons</code> option, the icons come from
                anywhere else: Buefy's built-in SVG icons, another icon library, an SVG sprite or
                your own components. You set it once, and your templates stay as they are.
            </p>
            <p>
                The option takes <strong>adapters</strong>. An adapter is a small function that
                connects one source of icons to Buefy. If you don't set the option, nothing changes.
            </p>
        </div>

        <section>
            <SectionTitle id="without-a-font" class="title is-4"
                >Icons without an icon font</SectionTitle
            >
            <CodeView :code="preformat(withoutFont)" lang="javascript" expanded />
            <div class="content mt-4">
                <p>
                    <code>buefyIcons</code> draws the icons of Buefy's own controls as SVG: arrows,
                    the sort arrow of a table, the stars of a Rate, the folders of a Tree and so on.
                    They look like the Material Design icons. It doesn't draw the icons that you
                    name yourself, such as <code>icon-left="home"</code>. Those still come from the
                    icon font, until one of your adapters has them. There is one exception: a few
                    props, such as <code>icon-right</code> of an Input, treat a name of the
                    <a href="#meanings">list below</a> as Buefy's own icon. So
                    <code>icon-right="check"</code> is drawn too.
                </p>
            </div>
            <Example :component="ExIconSources" :code="ExIconSourcesCode" title="Try it" :level="3">
                <p>
                    The example is a small app of its own, because the option belongs to an app. Its
                    adapters read a <code>ref</code>, so the buttons change every icon at once.
                </p>
            </Example>
        </section>
        <hr />

        <section>
            <SectionTitle id="another-library" class="title is-4"
                >Icons of another library</SectionTitle
            >
            <div class="content">
                <p>
                    <code>componentIcons</code> makes an adapter of icons that are Vue components.
                    Give each one the name that your templates use. For the icons of Buefy's own
                    controls, use the names of the <a href="#meanings">list below</a>.
                </p>
            </div>
            <CodeView :code="preformat(otherLibrary)" lang="javascript" expanded />
            <div class="content mt-4">
                <p>Your templates don't change:</p>
            </div>
            <CodeView :code="preformat(templatesStay)" lang="html" expanded />
            <div class="content mt-4">
                <ul>
                    <li>
                        You import each icon yourself, so only these are in your bundle. Buefy has
                        no dependency on any icon library.
                    </li>
                    <li>
                        Set <code>stroke: true</code> for icons that are drawn with lines, such as
                        Lucide, Tabler and the outline icons of Heroicons. Buefy's styles fill an
                        SVG and remove its lines otherwise. With it, the fill, the color and the
                        width of the lines are the ones of the library.
                    </li>
                    <li><code>props</code> are passed to every icon.</li>
                    <li>
                        In TypeScript, an editor completes the meanings in the list of
                        <code>componentIcons</code> and <code>pathIcons</code>. For a list of your
                        own, use <code>Partial&lt;Record&lt;IconMeaning, …&gt;&gt;</code>: later
                        versions of Buefy can add meanings, and a full <code>Record</code> would
                        then not compile.
                    </li>
                    <li>
                        To change the library later, change this list. That is the only place that
                        knows it.
                    </li>
                </ul>
                <p>
                    <code>pathIcons</code> does the same for SVG paths, such as the ones of
                    <code>@mdi/js</code>. A second argument sets the <code>viewBox</code> for paths
                    that aren't drawn on 24 by 24.
                </p>
            </div>
            <CodeView :code="preformat(paths)" lang="javascript" expanded />
        </section>
        <hr />

        <section>
            <SectionTitle id="meanings" class="title is-4">The icons of Buefy</SectionTitle>
            <div class="content">
                <p>
                    Buefy names its own icons by what they mean. An adapter that has these
                    {{ meanings.length }} names covers every control. For the ones that it doesn't
                    have, put <code>buefyIcons</code> last in the list.
                </p>
            </div>
            <div class="table-container">
                <table class="table is-bordered is-striped is-narrow">
                    <thead>
                        <tr>
                            <th>Meaning</th>
                            <th>Name in the icon font</th>
                            <th>Where it shows</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="[meaning, material, where] in meanings" :key="meaning">
                            <td>
                                <code>{{ meaning }}</code>
                            </td>
                            <td v-html="material" />
                            <td v-html="where" />
                        </tr>
                    </tbody>
                </table>
            </div>
            <div class="content">
                <ul>
                    <li>
                        A control only asks by meaning while it shows the icon that Buefy chose. If
                        you set <code>icon-prev="arrow-left"</code> or <code>defaultIconPrev</code>,
                        the adapters get your name and no meaning.
                    </li>
                    <li>
                        <code>componentIcons</code> and <code>pathIcons</code> look for the name
                        first, and then for the meaning.
                    </li>
                    <li>
                        Later versions of Buefy can add meanings. Until your adapter has them,
                        <code>buefyIcons</code> or the icon font draws them.
                    </li>
                    <li>You can use them too:</li>
                </ul>
            </div>
            <CodeView :code="preformat(meaningProp)" lang="html" expanded />
            <b-message type="is-warning" class="mt-4">
                <code>meaning</code> needs the options of Buefy. An app that imports single
                components and never calls <code>app.use(Buefy)</code> shows an empty icon for it,
                and Vue prints a warning in development. Add <code>app.use(BuefyOptions)</code>,
                with or without options.
            </b-message>
        </section>
        <hr />

        <section>
            <SectionTitle id="your-own-adapter" class="title is-4">Write an adapter</SectionTitle>
            <div class="content">
                <p>
                    An adapter gets a request and answers with a description of the icon, or with
                    <code>null</code> if it doesn't have it.
                </p>
            </div>
            <CodeView :code="preformat(ownAdapter)" lang="javascript" expanded />
            <ApiView :data="adapterApi" />
            <div class="content">
                <ul>
                    <li>
                        An adapter must not wait for anything, and must give the same answer on a
                        server and in the browser. If an icon loads later, answer with a component
                        that does the loading.
                    </li>
                    <li>
                        It runs for every icon on the page, so only look the icon up in it. It can
                        read a <code>ref</code>: the icons then follow that <code>ref</code>.
                    </li>
                    <li>
                        There is no form for an SVG as a string, on purpose. Buefy never puts text
                        of an adapter into the page as HTML. If you have such strings, wrap them in
                        a component of your own, and only use strings that you trust.
                    </li>
                </ul>
            </div>
        </section>
        <hr />

        <section>
            <SectionTitle id="several-sources" class="title is-4">Several sources</SectionTitle>
            <div class="content">
                <p>
                    The adapters are asked in order, and the first answer wins. If none of them
                    answers, the icon comes from the icon font, <code>defaultIconComponent</code> or
                    <code>iconAliases</code>, as without the option.
                </p>
            </div>
            <CodeView :code="preformat(several)" lang="javascript" expanded />
            <div class="content mt-4">
                <p>
                    To change the source while the app runs, let an adapter read a
                    <code>ref</code>:
                </p>
            </div>
            <CodeView :code="preformat(atRunTime)" lang="javascript" expanded />
            <div class="content mt-4">
                <p>
                    The option belongs to one app. Two apps on a page can use two sources, and a
                    server can use another one for each visitor.
                </p>
            </div>
        </section>
        <hr />

        <section>
            <SectionTitle id="what-buefy-does" class="title is-4"
                >What Buefy does for every source</SectionTitle
            >
            <div class="content">
                <ul>
                    <li>
                        <strong>Size.</strong> An SVG is as large as the text if the icon is
                        <code>is-small</code>, and 1.5rem, 2rem and 3rem otherwise. The CSS
                        variables are in the
                        <router-link to="/documentation/icon#variables-view">Icon</router-link>
                        page. The icon font makes a medium icon 2.25rem: set
                        <code>--bulma-icon-adapter-size-medium</code> if you want that size. A font
                        that an adapter answers with keeps the size of its own classes.
                    </li>
                    <li>
                        <strong>Color.</strong> The icon has the color of the text around it, and
                        <code>type</code> changes it, as with the font.
                    </li>
                    <li>
                        <strong>Right-to-left.</strong> In a
                        <router-link to="/documentation/right-to-left"
                            >right-to-left page</router-link
                        >, Pagination, Steps, Carousel, Table and Tree turn the icons for
                        <code>previous</code>, <code>next</code> and <code>expand</code> around, as
                        they do for the font.
                    </li>
                    <li>
                        <strong>Loading.</strong> The icon for <code>loading</code> spins. Use one
                        that looks right while it turns.
                    </li>
                    <li>
                        <strong>Screen readers.</strong> Icons are decoration and are hidden from
                        screen readers. If an icon says something that no text says, give it a name:
                    </li>
                </ul>
            </div>
            <CodeView :code="preformat(accessibleName)" lang="html" expanded />
        </section>
        <hr />

        <section>
            <SectionTitle id="recipes" class="title is-4">Recipes</SectionTitle>
            <div class="content">
                <p>
                    Each one shows a few icons. Add the names of your app and the
                    <a href="#meanings">meanings</a> that the library has an icon for.
                </p>
            </div>
            <template v-for="recipe in recipes" :key="recipe.id">
                <SectionTitle :id="recipe.id" class="title is-5" :level="3">{{
                    recipe.title
                }}</SectionTitle>
                <div class="content" v-if="recipe.text">
                    <p v-html="recipe.text" />
                </div>
                <CodeView :code="preformat(recipe.code)" lang="javascript" expanded />
                <div class="mb-5" />
            </template>
            <b-message type="is-info">
                The recipes ran as they are printed here, in Chrome with Vue 3.4, except Nuxt Icon,
                which was not tried. Icon libraries rename icons and packages from time to time, so
                check the names against the version that you install.
            </b-message>
        </section>
        <hr />

        <section>
            <SectionTitle id="good-to-know" class="title is-4">Good to know</SectionTitle>
            <div class="content">
                <ul>
                    <li>
                        With the option, the HTML of the icons changes: an
                        <code>&lt;svg&gt;</code> where an <code>&lt;i&gt;</code> was, and the class
                        <code>has-adapter-icon</code> on the box. Snapshots in the tests of your app
                        change too.
                    </li>
                    <li>
                        An icon of an adapter sits within 3 pixels of the icon of the font, and
                        mostly in the same place. A link of a Menu with a large icon is up to 5
                        pixels higher.
                    </li>
                    <li>
                        The options that existed before all work as they did:
                        <code>defaultIconPack</code>, <code>customIconPacks</code>,
                        <code>defaultIconComponent</code> and <code>iconAliases</code>. An adapter
                        is asked before them.
                    </li>
                    <li>
                        Checkbox draws its check mark itself and doesn't ask an adapter. Change it
                        with <code>iconAliases</code>.
                    </li>
                </ul>
            </div>
        </section>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BMessage } from 'buefy'

import ApiView from '@/components/ApiView.vue'
import CodeView from '@/components/CodeView.vue'
import Example from '@/components/Example.vue'
import SectionTitle from '@/components/SectionTitle.vue'
import { preformat, shallowFields } from '@/utils'

import adapterApi from './api/icon-sources'
import meanings from './iconMeanings'
import ExIconSources from './examples/ExIconSources.vue'
import ExIconSourcesCode from './examples/ExIconSources.vue?raw'
import * as usage from './usage/iconSources'

export default defineComponent({
    components: { ApiView, BMessage, CodeView, Example, SectionTitle },
    data() {
        return {
            ...shallowFields({ ExIconSources }),
            ExIconSourcesCode,
            adapterApi,
            meanings,
            ...usage,
            recipes: [
                {
                    id: 'recipe-lucide',
                    title: 'Lucide, Tabler',
                    text: `Lucide is in the example <a href="#another-library">above</a>. Tabler works the same way:`,
                    code: usage.recipeTabler,
                },
                {
                    id: 'recipe-heroicons',
                    title: 'Heroicons',
                    text: `The solid icons of <code>@heroicons/vue/24/solid</code> need no <code>stroke</code>.`,
                    code: usage.recipeHeroicons,
                },
                { id: 'recipe-phosphor', title: 'Phosphor', code: usage.recipePhosphor },
                {
                    id: 'recipe-font-awesome',
                    title: 'Font Awesome, as SVG',
                    text: `Font Awesome's CSS still works with <code>defaultIconPack: 'fas'</code>, and its component with <code>defaultIconComponent</code>. This adapter gives the component the icons themselves:`,
                    code: usage.recipeFontAwesome,
                },
                {
                    id: 'recipe-iconify',
                    title: 'Iconify',
                    text: `Iconify loads an icon from its server when the page first shows it, unless you add the icons to your bundle.`,
                    code: usage.recipeIconify,
                },
                {
                    id: 'recipe-nuxt-icon',
                    title: 'Nuxt Icon',
                    text: `Not tried.`,
                    code: usage.recipeNuxtIcon,
                },
                {
                    id: 'recipe-sprite',
                    title: 'An SVG sprite',
                    text: `Add <code>stroke: true</code> to the answer if the symbols are drawn with lines. Buefy then sets no fill, the text color and a line width of 2 as attributes of the SVG, which your CSS can change. A sprite file has to come from the same site as the page.`,
                    code: usage.recipeSprite,
                },
                {
                    id: 'recipe-own-svg',
                    title: 'Your own SVG files',
                    text: `The first import needs <code>vite-svg-loader</code>, the second <code>unplugin-icons</code>.`,
                    code: usage.recipeOwnSvg,
                },
                {
                    id: 'recipe-ligatures',
                    title: 'A font that draws words',
                    text: `Buefy doesn't size a font. Set the <code>font-size</code> for <code>.icon.is-small</code> and the other sizes in your CSS.`,
                    code: usage.recipeLigatures,
                },
            ],
        }
    },
    methods: { preformat },
})
</script>
