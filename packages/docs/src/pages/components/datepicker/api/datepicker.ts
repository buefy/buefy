import { formEvents, formProps, noEffect } from '../../../../data/formApi'

export default [
    {
        props: [
            {
                name: '<code>v-model</code>',
                description:
                    'Binding value. An array of dates with <code>range</code> or <code>multiple</code>',
                type: 'Date, Array',
                values: '—',
                default: '—',
            },
            {
                name: '<code>date-formatter</code>',
                description: 'Function to format date to a string for display in the input',
                type: 'Function',
                values: '—',
                default:
                    '<code>(date) => new Intl.DateTimeFormat(locale, { timeZone: "UTC" }).format(date)</code>',
            },
            {
                name: '<code>date-parser</code>',
                description:
                    'Function that turns the text of the input into a date. With <code>multiple</code>, it can return a list of dates. By default, commas separate multiple dates',
                type: 'Function',
                values: '—',
                default:
                    'Tries to parse the date using the locale specific format. Fallback to <code>Date.parse</code>',
            },
            {
                name: '<code>date-creator</code>',
                description: 'Function used internally to create a new Date instance',
                type: 'Function',
                values: '—',
                default: '<code>() => new Date()</code>',
            },
            {
                name: '<code>min-date</code>',
                description: 'Earliest date available for selection',
                type: 'Date',
                values: '—',
                default: '—',
            },
            {
                name: '<code>max-date</code>',
                description: 'Latest date available for selection',
                type: 'Date',
                values: '—',
                default: '—',
            },
            {
                name: '<code>events</code>',
                description: 'Dates to display indicators',
                type: 'Array',
                values: '—',
                default: '—',
            },
            {
                name: '<code>indicators</code>',
                description: 'Shape to use when showing event indicators',
                type: 'String',
                values: '<code>dots</code>, <code>bars</code>',
                default: '<code>dots</code>',
            },
            {
                name: '<code>focused-date</code>',
                description:
                    'Date that should be initially focused upon when there is no value. Moved to <code>min-date</code> or <code>max-date</code> when it is outside them',
                type: 'Date',
                values: '—',
                default: '<code>new Date()</code>',
            },
            formProps.size,
            {
                name: '<code>inline</code>',
                description: 'Datepicker is shown inline, input is removed',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>editable</code>',
                description:
                    'Enable input/typing. <b>Note that you might have to set a custom date parser</b>',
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
                name: '<code>horizontal-time-picker</code>',
                description: 'Show time picker horizontal',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            noEffect(formProps.maxlength),
            formProps.useHtml5Validation,
            formProps.validationMessage,
            formProps.statusIcon,
            {
                name: '<code>icon-prev</code>',
                description: 'Icon to use for previous month',
                type: 'String',
                values: '—',
                default: '<code>chevron-left</code>',
            },
            {
                name: '<code>icon-next</code>',
                description: 'Icon to use for next month',
                type: 'String',
                values: '—',
                default: '<code>chevron-right</code>',
            },
            {
                name: '<code>unselectable-dates</code>',
                description:
                    'Array of unselectable dates, or a function to identify unselectable dates',
                type: 'Array, Function',
                values: '—',
                default: '-',
            },
            {
                name: '<code>unselectable-days-of-week</code>',
                description: 'Array of unselectable days of week',
                type: 'Array',
                values: '<code>0 - 6 (Sunday is 0, Monday is 1, and so on)</code>',
                default: '-',
            },
            {
                name: '<code>selectable-dates</code>',
                description:
                    'Array of selectable dates, or a function to identify selectable dates',
                type: 'Array, Function',
                values: '—',
                default: '-',
            },
            formProps.locale,
            {
                name: '<code>month-names</code>',
                description: 'Names of months to display in table header',
                type: 'Array',
                values: '—',
                default: '<code>undefined</code>: default to browser locale.',
            },
            {
                name: '<code>day-names</code>',
                description: 'Names of days to display in table header',
                type: 'Array',
                values: '—',
                default: '<code>undefined</code>: default to browser locale.',
            },
            {
                name: '<code>first-day-of-week</code>',
                description: 'First day of week to display in table header',
                type: 'Number',
                values: '<code>0 - 6 (Sunday is 0, Monday is 1, and so on)</code>',
                default: '<code>0</code>',
            },
            {
                name: '<code>mobile-native</code>',
                description: 'Enable native datepicker on mobile',
                type: 'Boolean',
                values: '<code>true</code>, <code>false</code>',
                default: '<code>true</code>',
            },
            {
                name: '<code>mobile-modal</code>',
                description: 'Datepicker is shown into a modal on mobile',
                type: 'Boolean',
                values: '<code>true</code>, <code>false</code>',
                default: '<code>true</code>',
            },
            {
                name: '<code>position</code>',
                description: 'Optional, position of the datepicker relative to the input',
                type: 'String',
                values: '<code>is-top-right</code>, <code>is-top-left</code>, <code>is-bottom-left</code>, <code>is-auto-right</code>, <code>is-auto-left</code>',
                default: 'Bottom right',
            },
            {
                name: '<code>open-on-focus</code>',
                description: 'Open datepicker on input focus',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>type</code>',
                description: 'Type of picker',
                type: 'String',
                values: '<code>month</code>',
                default: '-',
            },
            {
                name: '<code>years-range</code>',
                description: 'Years range relative to selected year',
                type: 'Array',
                values: '-',
                default: '<code>[-100, 10]</code>',
            },
            {
                name: '<code>nearby-month-days</code>',
                description: 'Show/Hide nearby month days (prev and next month)',
                type: 'Boolean',
                values: '-',
                default: '<code>true</code>',
            },
            {
                name: '<code>nearby-selectable-month-days</code>',
                description:
                    'When <code>nearby-month-days</code>, it allows to select/unselect nearby month days',
                type: 'Boolean',
                values: '-',
                default: '<code>false</code>',
            },
            {
                name: '<code>show-week-number</code>',
                description: 'Display week number',
                type: 'Boolean',
                values: '-',
                default: '<code>false</code>',
            },
            {
                name: '<code>week-number-clickable</code>',
                description: 'Enable click on week number',
                type: 'Boolean',
                values: '-',
                default: '<code>false</code>',
            },
            {
                name: '<code>rules-for-first-week</code>',
                description:
                    'Choose the rule to determinate the first week of Year, 4 for ISO or 1 for other',
                type: 'Number',
                values: '-',
                default: '<code>4</code>',
            },
            {
                name: '<code>range</code>',
                description: 'Flag to allow choosing a range of date',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>multiple</code>',
                description: 'Flag to allow choosing multiple dates',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>focusable</code>',
                description: 'Datepicker container can be focused',
                type: 'Boolean',
                values: '—',
                default: '<code>true</code>',
            },
            {
                name: '<code>trap-focus</code>',
                description: `Trap focus inside the datepicker. Has no effect with <code>inline</code>.`,
                type: 'Boolean',
                values: '—',
                default: '<code>true</code>',
            },
            {
                name: '<code>close-on-click</code>',
                description: 'Choose whether the Datepicker should close after selecting a date',
                type: 'Boolean',
                values: '-',
                default: '<code>true</code>',
            },
            {
                name: '<code>append-to-body</code>',
                description: 'Append datepicker calendar to body (prevents event bubbling)',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>render-on-open</code>',
                description:
                    'Render the calendar when the picker opens for the first time, not with the page. A closed picker then loads much faster. See <code>render-on-open</code> on the Dropdown page for what else changes',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>aria-next-label</code>',
                description: 'Accessibility label for the next month button.',
                type: 'String',
                values: '—',
                default:
                    '<code>Next month</code>, or <code>Next year</code> if <code>type</code> is <code>month</code>',
            },
            {
                name: '<code>aria-previous-label</code>',
                description: 'Accessibility label for the previous month button.',
                type: 'String',
                values: '—',
                default:
                    '<code>Previous month</code>, or <code>Previous year</code> if <code>type</code> is <code>month</code>',
            },
            {
                name: '<code>compat-fallthrough</code>',
                description:
                    'Whether <code>class</code>, <code>style</code>, and <code>id</code> attributes are applied to the root &lt;div&gt; element or the underlying &lt;input&gt; element. If <code>true</code>, they are applied to the root &lt;div&gt; element, which is compatible with Buefy for Vue 2. An <code>id</code> that the <code>label-for</code> of the parent &lt;b-field&gt; points at goes to the native element instead when one is rendered, so the label is associated with it.',
                type: 'Boolean',
                values: '-',
                default:
                    '<code>true</code>. Can be changed via <code>defaultCompatFallthrough</code> config option.',
            },
            formProps.idOnInput,
            formProps.expanded,
            formProps.rounded,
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
                name: 'header',
                description: 'Header',
                props: '—',
            },
            {
                name: 'trigger',
                description: 'Trigger',
                props: '<code>active: Boolean</code>',
            },
        ],
        events: [
            {
                name: '<code>update:modelValue</code>',
                description: 'Triggers when the value of datepicker is changed',
                parameters: '<code>value: Date | Date[] | null</code>',
            },
            {
                name: '<code>active-change</code>',
                description: 'Triggers when the datepicker visibility (active state) changes',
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
            {
                name: '<code>range-start</code>',
                description:
                    'Triggers when user starts selecting a date range (Only when <b>range</b> prop is set)',
                parameters: '<code>date: Date</code>',
            },
            {
                name: '<code>range-end</code>',
                description:
                    'Triggers when user ends selecting a date range (Only when <b>range</b> prop is set)',
                parameters: '<code>date: Date</code>',
            },
            {
                name: '<code>week-number-click</code>',
                description:
                    'Triggers when user click on week number (Only when <b>show-week-number</b> and <b>week-number-clickable</b> props are set)',
                parameters: '<code>week: Number</code>',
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
            {
                name: '<code>togglePicker</code>',
                description: 'Toggle datepicker visibility with explicit active state',
                parameters: '<code>active: Boolean</code>',
            },
        ],
    },
]
