<template>
    <div>
        <div class="content">
            <p>
                This guide moves an app from Buefy 0.9 on Vue 2 to Buefy 3 on Vue 3. The component
                names are the same, and no component was removed. Most of the work is in how you
                bind values, and in the new version of Bulma.
            </p>
            <b-message type="is-warning">
                Several old props fail <strong>without an error</strong>. For example,
                <code>&lt;b-message :active="false"&gt;</code> now shows the message, because
                <code>active</code> is no longer a prop. Search your code for the patterns in this
                guide instead of waiting for warnings.
            </b-message>
            <p>
                Are you already on Buefy 3?
                <router-link to="/documentation/deprecations">Deprecations</router-link>
                lists what is deprecated or has no effect.
            </p>
        </div>

        <section>
            <SectionTitle id="buefy-next" class="title is-4">
                Coming from @ntohq/buefy-next
            </SectionTitle>
            <div class="content">
                <p>
                    <code>@ntohq/buefy-next</code> was the name of Buefy for Vue 3 until it moved
                    back to <code>buefy</code>. If your app uses it, you only need the sections
                    linked here. The components, <code>v-model</code>, options and
                    <code>$buefy</code> work the same, and every export still exists.
                </p>
                <p>
                    First check your Vue version:
                    <router-link to="#install">Install and register</router-link> has the oldest one
                    that Buefy supports.
                </p>
            </div>
            <InstallCommand :code="nextInstall" />
            <div class="content">
                <p>
                    Bulma 1 is now installed with Buefy. Remove your own <code>bulma</code> 0.9
                    first, as above, or Sass can't find the new files. Then change the package name
                    in your imports. The CSS file has moved too:
                </p>
                <p>
                    Does your <code>package.json</code> contain
                    <code>"buefy": "npm:@ntohq/buefy-next@…"</code>? Then your imports already say
                    <code>buefy</code>. Run
                    <InstallCommand code="npm uninstall buefy bulma" inline /> instead of the first
                    command, and only change the path of the CSS file.
                </p>
            </div>
            <p class="has-text-weight-semibold mb-2">Before</p>
            <CodeView :code="preformat(nextBefore)" lang="javascript" expanded />
            <p class="has-text-weight-semibold mb-2 mt-4">After</p>
            <CodeView :code="preformat(nextAfter)" lang="javascript" expanded />
            <div class="content">
                <p>These changes can affect your app. The list compares version 0.2.0 with now:</p>
                <ul>
                    <li>
                        <strong>Bulma 1:</strong> this is the largest change. Colors are different,
                        your app can turn dark, and Sass variables are set with <code>@use</code>.
                        Follow <router-link to="#styles">Styles: Bulma 0.9 to 1</router-link>.
                    </li>
                    <li>
                        <strong>Tooltip:</strong> the default <code>position</code> is now
                        <code>is-auto</code> instead of <code>is-top</code>. Set
                        <code>position="is-top"</code> to keep the old one.
                    </li>
                    <li>
                        <strong>Clockpicker:</strong> remove <code>auto-switch</code>. It now does
                        nothing, without a warning.
                    </li>
                    <li>
                        <strong>Notification:</strong> <code>@click</code> now gives you the
                        <code>MouseEvent</code>. On a <strong>Message</strong>, it used to do
                        nothing, and now works.
                    </li>
                    <li>
                        <strong>Select:</strong> a <code>required</code> select that still shows its
                        placeholder now stops the form from being submitted.
                    </li>
                    <li>
                        <strong>Field:</strong> when <code>label-for</code> is the
                        <code>id</code> of a control, that <code>id</code> is now on the input
                        itself, not on the element around it. Check CSS and tests that use it.
                    </li>
                </ul>
                <p>
                    Then go through <router-link to="#check">Check the result</router-link>. The
                    rest of this guide is for apps on Vue 2.
                </p>
            </div>
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="before-you-start" class="title is-4"> Before you start </SectionTitle>
            <div class="content">
                <p>
                    Buefy 0.9 only runs on Vue 2, and Buefy 3 only on Vue 3, so you have to upgrade
                    both at the same time. Buefy 3 has some fixes for <code>@vue/compat</code>, the
                    migration build of Vue, but not every component is tested with it. You can make
                    the switch smaller while you are still on Vue 2:
                </p>
                <ol>
                    <li>Update to the last release for Vue 2:</li>
                </ol>
            </div>
            <InstallCommand :code="prepare" />
            <div class="content">
                <ol start="2">
                    <li>
                        Replace <code>slot</code> and <code>slot-scope</code> with
                        <code>v-slot</code>. Vue 2.6 and later support it, and Vue 3 supports
                        nothing else.
                    </li>
                    <li>
                        In components that you open in a modal, replace
                        <code>this.$parent.close()</code> with <code>this.$emit('close')</code>.
                    </li>
                    <li>
                        Read the
                        <a href="https://v3-migration.vuejs.org/" target="_blank" rel="noopener"
                            >Vue 3 migration guide</a
                        >
                        for the changes in Vue itself. This guide only covers Buefy.
                    </li>
                </ol>
                <p>These searches find most of the code that has to change:</p>
            </div>
            <CodeView :code="preformat(search)" lang="bash" expanded />
            <div class="content">
                <p>The last one misses tags that are split over several lines.</p>
            </div>
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="install" class="title is-4"> Install and register </SectionTitle>
            <InstallCommand :code="install" />
            <div class="content">
                <p>
                    Buefy needs Vue 3.2 or later. The CSS file has moved from
                    <code>buefy/dist/buefy.css</code> to <code>buefy/dist/css/buefy.css</code>, also
                    on CDNs. The options of Buefy 0.9 still work.
                </p>
            </div>
            <p class="has-text-weight-semibold mb-2">Before</p>
            <CodeView :code="preformat(mainBefore)" lang="javascript" expanded />
            <p class="has-text-weight-semibold mb-2 mt-4">After</p>
            <CodeView :code="preformat(mainAfter)" lang="javascript" expanded />
            <div class="content">
                <p>
                    The <code>nuxt-buefy</code> module installs Buefy 0.9, so remove it. In current
                    versions of Nuxt, a small plugin replaces it: see the Nuxt tab of
                    <router-link to="/documentation/start">Start</router-link>.
                </p>
            </div>
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="v-model" class="title is-4"> v-model, .sync and events </SectionTitle>
            <div class="content">
                <p>
                    A plain <code>v-model</code> keeps working. What changes is code that uses the
                    prop or the event behind it, and <code>.sync</code>, which Vue 3 removed.
                </p>
            </div>
            <p class="has-text-weight-semibold mb-2">Before</p>
            <CodeView :code="preformat(bindingBefore)" lang="html" expanded />
            <p class="has-text-weight-semibold mb-2 mt-4">After</p>
            <CodeView :code="preformat(bindingAfter)" lang="html" expanded />

            <h3 class="title is-5 mt-5">Props that are now model-value</h3>
            <div class="content">
                <p>
                    Use <code>v-model</code>, or <code>:model-value</code> with
                    <code>@update:model-value</code>:
                </p>
            </div>
            <div class="table-container">
                <table class="table is-fullwidth">
                    <thead>
                        <tr>
                            <th>Before</th>
                            <th>Components</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="row in renamed" :key="row.before">
                            <td>
                                <code>{{ row.before }}</code>
                            </td>
                            <td>{{ row.components }}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <b-message type="is-warning">
                <div class="content">
                    <p>Don't replace these names everywhere. Some components still use them:</p>
                    <ul>
                        <li>
                            <code>value</code>: Badge, CarouselItem, DropdownItem, Progress,
                            ProgressBar, SliderTick, StepItem and TabItem
                        </li>
                        <li>
                            <code>active</code>: BreadcrumbItem, Button, NavbarDropdown, NavbarItem,
                            Skeleton and Tooltip
                        </li>
                    </ul>
                </div>
            </b-message>

            <h3 class="title is-5 mt-5">Props that need a named v-model</h3>
            <div class="content">
                <p>These keep their name. Only <code>.sync</code> changes:</p>
            </div>
            <div class="table-container">
                <table class="table is-fullwidth">
                    <thead>
                        <tr>
                            <th>Component</th>
                            <th>Before</th>
                            <th>After</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="row in named" :key="row.prop">
                            <td>{{ row.component }}</td>
                            <td>
                                <code>:{{ row.prop }}.sync</code>
                            </td>
                            <td>
                                <code>v-model:{{ row.prop }}</code>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <h3 class="title is-5 mt-5">Events</h3>
            <div class="content">
                <ul>
                    <li>
                        <code>@input</code> on a form component now receives the browser's
                        <code>Event</code>, or nothing at all, instead of the value. Use
                        <code>@update:model-value</code>.
                    </li>
                    <li>
                        Remove <code>.native</code>. Listeners such as <code>@click</code> on a
                        <code>b-button</code> or <code>b-icon</code> work without it.
                    </li>
                </ul>
            </div>
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="programmatic" class="title is-4">
                Toasts, dialogs and modals from code
            </SectionTitle>
            <div class="content">
                <p>
                    <code>this.$buefy</code> works as before. If you import
                    <code>ToastProgrammatic</code>, <code>SnackbarProgrammatic</code>,
                    <code>NotificationProgrammatic</code>, <code>DialogProgrammatic</code>,
                    <code>ModalProgrammatic</code> or <code>LoadingProgrammatic</code>, note that
                    they are now classes, so <code>Toast.open()</code> throws an error.
                </p>
            </div>
            <p class="has-text-weight-semibold mb-2">Before</p>
            <CodeView :code="preformat(programmaticBefore)" lang="javascript" expanded />
            <p class="has-text-weight-semibold mb-2 mt-4">After</p>
            <CodeView :code="preformat(programmaticAfter)" lang="javascript" expanded />
            <div class="content">
                <p>
                    Pass your <code>app</code>, so that the components you open can use its plugins
                    and global components. <code>useToast()</code> and <code>this.$buefy</code> do
                    this for you. There is a composable for each of them: <code>useToast</code>,
                    <code>useSnackbar</code>, <code>useNotification</code>, <code>useDialog</code>,
                    <code>useModal</code> and <code>useLoading</code>.
                </p>
            </div>

            <h3 class="title is-5 mt-5">Modals with your own component</h3>
            <div class="content">
                <p>
                    Remove the <code>parent</code> option. It now causes an error, also in toasts,
                    snackbars and notifications. The component can no longer close the modal through
                    <code>$parent</code>, so emit <code>close</code> instead.
                </p>
            </div>
            <p class="has-text-weight-semibold mb-2">Before</p>
            <CodeView :code="preformat(modalBefore)" lang="javascript" expanded />
            <p class="has-text-weight-semibold mb-2 mt-4">After</p>
            <CodeView :code="preformat(modalAfter)" lang="javascript" expanded />
            <div class="content">
                <p>
                    This also applies to a <code>&lt;b-modal&gt;</code> in a template. There,
                    connect the event to the <code>close</code> function of the default slot, as in
                    <router-link to="/documentation/modal">this example</router-link>.
                </p>
                <p>
                    Vue 3 has no <code>$on</code>, so you can't add listeners to the object that
                    <code>open()</code> returns. Use the <code>events</code> option of a modal, or
                    <code>onConfirm</code> and <code>onCancel</code> of a dialog.
                </p>
            </div>
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="component-changes" class="title is-4">
                Other component changes
            </SectionTitle>
            <div class="content">
                <ul>
                    <li>
                        <strong>Tooltip:</strong> the default <code>position</code> is now
                        <code>is-auto</code> instead of <code>is-top</code>. Set
                        <code>position="is-top"</code> to keep the old one.
                    </li>
                    <li><strong>Clockpicker:</strong> <code>auto-switch</code> was removed.</li>
                    <li>
                        <strong>Table:</strong> <code>aria-sort-by-label</code>,
                        <code>aria-sort-direction-label</code> and
                        <code>aria-remove-sort-label</code> were removed.
                    </li>
                    <li>
                        <strong>Tabs, Steps and Carousel:</strong> items that you add or remove with
                        <code>v-if</code> stay in the right place. If you change the order of a
                        <code>v-for</code> list in a Carousel, set <code>order</code>:
                    </li>
                </ul>
            </div>
            <CodeView :code="preformat(order)" lang="html" expanded />

            <h3 class="title is-5 mt-5">Labels for screen readers</h3>
            <div class="content">
                <p>
                    Some buttons that only show an icon had an English label by default. They no
                    longer have one, so set it in the language of your app:
                </p>
            </div>
            <div class="table-container">
                <table class="table is-fullwidth">
                    <thead>
                        <tr>
                            <th>Component</th>
                            <th>Prop</th>
                            <th>Old default</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="row in labels" :key="row.component + row.prop">
                            <td>{{ row.component }}</td>
                            <td>
                                <code>{{ row.prop }}</code>
                            </td>
                            <td>{{ row.label }}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <div class="content">
                <p>
                    For Pagination, you can set the labels once for the whole app with
                    <code>defaultPaginationAriaNextLabel</code> and
                    <code>defaultPaginationAriaPreviousLabel</code>. See
                    <router-link to="/documentation/constructor-options"
                        >Constructor options</router-link
                    >.
                </p>
            </div>
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="styles" class="title is-4"> Styles: Bulma 0.9 to 1 </SectionTitle>
            <div class="content">
                <p>
                    Buefy 3 uses Bulma 1. Your HTML classes stay the same, except that tiles are
                    deprecated. See
                    <a
                        href="https://bulma.io/documentation/start/migrating-to-v1/"
                        target="_blank"
                        rel="noopener"
                        >Migrating to Bulma v1</a
                    >. Three changes are easy to miss:
                </p>
            </div>

            <h3 class="title is-5">Your app can turn dark</h3>
            <div class="content">
                <p>
                    Bulma 1 has a dark theme, and uses it when the user's system is dark. If your
                    own styles are only made for a light page, turn it off:
                </p>
            </div>
            <CodeView :code="lightOnly" lang="html" expanded />
            <div class="content">
                <p>
                    To support both, see
                    <router-link to="/documentation/theme-switching">Theme Switching</router-link>.
                </p>
            </div>

            <h3 class="title is-5 mt-5">The default colors are different</h3>
            <div class="content">
                <p>
                    Buefy 0.9 had its own purple as the primary color. Buefy 3 uses Bulma's
                    turquoise. To get the old colors back with Sass:
                </p>
            </div>
            <CodeView :code="preformat(oldColors)" lang="scss" expanded />
            <div class="content">
                <p>
                    Without Sass, set them with
                    <router-link to="/documentation/css-variables">CSS variables</router-link>.
                </p>
            </div>

            <h3 class="title is-5 mt-5">Sass variables are set with @use</h3>
            <div class="content">
                <p>
                    Buefy 3 needs Dart Sass 1.79.0 or later. <code>node-sass</code> can't read
                    <code>@use</code>. Remove it, and install Dart Sass 1:
                </p>
            </div>
            <InstallCommand :code="sassInstall" />
            <p class="content">
                With pnpm, also run <code>pnpm add bulma</code>, so that Sass finds
                <code>bulma/sass</code>.
            </p>
            <p class="has-text-weight-semibold mb-2">Before</p>
            <CodeView :code="preformat(sassBefore)" lang="scss" expanded />
            <p class="has-text-weight-semibold mb-2 mt-4">After</p>
            <CodeView :code="preformat(sassAfter)" lang="scss" expanded />
            <div class="content">
                <p>
                    Pass Bulma's variables, such as <code>$primary</code>, to
                    <code>bulma/sass</code>, and Buefy's own to <code>buefy/src/scss/buefy</code>.
                    These variables of Buefy no longer exist:
                </p>
                <ul>
                    <li v-for="name in removedSass" :key="name">
                        <code>{{ name }}</code>
                    </li>
                </ul>
                <p>
                    <router-link to="/documentation/sass">With Sass</router-link> has the full
                    setup.
                </p>
            </div>
            <hr class="is-medium" />
        </section>

        <section>
            <SectionTitle id="check" class="title is-4"> Check the result </SectionTitle>
            <div class="content">
                <ul>
                    <li>Type in each kind of form field, and check that the value is saved.</li>
                    <li>
                        Open and close every modal, sidebar and collapse, and check that messages
                        that start hidden are hidden.
                    </li>
                    <li>Go through the pages of tables and paginations.</li>
                    <li>Open a toast, dialog and modal from each place that does it from code.</li>
                    <li>Look at the app with your system set to light, and then to dark.</li>
                </ul>
                <p>
                    Later releases fixed many bugs, and some fixes change behavior. The
                    <router-link to="/changelog">changelog</router-link> lists them. If something is
                    missing from this guide,
                    <a href="https://github.com/buefy/buefy/issues" target="_blank" rel="noopener"
                        >open an issue</a
                    >.
                </p>
            </div>
        </section>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BMessage } from 'buefy'

import { preformat } from '@/utils'
import CodeView from '@/components/CodeView.vue'
import InstallCommand from '@/components/InstallCommand.vue'
import SectionTitle from '@/components/SectionTitle.vue'

import {
    bindingAfter,
    bindingBefore,
    install,
    lightOnly,
    mainAfter,
    mainBefore,
    modalAfter,
    modalBefore,
    nextAfter,
    nextBefore,
    nextInstall,
    oldColors,
    order,
    prepare,
    programmaticAfter,
    programmaticBefore,
    sassAfter,
    sassBefore,
    sassInstall,
    search,
} from './usage/migration'

export default defineComponent({
    components: { BMessage, CodeView, InstallCommand, SectionTitle },
    data() {
        return {
            bindingAfter,
            bindingBefore,
            install,
            lightOnly,
            mainAfter,
            mainBefore,
            modalAfter,
            modalBefore,
            nextAfter,
            nextBefore,
            nextInstall,
            oldColors,
            order,
            prepare,
            programmaticAfter,
            programmaticBefore,
            sassAfter,
            sassBefore,
            sassInstall,
            search,
            renamed: [
                {
                    before: 'value',
                    components:
                        'Autocomplete, Carousel, CarouselList, Checkbox, CheckboxButton, Clockpicker, Colorpicker, Datepicker, Datetimepicker, Dropdown, Input, Numberinput, Radio, RadioButton, Rate, Select, Slider, Steps, Switch, Tabs, Taginput, Timepicker, Upload',
                },
                {
                    before: 'active',
                    components: 'Dialog, Loading, MenuItem, Message, Modal, Navbar, Notification',
                },
                { before: 'open', components: 'Collapse, Sidebar' },
                { before: 'current', components: 'Pagination' },
            ],
            named: [
                { component: 'Table', prop: 'selected' },
                { component: 'Table', prop: 'checked-rows' },
                { component: 'Table', prop: 'current-page' },
                { component: 'Table', prop: 'opened-detailed' },
                { component: 'MenuItem', prop: 'expanded' },
                { component: 'Loading', prop: 'is-full-page' },
            ],
            labels: [
                { component: 'Message', prop: 'aria-close-label', label: 'Close' },
                { component: 'Notification', prop: 'aria-close-label', label: 'Close' },
                { component: 'Tag', prop: 'aria-close-label', label: 'Remove' },
                { component: 'Numberinput', prop: 'aria-minus-label', label: 'Decrease' },
                { component: 'Numberinput', prop: 'aria-plus-label', label: 'Increase' },
                { component: 'Pagination', prop: 'aria-next-label', label: 'Next page' },
                { component: 'Pagination', prop: 'aria-previous-label', label: 'Previous page' },
                { component: 'Steps', prop: 'aria-next-label', label: 'Next step' },
                { component: 'Steps', prop: 'aria-previous-label', label: 'Previous step' },
            ],
            removedSass: [
                '$checkbox-background-color',
                '$loading-background-legacy',
                '$navbar-breakpoint',
                '$sidebar-background',
                '$skeleton-background',
                '$skeleton-border-radius',
                '$skeleton-color',
                '$steps-previous-color',
                '$switch-active-background-color',
            ],
        }
    },
    methods: { preformat },
})
</script>
