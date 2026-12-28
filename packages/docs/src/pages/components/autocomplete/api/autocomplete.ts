import { formEvents, formProps, noEffect } from '../../../../data/formApi'

export default [
    {
        props: [
            {
                name: '<code>v-model</code>',
                description: 'Binding value',
                type: 'String, Number',
                values: '—',
                default: '—',
            },
            {
                name: '<code>data</code>',
                description: 'Options / suggestions',
                type: 'Array<String>, Array<Number>, Array<Object>',
                values: '—',
                default: '<code>[]</code>',
            },
            {
                name: '<code>field</code>',
                description:
                    'Property of the object (if <code>data</code> is array of objects) to use as display text, and to keep track of selected option',
                type: 'String',
                values: '—',
                default: '<code>value</code>',
            },
            {
                name: '<code>custom-formatter</code>',
                description:
                    'Function to format an option to a string for display in the input as alternative to <code>field</code> prop)',
                type: 'Function',
                values: '—',
                default: '',
            },
            {
                name: '<code>group-field</code>',
                description:
                    'Property of the object (if <code>data</code> is array of objects) to use as display text of group',
                type: 'String',
                values: '—',
                default: '',
            },
            {
                name: '<code>group-options</code>',
                description:
                    'Property of the object (if <code>data</code> is array of objects) to use as key to get items array of each group, optional',
                type: 'String',
                values: '—',
                default: '',
            },
            {
                name: '<code>clear-on-select</code>',
                description: 'Clear input text on select',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>open-on-focus</code>',
                description: 'Open dropdown list on focus',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>keep-first</code>',
                description:
                    'The first option will always be pre-selected (easier to just hit enter or tab)',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            formProps.size,
            formProps.expanded,
            formProps.loading,
            formProps.rounded,
            formProps.icon,
            formProps.iconPack,
            {
                name: '<code>confirm-keys</code>',
                description:
                    'Array of keys (https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/key/Key_Values) which will select the highlighted option while the list is open (default tab and enter)',
                type: 'Array',
                values: '—',
                default: '<code>["Tab", "Enter"]</code>',
            },
            {
                name: '<code>clearable</code>',
                description: 'Add a button to clear the inputed text',
                type: 'Boolean',
                values: '—',
                default: 'false',
            },
            {
                name: '<code>icon-right</code>',
                description: 'Icon name to be added on the right side',
                type: 'String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>icon-right-clickable</code>',
                description: 'Makes the right icon clickable',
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
            {
                name: '<code>aria-clear-label</code>',
                description: `Accessible name of the <code>clearable</code> icon`,
                type: 'String',
                values: '—',
                default: `<code>Clear</code>. Can be changed via <code>defaultAutocompleteAriaClearLabel</code> config option.`,
            },
            formProps.maxlength,
            {
                name: '<code>check-infinite-scroll</code>',
                description:
                    'Makes the component check if list reached scroll end and emit <code>infinite-scroll</code> event.',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>keep-open</code>',
                description: 'Keeps the dropdown open after selection',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>max-height</code>',
                description: 'Max height of dropdown content',
                type: 'String, Number',
                values: '—',
                default: '<code>200px</code>',
            },
            {
                name: '<code>dropdown-position</code>',
                description: 'Position of dropdown',
                type: 'String',
                values: '<code>top</code>, <code>bottom</code>, <code>auto</code>',
                default: '<code>auto</code>',
            },
            {
                name: '<code>append-to-body</code>',
                description: 'Append autocomplete content to body (prevents event bubbling)',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>render-on-open</code>',
                description:
                    'Render the options when the list opens for the first time, not with the page. The <code>header</code>, <code>footer</code> and <code>empty</code> slots are always rendered. See <code>render-on-open</code> on the Dropdown page for what else changes',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>select-on-click-outside</code>',
                description:
                    'Trigger the <code>@select</code> event for the first pre-selected option when clicking outside while the list is open, and <code>keep-first</code> is enabled',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>selectable-header</code>',
                description: 'Allows the header in the autocomplete to be selectable',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>selectable-footer</code>',
                description: 'Allows the footer in the autocomplete to be selectable',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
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
            {
                name: '<code>type</code>',
                description:
                    'Input type. With <code>textarea</code>, Enter adds a new line if no item is highlighted, and Shift+Enter always does. The up and down arrow keys move the cursor while the list is closed',
                type: 'String',
                values: '—',
                default: '<code>text</code>',
            },
            {
                name: '<code>autocomplete</code>',
                description: 'Native HTML5 autocomplete attribute',
                type: 'String',
                values: '—',
                default: '<code>off</code>',
            },
            formProps.useHtml5Validation,
            formProps.validationMessage,
            noEffect(formProps.locale),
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
                description: '',
                props: '<code>option: String|Object</code>, <code>index: Number</code>',
            },
            {
                name: '<code>empty</code>',
                description: 'Show like an option if <code>data</code> array prop is empty',
                props: '—',
            },
            {
                name: '<code>header</code>',
                description: 'Show a custom header as first option',
                props: '—',
            },
            {
                name: '<code>footer</code>',
                description: 'Show a custom footer as last option',
                props: '—',
            },
            {
                name: '<code>group</code>',
                description: 'Control how the group header is output',
                props: '—',
            },
        ],
        events: [
            {
                name: '<code>update:modelValue</code>',
                description: 'Triggers when the value is changed (Vue 3 v-model event)',
                parameters: '<code>value: String|Number</code>',
            },
            {
                name: '<code>input</code>',
                description: 'Native input event that bubbles up from the underlying input element',
                parameters: '<code>event: Event</code>',
            },
            {
                name: '<code>select</code>',
                description: 'Triggers when an option is selected or unset',
                parameters: '<code>option: String|Number|Object, event: $event</code>',
            },
            formEvents.focus,
            formEvents.blur,
            {
                name: '<code>typing</code>',
                description: 'Triggers when user is typing',
                parameters: '<code>value: String</code>',
            },
            {
                name: '<code>active</code>',
                description: 'Triggers when dropdown is active',
                parameters: '<code>value: Boolean</code>',
            },
            {
                name: '<code>click-outside</code>',
                description: 'Triggers on a click outside while the list is open',
                parameters: '—',
            },
            {
                name: '<code>icon-click</code>',
                description: 'Triggers when the left icon is clicked',
                parameters: '<code>event: MouseEvent</code>',
            },
            {
                name: '<code>icon-right-click</code>',
                description: 'Triggers when the right icon is clicked',
                parameters: '<code>event: MouseEvent</code>',
            },
            {
                name: 'Any native event',
                description:
                    'Listeners such as <code>@click</code> are added to the underlying input element, not to the list or the icons',
                parameters: '<code>event: Event</code>',
            },
            {
                name: '<code>infinite-scroll</code>',
                description: 'Triggers when <code>.dropdown-list</code> has reached scroll end',
                parameters: '—',
            },
            {
                name: '<code>select-header</code>',
                description: 'Triggers when the header slot is selected',
                parameters: '<code>event: $event</code>',
            },
            {
                name: '<code>select-footer</code>',
                description: 'Triggers when the footer slot is selected',
                parameters: '<code>event: $event</code>',
            },
        ],
        methods: [
            {
                name: '<code>checkHtml5Validity</code>',
                description:
                    'Check validation of HTML5 (add the message and type/color), also updates the <code>isValid</code> property',
                return: '<code>isValid: Boolean</code>',
            },
            {
                name: '<code>focus</code>',
                description: 'Set focus (internally uses the native <code>.select()</code> method)',
                return: '—',
            },
            {
                name: '<code>setSelected(selected: Any)</code>',
                description:
                    'Select an option by an object (same type of <code>data</code> property)',
                return: '—',
            },
        ],
    },
]
