import { formEvents, formProps, noEffect } from '../../../../data/formApi'

export default [
    {
        props: [
            {
                name: '<code>v-model</code>',
                description: 'Binding value',
                type: 'Date',
                values: '—',
                default: '—',
            },
            {
                name: '<code>type</code>',
                description: 'Type (color) of the button <strong>when checked</strong>',
                type: 'String',
                values: `<code>is-white</code>, <code>is-black</code>, <code>is-light</code>,
                    <code>is-dark</code>, <code>is-primary</code>, <code>is-info</code>, <code>is-success</code>,
                    <code>is-warning</code>, <code>is-danger</code>,
                    and any other colors you've set in the <code>$colors</code> list on Sass`,
                default: '<code>is-primary</code>',
            },
            {
                name: '<code>hour-format</code>',
                description: 'Hour format for input and display',
                type: 'String',
                values: '<code>12</code> or <code>24</code>',
                default: '<code>undefined</code>: default to browser locale.',
            },
            {
                name: '<code>increment-minutes</code>',
                description:
                    'Unit for increment minutes. The mouse can also choose the minutes in between.',
                type: 'Number',
                values: '—',
                default: '<code>5</code>',
            },
            {
                name: '<code>picker-size</code>',
                description: 'Size of the clock face',
                type: 'Number',
                values: '—',
                default: '<code>290</code>',
            },
            {
                name: '<code>placeholder</code>',
                description: 'Input placeholder',
                type: 'String',
                values: '—',
                default: '—',
            },
            formProps.expanded,
            formProps.rounded,
            noEffect(formProps.maxlength),
            formProps.useHtml5Validation,
            formProps.validationMessage,
            formProps.statusIcon,
            {
                name: '<code>time-creator</code>',
                description: 'Function used internally to create a new Date instance',
                type: 'Function',
                values: '—',
                default: '<code>() => new Date()</code>',
            },
            {
                name: '<code>increment-hours</code>',
                description: 'Hour interval for increment',
                type: 'Number',
                values: '—',
                default: '<code>1</code>',
            },
            {
                name: '<code>increment-seconds</code>',
                description:
                    '<em>Deprecated:</em> has no effect. The clock can only choose hours and minutes.',
                type: 'Number',
                values: '—',
                default: '<code>1</code>',
            },
            {
                name: '<code>enable-seconds</code>',
                description:
                    'Show the seconds in the input, and keep them when the clock changes the hour or minute. Without it, they become 0. The clock can only choose hours and minutes: add <code>editable</code> to type the seconds, or use a Timepicker.',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>default-minutes</code>',
                description:
                    'Minutes to set when an hour is chosen, unless minutes are chosen. A time of 00:00 counts as not chosen.',
                type: 'Number',
                values: '—',
                default: '—',
            },
            {
                name: '<code>default-seconds</code>',
                description:
                    'Seconds to set when an hour or minute is chosen, unless seconds are chosen. A time of 00:00 counts as not chosen. Needs <code>enable-seconds</code>.',
                type: 'Number',
                values: '—',
                default: '—',
            },
            {
                name: '<code>focusable</code>',
                description: '<em>Deprecated:</em> has no effect.',
                type: 'Boolean',
                values: '—',
                default: '<code>true</code>',
            },
            {
                name: '<code>tz-offset</code>',
                description:
                    '<em>Deprecated:</em> has no effect. Use the <code>tz-offset</code> of Datetimepicker.',
                type: 'Number',
                values: '—',
                default: '<code>0</code>',
            },
            {
                name: '<code>reset-on-meridian-change</code>',
                description: 'Reset time selection when meridian (AM/PM) changes',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>time-formatter</code>',
                description:
                    'Function to format time (<code>Date</code> type) to a string for display in the input',
                type: 'Function',
                values: '—',
                default: '<code>(time) => new Intl.DateTimeFormat(locale).format(time)</code>',
            },
            {
                name: '<code>time-parser</code>',
                description:
                    'Function to parse string to a time (<code>Date</code> type) for set a time from the input to the component',
                type: 'Function',
                values: '—',
                default:
                    'Tries to parse the time using the locale specific format. Fallback to <code>HH:mm</code> or <code>HH:mm AM/PM</code>',
            },
            {
                name: '<code>min-time</code>',
                description: 'Earliest time available for selection',
                type: 'Date',
                values: '—',
                default: '—',
            },
            {
                name: '<code>max-time</code>',
                description: 'Latest time available for selection',
                type: 'Date',
                values: '—',
                default: '—',
            },
            formProps.size,
            {
                name: '<code>inline</code>',
                description: 'Clockpicker is shown inline, input is removed',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>editable</code>',
                description:
                    'Enable input/typing. <b>Note that you might have to set a custom time parser</b>',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>disabled</code>',
                description: 'Disables the input field and/or picker',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            formProps.loading,
            formProps.icon,
            formProps.iconPack,
            {
                name: '<code>unselectable-times</code>',
                description: 'Array of unselectable times (Date object)',
                type: 'Array',
                values: '—',
                default: '-',
            },
            {
                name: '<code>mobile-native</code>',
                description: 'Enable native timepicker on mobile',
                type: 'Boolean',
                values: '<code>true</code>, <code>false</code>',
                default: '<code>true</code>',
            },
            {
                name: '<code>mobile-modal</code>',
                description: 'Clockpicker is shown into a modal on mobile',
                type: 'Boolean',
                values: '<code>true</code>, <code>false</code>',
                default: '<code>true</code>',
            },
            {
                name: '<code>position</code>',
                description: 'Optional, position of the timepicker relative to the input',
                type: 'String',
                values: '<code>is-top-right</code>, <code>is-top-left</code>, <code>is-bottom-left</code>, <code>is-auto-right</code>, <code>is-auto-left</code>',
                default: '<code>Bottom Right</code>',
            },
            {
                name: '<code>open-on-focus</code>',
                description: 'Open clockpicker on input focus',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>hours-label</code>',
                description: `Label of the hour button, and name of the hour slider for screen readers`,
                type: 'String',
                values: '—',
                default: `<code>Hours</code>`,
            },
            {
                name: '<code>minutes-label</code>',
                description: `Label of the minutes button, and name of the minute slider for screen readers`,
                type: 'String',
                values: '—',
                default: `<code>Min</code>`,
            },
            {
                name: '<code>append-to-body</code>',
                description: 'Append clockpicker calendar to body (prevents event bubbling)',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>render-on-open</code>',
                description:
                    'Render the clock when the picker opens for the first time, not with the page. See <code>render-on-open</code> on the Dropdown page for what else changes',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            formProps.locale,
            {
                name: '<code>compat-fallthrough</code>',
                description:
                    'Whether <code>class</code>, <code>style</code>, and <code>id</code> attributes are applied to the root &lt;div&gt; element or the underlying &lt;input&gt; element. If <code>true</code>, they are applied to the root &lt;div&gt; element, which is compatible with Vue 2. An <code>id</code> that the <code>label-for</code> of the parent &lt;b-field&gt; points at goes to the native element instead when one is rendered, so the label is associated with it.',
                type: 'Boolean',
                values: '-',
                default:
                    '<code>true</code>. Can be changed via <code>defaultCompatFallthrough</code> config option.',
            },
            formProps.idOnInput,
            {
                name: 'Any native attribute',
                description: '—',
                type: '—',
                values: '—',
                default: '—',
            },
        ],
        events: [
            {
                name: '<code>update:modelValue</code>',
                description: 'Triggers when the time value changes',
                parameters: '<code>value: Date | null</code>',
            },
            formEvents.focus,
            formEvents.blur,
        ],
        slots: [
            {
                name: 'default',
                description: 'Footer',
                props: '—',
            },
            {
                name: 'trigger',
                description: 'Trigger',
                props: '—',
            },
        ],
        methods: [
            {
                name: '<code>toggle</code>',
                description: 'Toggle clockpicker visibility',
                parameters: '<code>active: Boolean</code>',
            },
            {
                name: '<code>close</code>',
                description: 'Close dropdown',
            },
            {
                name: '<code>focus</code>',
                description: 'Set focus on the input element',
            },
            {
                name: '<code>checkHtml5Validity</code>',
                description:
                    "Check HTML5 validation, set isValid property. If validation fails, send 'is-danger' type, and error message to parent if it's a Field",
            },
        ],
    },
]
