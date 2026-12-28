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
                name: '<code>placeholder</code>',
                description: 'Input placeholder',
                type: 'String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>disabled</code>',
                description: 'Disables the input field and/or picker',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>hour-format</code>',
                description: 'Hour format for input and display',
                type: 'String',
                values: '<code>12</code> or <code>24</code>',
                default: '<code>undefined</code>: default to browser locale.',
            },
            {
                name: '<code>increment-hours</code>',
                description: 'Step hours for select component',
                type: 'Number',
                values: '—',
                default: '<code>1</code>',
            },
            {
                name: '<code>increment-minutes</code>',
                description: 'Step minutes for select component',
                type: 'Number',
                values: '—',
                default: '<code>1</code>',
            },
            {
                name: '<code>increment-seconds</code>',
                description: 'Step seconds for select component',
                type: 'Number',
                values: '—',
                default: '<code>1</code>',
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
                description: 'Timepicker is shown inline, input is removed',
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
                description:
                    'Enable native timepicker on mobile. The native picker follows the settings of the device and ignores <code>hour-format</code>',
                type: 'Boolean',
                values: '',
                default: '<code>true</code>',
            },
            {
                name: '<code>mobile-modal</code>',
                description: 'Timepicker is shown into a modal on mobile',
                type: 'Boolean',
                values: '<code>true</code>, <code>false</code>',
                default: '<code>true</code>',
            },
            {
                name: '<code>position</code>',
                description: 'Optional, position of the timepicker relative to the input',
                type: 'String',
                values: '<code>is-top-right</code>, <code>is-top-left</code>, <code>is-bottom-left</code>, <code>is-auto-right</code>, <code>is-auto-left</code>',
                default: 'Bottom right',
            },
            {
                name: '<code>open-on-focus</code>',
                description: 'Open timepicker on input focus',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>enable-seconds</code>',
                description: 'Show seconds picker',
                type: 'Boolean',
                values: '-',
                default: '<code>false</code>',
            },
            {
                name: '<code>default-minutes</code>',
                description:
                    'Minutes to set when an hour is chosen, unless minutes are chosen. A time of 00:00 counts as not chosen.',
                type: 'Number',
                values: '-',
                default: '-',
            },
            {
                name: '<code>default-seconds</code>',
                description:
                    'Seconds to set when an hour or minute is chosen, unless seconds are chosen. A time of 00:00 counts as not chosen.',
                type: 'Number',
                values: '-',
                default: '-',
            },
            {
                name: '<code>time-creator</code>',
                description: 'Function used internally to create a new Date instance',
                type: 'Function',
                values: '—',
                default: '<code>() => new Date()</code>',
            },
            {
                name: '<code>focusable</code>',
                description: 'Timepicker container can be focused',
                type: 'Boolean',
                values: '—',
                default: '<code>true</code>',
            },
            {
                name: '<code>append-to-body</code>',
                description: 'Append timepicker calendar to body (prevents event bubbling)',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>render-on-open</code>',
                description:
                    'Render the fields for the time when the picker opens for the first time, not with the page. See <code>render-on-open</code> on the Dropdown page for what else changes',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            formProps.locale,
            {
                name: '<code>reset-on-meridian-change</code>',
                description: 'Reset timepicker values on meridian change',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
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
                name: '<code>compat-fallthrough</code>',
                description:
                    'Whether <code>class</code>, <code>style</code>, and <code>id</code> attributes are applied to the root &lt;div&gt; element or the underlying &lt;input&gt; element. If <code>true</code>, they are applied to the root &lt;div&gt; element, which is compatible with Vue 2. An <code>id</code> that the <code>label-for</code> of the parent &lt;b-field&gt; points at goes to the native element instead when one is rendered, so the label is associated with it.',
                type: 'Boolean',
                values: '-',
                default:
                    '<code>true</code>. Can be changed via <code>defaultCompatFallthrough</code> config option.',
            },
            formProps.idOnInput,
            formProps.expanded,
            formProps.rounded,
            noEffect(formProps.maxlength),
            formProps.useHtml5Validation,
            formProps.validationMessage,
            formProps.statusIcon,
            {
                name: 'Any native attribute',
                description: '—',
                type: '—',
                values: '—',
                default: '—',
            },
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
        events: [
            {
                name: '<code>update:modelValue</code>',
                description: 'Triggers when the time is changed',
                parameters: '<code>value: Date</code>',
            },
            formEvents.focus,
            formEvents.blur,
        ],
        methods: [
            {
                name: '<code>close</code>',
                description: 'Close dropdown',
                return: 'void',
            },
            {
                name: '<code>toggle</code>',
                description: 'Toggle the dropdown open/closed',
                parameters: '<code>active?: Boolean</code>',
                return: 'void',
            },
        ],
    },
]
