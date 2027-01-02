<template>
    <div>
        <b-message type="is-warning">
            <strong>Experimental.</strong> The names of parts and states, and the option itself, can
            change in any release, and only <a href="#parts">some components</a> have parts so far.
            The others keep the classes of Buefy, and need its CSS.
        </b-message>
        <div class="content">
            <p>
                Buefy's components get their look from the classes of Bulma. A CSS adapter gives
                them other classes, so that Bootstrap, Tailwind CSS or your own CSS can do it. The
                templates of your app stay as they are, and so do the keyboard, the focus and the
                names for screen readers.
            </p>
            <p>
                Without an adapter nothing changes. To change colors, sizes or single components,
                you don't need one: see
                <router-link to="/documentation/change-the-look">Change the look</router-link>. To
                use Tailwind next to Buefy, see
                <router-link to="/documentation/tailwind">Tailwind CSS</router-link>.
            </p>
        </div>

        <section>
            <SectionTitle id="write-one" class="title is-4">Write an adapter</SectionTitle>
            <div class="content">
                <p>
                    Write a function, and make an adapter of it with
                    <code>defineCssAdapter()</code>. Buefy calls it for each element that has a
                    look, and it returns the classes. This one is for Bootstrap:
                </p>
            </div>
            <CodeView :code="preformat(firstAdapter)" lang="javascript" expanded />
            <CodeView :code="preformat(result)" lang="html" expanded />
            <div class="content mt-4">
                <p>The function gets an object:</p>
                <ul>
                    <li>
                        <code>name</code>: the part, such as <code>button</code> or
                        <code>input.icon</code>. See the <a href="#parts">list below</a>.
                    </li>
                    <li>
                        <code>state</code>: what the component knows, such as <code>loading</code>.
                        Names have no <code>is-</code>: <code>type="is-primary"</code> is
                        <code>primary</code>.
                    </li>
                    <li>
                        <code>classes</code>: what Buefy would use. Only for the few cases where
                        <code>state</code> isn't enough.
                    </li>
                </ul>
                <p>It returns:</p>
                <ul>
                    <li>A text, or a list of texts. Empty places in a list are left out.</li>
                    <li>An empty text for an element without classes.</li>
                    <li>
                        Nothing for a part that it doesn't know. Buefy's classes stay there then.
                    </li>
                </ul>
                <p>
                    Keep it fast. In TypeScript, a <code>switch</code> over <code>name</code> tells
                    which states there are. The function is a <code>CssAdapterFunction</code>, and
                    what <code>defineCssAdapter()</code> makes of it is a <code>CssAdapter</code>.
                </p>
            </div>
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="several" class="title is-4">Several adapters</SectionTitle>
            <div class="content">
                <p>
                    The option also takes a list. For each part, the first answer counts. So your
                    own adapter can change one part of another one:
                </p>
            </div>
            <CodeView :code="preformat(list)" lang="javascript" expanded />
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="server" class="title is-4">Server rendering and Nuxt</SectionTitle>
            <div class="content">
                <p>
                    Use the same adapter on the server and in the browser, and always give the same
                    answer for the same part and state. So use nothing random, no time and no
                    <code>window</code>. Otherwise Vue keeps the classes of the server, and changes
                    them one part at a time.
                </p>
                <p>
                    For an adapter that depends on the request, call
                    <code>$buefy.config.setOptions()</code> before the page renders. A second
                    <code>app.use(BuefyOptions)</code> does nothing.
                </p>
                <p>
                    In Nuxt, set the option in <code>app.config.ts</code>, because
                    <code>nuxt.config.ts</code> can't pass functions to the app. Import your adapter
                    with <code>~/adapter</code>. The adapters of layers are asked after the one of
                    the app. Don't forget <code>defineCssAdapter()</code>: if the app and a layer
                    both set an adapter, Nuxt calls a plain function of the app itself, and both
                    adapters are lost without a message.
                </p>
            </div>
            <CodeView :code="preformat(nuxt)" lang="javascript" expanded />
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="what-stays" class="title is-4"
                >What an adapter can't change</SectionTitle
            >
            <div class="content">
                <ul>
                    <li>
                        <strong>Classes of your app</strong> always stay: those in
                        <code>class</code>, and in props such as <code>custom-class</code>.
                    </li>
                    <li>
                        <strong>Names that start with <code>b-</code></strong> stay too, and
                        <code>animation-content</code>. Buefy's scripts need them.
                    </li>
                    <li>
                        <strong>Some names have a meaning.</strong> Use <code>dropdown-menu</code>,
                        <code>dropdown-trigger</code>, <code>dropdown-item</code>,
                        <code>has-link</code> and <code>modal</code> only for the part that has them
                        in Buefy. Scripts also find elements of your app by these names.
                    </li>
                    <li>
                        <strong>Transitions</strong> such as <code>fade</code> keep their names.
                        Without CSS for them, a component opens without an animation.
                    </li>
                    <li>
                        <strong>Classes of the page</strong> don't reach the adapter. If you don't
                        load the CSS of Buefy, add this:
                    </li>
                </ul>
            </div>
            <CodeView :code="preformat(neededCss)" lang="css" expanded />
            <div class="content mt-4">
                <p>
                    Set the option before the app is mounted. A component that is already on the
                    page keeps its classes until its own state changes.
                </p>
            </div>
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="parts" class="title is-4">Parts</SectionTitle>
            <div class="content">
                <p>
                    The name before the dot is the component. Each part gets the
                    <a href="#states">states of its component</a>, and some have more. Only
                    <code>field.body</code> and <code>dropdown.divider</code> don't get them.
                </p>
            </div>
            <div class="table-container">
                <table class="table is-bordered is-striped is-narrow">
                    <thead>
                        <tr>
                            <th>Part</th>
                            <th>Element</th>
                            <th>More states</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="part in partRows" :id="`part-${part.name}`" :key="part.name">
                            <td>
                                <code>{{ part.name }}</code>
                            </td>
                            <td v-html="part.what" />
                            <td>
                                <div v-for="[name, text] in part.own" :key="name">
                                    <code>{{ name }}</code><span v-if="text" v-html="`: ${text}`" />
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="states" class="title is-4">States</SectionTitle>
            <div class="content">
                <p>A state without a text is <code>true</code> or <code>false</code>.</p>
                <ul>
                    <li>
                        <code>tone</code> is the second name of a type such as
                        <code>is-primary is-light</code>. It says nothing about dark mode. Do that
                        in your CSS.
                    </li>
                    <li>
                        There is no <code>disabled</code> if the component has a native control. Use
                        <code>:disabled</code>, or <code>:has(:disabled)</code> for the elements
                        around it. They also know about a disabled <code>fieldset</code>.
                    </li>
                </ul>
            </div>
            <div class="table-container">
                <table class="table is-bordered is-narrow">
                    <thead>
                        <tr>
                            <th>Parts</th>
                            <th>States</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="row in stateRows" :key="row.name">
                            <td>
                                <div v-for="part in row.parts" :key="part">
                                    <code>{{ part }}</code>
                                </div>
                            </td>
                            <td>
                                <div v-for="[name, text] in row.states" :key="name">
                                    <code>{{ name }}</code><span v-if="text" v-html="`: ${text}`" />
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </section>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BMessage } from 'buefy'

import CodeView from '@/components/CodeView.vue'
import SectionTitle from '@/components/SectionTitle.vue'
import { preformat } from '@/utils'

import { partRows, stateRows } from './cssParts'
import * as usage from './usage/cssAdapters'

export default defineComponent({
    components: { BMessage, CodeView, SectionTitle },
    data() {
        return { partRows, stateRows, ...usage }
    },
    methods: { preformat },
})
</script>
