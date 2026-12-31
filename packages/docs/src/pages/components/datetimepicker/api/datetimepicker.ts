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
                name: '<code>datetime-formatter</code>',
                description:
                    'Function to format datetime (<code>Date</code> type) to a string for displaying in the input',
                type: 'Function',
                values: '—',
                default: '<code>(time) => new Intl.DateTimeFormat(locale).format(time)</code>',
            },
            {
                name: '<code>datetime-parser</code>',
                description: `Function to parse string to a datetime (<code>Date</code> type) for setting the component's datetime from the input`,
                type: 'Function',
                values: '—',
                default:
                    'Reads the text in the format of the locale. The seconds and the time can be left out. Other text is read with <code>Date.parse</code>, but not when that could swap the day and the month',
            },
            {
                name: '<code>datetime-creator</code>',
                description:
                    'Function used internally to create a new Date instance from a given date',
                type: 'Function',
                values: '—',
                default: '<code>(date) => date</code>',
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
                description: 'Same as native disabled',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>rules-for-first-week</code>',
                description:
                    'Choose the rule to determine the first week of year, 4 for ISO or 1 for other',
                type: 'Number',
                values: '—',
                default: '<code>4</code>',
            },
            {
                name: '<code>tz-offset</code>',
                description:
                    'Minutes to add to the time that is shown, which is the local time of the browser. They are taken away again from the value you get. This is not a time zone, see <b>Time zones</b> on this page. Any value but 0 turns off <code>mobile-native</code>.',
                type: 'Number',
                values: '—',
                default: '<code>0</code>',
            },
            formProps.expanded,
            formProps.rounded,
            noEffect(formProps.maxlength),
            formProps.useHtml5Validation,
            formProps.validationMessage,
            formProps.statusIcon,
            formProps.idOnInput,
            {
                name: '<code>min-datetime</code>',
                description: 'Earliest datetime available for selection',
                type: 'Date',
                values: '—',
                default: '—',
            },
            {
                name: '<code>max-datetime</code>',
                description: 'Latest datetime available for selection',
                type: 'Date',
                values: '—',
                default: '—',
            },
            {
                name: '<code>first-day-of-week</code>',
                description: 'First day of week to display in table header',
                type: 'Number',
                values: '<code>0 - 6 (Sunday is 0, Monday is 1, and so on)</code>',
                default: '<code>0</code>',
            },
            {
                name: '<code>nearby-month-days</code>',
                description: 'Show/Hide nearby month days (prev and next month)',
                type: 'Boolean',
                values: '-',
                default:
                    '<code>defaultDatepickerNearbyMonthDays</code> config, <code>true</code> by default',
            },
            formProps.size,
            {
                name: '<code>inline</code>',
                description: 'Datimepicker is shown inline, input is removed',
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
            {
                name: '<code>icon-right</code>',
                description: 'Icon name to be added on the right side',
                type: 'String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>icon-right-clickable</code>',
                description: 'Make the right icon clickable',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>aria-icon-right-label</code>',
                description: `Accessible name of the right icon when it is clickable. The name of the icon if you leave it out.`,
                type: 'String',
                values: '—',
                default: `—`,
            },
            formProps.iconPack,
            {
                name: '<code>mobile-native</code>',
                description: 'Enable native datetimepicker on mobile',
                type: 'Boolean',
                values: '',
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
                name: '<code>datepicker</code>',
                description: 'Any datepicker props',
                type: 'Object',
                values: '—',
                default: '—',
            },
            {
                name: '<code>timepicker</code>',
                description: 'Any timepicker props',
                type: 'Object',
                values: '—',
                default: '—',
            },
            {
                name: '<code>focusable</code>',
                description: 'Datetimepicker container can be focused',
                type: 'Boolean',
                values: '—',
                default: '<code>true</code>',
            },
            {
                name: '<code>horizontal-time-picker</code>',
                description: 'Changes the time picker layout to a horizontal position',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>append-to-body</code>',
                description: 'Append datetimepicker calendar to body (prevents event bubbling)',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>render-on-open</code>',
                description:
                    'Render the calendar and the time when the picker opens for the first time, not with the page. A closed picker then loads much faster. See <code>render-on-open</code> on the Dropdown page for what else changes',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            formProps.locale,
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
                name: 'left',
                description: 'Left side of footer',
                props: '—',
            },
            {
                name: 'right',
                description: 'Right side of footer',
                props: '—',
            },
        ],
        events: [
            {
                name: '<code>update:modelValue</code>',
                description: 'Triggers when the datetime value changes',
                parameters: '<code>value: Date | null</code>',
            },
            {
                name: '<code>active-change</code>',
                description: 'Triggers when the datetimepicker visibility (active state) changes',
                parameters: '<code>active: Boolean</code>',
            },
            formEvents.focus,
            formEvents.blur,
            {
                name: '<code>icon-right-click</code>',
                description: 'Triggers when the right icon is clickable and has been clicked',
                parameters: '<code>event: $event</code>',
            },
            {
                name: '<code>change-month</code>',
                description: 'Triggers when calendar month is changed',
                parameters: '<code>month: Number(0-11)</code>',
            },
            {
                name: '<code>change-year</code>',
                description: 'Triggers when calendar year is changed',
                parameters: '<code>year: Number</code>',
            },
        ],
        methods: [
            {
                name: '<code>toggle</code>',
                description: 'Toggle activation (picker visibility)',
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
