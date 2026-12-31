<template>
    <div>
        <div class="content">
            <p>
                Nothing on this page is removed in 3.x, so you don't have to change your app. Most
                of these names never did anything on the component that is named. The others say
                since when. The types mark the props with <code>@deprecated</code>, which your
                editor can show.
            </p>
            <p>
                Some newer behavior is off by default. See
                <router-link to="/documentation/better-defaults">Better Defaults</router-link> for
                what you can turn on.
            </p>
        </div>

        <section>
            <SectionTitle id="props" class="title is-4">Props without effect</SectionTitle>
            <div class="content">
                <p>
                    These props are accepted, but do nothing on the component that is named. Most
                    come from code that several components share, so a prop with the same name can
                    work on other components. You can delete them from your code.
                </p>
            </div>
            <div class="table-container">
                <table class="table is-fullwidth">
                    <thead>
                        <tr>
                            <th>Component</th>
                            <th>Prop</th>
                            <th>Use instead</th>
                        </tr>
                    </thead>
                    <tbody>
                        <template v-for="({ component, rows }, position) in props" :key="component">
                            <tr v-for="(row, index) in rows" :key="row.names[0]">
                                <th
                                    v-if="!index"
                                    scope="row"
                                    :rowspan="rows.length"
                                    :class="{ 'is-last': position === props.length - 1 }">
                                    {{ component }}
                                </th>
                                <td>
                                    <template v-for="(name, order) in row.names" :key="name">
                                        <template v-if="order">, </template>
                                        <code>{{ name }}</code>
                                    </template>
                                </td>
                                <!-- eslint-disable-next-line vue/no-v-html -->
                                <td v-html="row.instead" />
                            </tr>
                        </template>
                    </tbody>
                </table>
            </div>
        </section>
        <hr />

        <section>
            <SectionTitle id="slots" class="title is-4">Slots</SectionTitle>
            <div class="content">
                <ul>
                    <li>
                        <strong>Table</strong>, <code>header</code>: no effect since 0.9.0. Use the
                        <code>header</code> slot of a column.
                    </li>
                    <li>
                        <strong>Table</strong>, <code>subheading</code>: since 0.9.0 its content has
                        not been shown, it only adds the row of subheadings. Use the
                        <code>subheading</code> slot or prop of a column.
                    </li>
                </ul>
            </div>
        </section>
        <hr />

        <section>
            <SectionTitle id="events" class="title is-4">Events</SectionTitle>
            <div class="content">
                <ul>
                    <li>
                        <strong>Upload</strong>, <code>focus</code> and <code>blur</code>: never
                        emitted. Listen to <code>@focusin</code> and <code>@focusout</code> on an
                        element around it.
                    </li>
                </ul>
            </div>
        </section>
        <hr />

        <section>
            <SectionTitle id="javascript" class="title is-4">JavaScript</SectionTitle>
            <div class="content">
                <ul>
                    <li>
                        <code>$buefy.globalNoticeInterval</code> has been
                        <code>undefined</code> since 3.2.0. There is nothing to use instead.
                    </li>
                    <li>
                        The <code>target</code> option of <code>translateTouchAsDragEvent</code> has
                        had no effect since 3.5.0. Leave it out, and dispatch the returned event on
                        the element yourself.
                    </li>
                </ul>
            </div>
        </section>
        <hr />

        <section>
            <SectionTitle id="sass-and-css" class="title is-4">Sass and CSS variables</SectionTitle>
            <div class="content">
                <p>Setting one of these has no effect.</p>
            </div>
            <div class="table-container">
                <table class="table is-striped is-fullwidth">
                    <thead>
                        <tr>
                            <th>Variable</th>
                            <th>Use instead</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="row in variables" :key="row.name">
                            <td>
                                <code>{{ row.name }}</code>
                            </td>
                            <!-- eslint-disable-next-line vue/no-v-html -->
                            <td v-html="row.instead" />
                        </tr>
                    </tbody>
                </table>
            </div>
        </section>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import SectionTitle from '@/components/SectionTitle.vue'

const NOTHING = 'Nothing'

const props = [
    { component: 'Autocomplete', rows: [{ names: ['locale'], instead: NOTHING }] },
    {
        component: 'Clockpicker',
        rows: [
            { names: ['focusable', 'increment-seconds', 'maxlength'], instead: NOTHING },
            { names: ['tz-offset'], instead: 'Nothing. Only Datetimepicker reads it' },
        ],
    },
    {
        component: 'Colorpicker',
        rows: [
            { names: ['locale', 'maxlength'], instead: NOTHING },
            {
                names: ['close-on-click'],
                instead:
                    'Nothing. Since 3.2.0 it always closes on a click outside or <kbd>Escape</kbd>',
            },
        ],
    },
    { component: 'Datepicker', rows: [{ names: ['maxlength'], instead: NOTHING }] },
    { component: 'Datetimepicker', rows: [{ names: ['maxlength'], instead: NOTHING }] },
    {
        component: 'Dialog',
        rows: [
            {
                names: ['component', 'props', 'events'],
                instead: 'Modal, which can show a component',
            },
            { names: ['content'], instead: '<code>message</code> or the default slot' },
            {
                names: ['width'],
                instead:
                    'A class in <code>custom-content-class</code>, and a width in CSS: <code>.dialog .modal-card.my-width { width: 800px; max-width: calc(100% - 40px) }</code>',
            },
            { names: ['full-screen'], instead: 'Modal for a full screen' },
            {
                names: ['auto-focus'],
                instead:
                    'Nothing. It always focuses its field or a button, which <code>focus-on</code> chooses',
            },
            {
                names: [
                    'close-button-aria-label',
                    'destroy-on-hide',
                    'has-modal-card',
                    'render-on-mounted',
                ],
                instead: NOTHING,
            },
        ],
    },
    { component: 'Input', rows: [{ names: ['locale'], instead: NOTHING }] },
    {
        component: 'Notification',
        rows: [{ names: ['title'], instead: 'The default slot or <code>message</code>' }],
    },
    { component: 'Numberinput', rows: [{ names: ['locale', 'maxlength'], instead: NOTHING }] },
    {
        component: 'Select',
        rows: [{ names: ['locale', 'maxlength', 'status-icon'], instead: NOTHING }],
    },
    { component: 'Taginput', rows: [{ names: ['locale'], instead: NOTHING }] },
    {
        component: 'Timepicker',
        rows: [
            { names: ['maxlength'], instead: NOTHING },
            { names: ['tz-offset'], instead: 'Nothing. Only Datetimepicker reads it' },
        ],
    },
    {
        component: 'Upload',
        rows: [
            { names: ['locale', 'maxlength', 'status-icon'], instead: NOTHING },
            {
                names: ['size', 'icon', 'icon-pack'],
                instead: 'The size and icon props of what is in the default slot, such as a Button',
            },
        ],
    },
]

const variables = [
    {
        name: '$sidebar-colors',
        instead:
            '<code>$custom-colors</code> of Bulma, to add or change a color in all components. For the sidebar alone, set <code>--bulma-navbar-background-color</code> on <code>.b-sidebar .sidebar-content</code> with the class of the type, such as <code>.is-info</code>. No effect since 3.0.0',
    },
    {
        name: '$step-previous-color',
        instead: '<code>--bulma-step-previous-color</code>, for steps without a type',
    },
    { name: '$switch-shadow', instead: NOTHING },
    { name: '--bulma-switch-shadow', instead: NOTHING },
    {
        name: '--bulma-dropdown-mobile-breakpoint',
        instead: 'The Sass variable <code>$dropdown-mobile-breakpoint</code>',
    },
    {
        name: '--bulma-sidebar-mobile-breakpoint',
        instead: 'The Sass variable <code>$sidebar-mobile-breakpoint</code>',
    },
    {
        name: '--bulma-image-placeholder-blur-enabled',
        instead: 'The Sass variable <code>$image-placeholder-blur-enabled</code>',
    },
]

export default defineComponent({
    components: { SectionTitle },
    data() {
        return { props, variables }
    },
})
</script>

<style scoped>
/* Bulma removes the line under the last row only, but this cell starts in an earlier one. */
.table .is-last {
    border-bottom-width: 0;
}
</style>
