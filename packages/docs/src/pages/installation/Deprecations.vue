<template>
    <div>
        <div class="content">
            <p>
                Everything on this page still works as it did, or still does nothing. Nothing is
                removed in 3.x, so you don't have to change your app. The types mark the props with
                <code>@deprecated</code>, which your editor can show.
            </p>
            <p>
                Some newer behavior is off by default. See
                <router-link to="/documentation/better-defaults">Better Defaults</router-link> for
                what you can turn on.
            </p>
        </div>

        <section>
            <SectionTitle id="props" class="title is-4">Props</SectionTitle>
            <div class="content">
                <p>
                    These have no effect on the component that is named. A prop with the same name
                    can work on other components.
                </p>
            </div>
            <div class="table-container">
                <table class="table is-striped is-fullwidth">
                    <thead>
                        <tr>
                            <th>Component</th>
                            <th>Prop</th>
                            <th>Use instead</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="row in props" :key="row.component + row.names">
                            <td>{{ row.component }}</td>
                            <td>
                                <template v-for="(name, index) in row.names" :key="name">
                                    <template v-if="index">, </template>
                                    <code>{{ name }}</code>
                                </template>
                            </td>
                            <!-- eslint-disable-next-line vue/no-v-html -->
                            <td v-html="row.instead" />
                        </tr>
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
                        <strong>Table</strong>, <code>header</code>: never shown. Use the
                        <code>header</code> slot of a column.
                    </li>
                    <li>
                        <strong>Table</strong>, <code>subheading</code>: its content is not shown,
                        it only adds the row of subheadings. Use the <code>subheading</code> slot or
                        prop of a column.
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
                        <code>$buefy.globalNoticeInterval</code> is always <code>undefined</code>.
                        There is nothing to use instead.
                    </li>
                    <li>
                        The <code>target</code> option of <code>translateTouchAsDragEvent</code> has
                        no effect. Leave it out, and dispatch the returned event on the element
                        yourself.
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
    { component: 'Autocomplete, Input, Taginput', names: ['locale'], instead: NOTHING },
    {
        component: 'Clockpicker',
        names: ['focusable', 'increment-seconds', 'maxlength'],
        instead: NOTHING,
    },
    {
        component: 'Clockpicker, Timepicker',
        names: ['tz-offset'],
        instead: 'The <code>tz-offset</code> of Datetimepicker',
    },
    { component: 'Colorpicker', names: ['locale', 'maxlength'], instead: NOTHING },
    {
        component: 'Colorpicker',
        names: ['close-on-click'],
        instead: 'Nothing. It closes on a click outside or <kbd>Escape</kbd>',
    },
    { component: 'Datepicker, Datetimepicker, Timepicker', names: ['maxlength'], instead: NOTHING },
    {
        component: 'Dialog',
        names: ['component', 'props', 'events'],
        instead: 'Modal, which can show a component',
    },
    {
        component: 'Dialog',
        names: ['content'],
        instead: '<code>message</code> or the default slot',
    },
    {
        component: 'Dialog',
        names: ['width'],
        instead:
            'A class in <code>custom-content-class</code>, and a width in CSS: <code>.dialog .modal-card.my-width { width: 800px; max-width: calc(100% - 40px) }</code>',
    },
    { component: 'Dialog', names: ['full-screen'], instead: 'Modal for a full screen' },
    {
        component: 'Dialog',
        names: ['auto-focus'],
        instead:
            'Nothing. It always focuses its field or a button, which <code>focus-on</code> chooses',
    },
    {
        component: 'Dialog',
        names: [
            'close-button-aria-label',
            'destroy-on-hide',
            'has-modal-card',
            'render-on-mounted',
        ],
        instead: NOTHING,
    },
    {
        component: 'Notification',
        names: ['title'],
        instead: 'The default slot or <code>message</code>',
    },
    { component: 'Numberinput', names: ['locale', 'maxlength'], instead: NOTHING },
    {
        component: 'Otpinput',
        names: ['icon', 'icon-pack', 'locale', 'maxlength', 'status-icon'],
        instead: NOTHING,
    },
    { component: 'Select', names: ['locale', 'maxlength', 'status-icon'], instead: NOTHING },
    { component: 'Upload', names: ['locale', 'maxlength', 'status-icon'], instead: NOTHING },
    {
        component: 'Upload',
        names: ['size', 'icon', 'icon-pack'],
        instead: 'The size and icon props of what is in the default slot, such as a Button',
    },
]

const variables = [
    { name: '$sidebar-colors', instead: NOTHING },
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
