import { formEvents, formProps, noEffect } from '../../../../data/formApi'

export default [
    {
        props: [
            {
                name: '<code>v-model</code>',
                description: 'Binding value',
                type: 'Array<String>, Array<Number>, Array<Object>',
                values: '—',
                default: '<code>[]</code>',
            },
            {
                name: '<code>data</code>',
                description: 'Options of the autocomplete, see Autocomplete',
                type: 'Array',
                values: '—',
                default: '<code>[]</code>',
            },
            {
                name: '<code>disabled</code>',
                description: 'Disables the field and the close buttons of the tags',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                ...formProps.maxlength,
                description: 'Limits the length of each tag, plus character counter',
            },
            {
                name: '<code>maxtags</code>',
                description: 'Limits the number of tags, plus tag counter',
                type: 'Number',
                values: '—',
                default: '—',
            },
            {
                name: '<code>has-counter</code>',
                description:
                    'Show counter when <code>maxlength</code> or <code>maxtags</code> props are passed',
                type: 'Boolean',
                values: '—',
                default: '<code>true</code>',
            },
            {
                name: '<code>type</code>',
                description: 'Type (color) of the tags, optional',
                type: 'String',
                values: `<code>is-white</code>, <code>is-black</code>, <code>is-light</code>,
                    <code>is-dark</code>, <code>is-primary</code>, <code>is-info</code>, <code>is-success</code>,
                    <code>is-warning</code>, <code>is-danger</code>,
                    and any other colors you've added with <code>$custom-colors</code> in Sass`,
                default: '—',
            },
            {
                name: '<code>closeType</code>',
                description: 'Type (color) of the close icon, optional',
                type: 'String',
                values: `<code>is-white</code>, <code>is-black</code>, <code>is-light</code>,
                    <code>is-dark</code>, <code>is-primary</code>, <code>is-info</code>, <code>is-success</code>,
                    <code>is-warning</code>, <code>is-danger</code>,
                    and any other colors you've added with <code>$custom-colors</code> in Sass`,
                default: '-',
            },
            { ...formProps.size, description: 'Tag and input size, optional' },
            { ...formProps.rounded, description: 'Makes the tags rounded, optional' },
            {
                name: '<code>attached</code>',
                description:
                    'Makes the tags attached instead of having an appended delete button, optional',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>ellipsis</code>',
                description:
                    'Adds ellipsis on tags to not overflow the text. Title is then added to the tag with full text',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>closable</code>',
                description: 'Add close/delete button to the tag',
                type: 'Boolean',
                values: '—',
                default: '<code>true</code>',
            },
            {
                name: '<code>aria-close-label</code>',
                description: 'Accessibility label for the close button',
                type: 'String',
                values: '—',
                default: '<code>Remove</code>',
            },
            {
                name: '<code>field</code>',
                description:
                    'Property of the object (if <code>data</code> is array of objects) to use as display text',
                type: 'String',
                values: '—',
                default: '<code>value</code>',
            },
            {
                name: '<code>autocomplete</code>',
                description:
                    'Add autocomplete feature (if <code>true</code>, any Autocomplete props may be used too)',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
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
                name: '<code>allow-new</code>',
                description: 'When <code>autocomplete</code>, it allow to add new tags',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>open-on-focus</code>',
                description: 'Opens a dropdown with choices when the input field is focused',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>keep-open</code>',
                description: 'Keep the dropdown list open after selecting',
                type: 'Boolean',
                values: '—',
                default: '<code>true</code>',
            },
            {
                name: '<code>keep-first</code>',
                description: 'Keep the first option selected',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>select-on-click-outside</code>',
                description:
                    'Add the first pre-selected option when clicking outside while the list is open, and <code>keep-first</code> is enabled. With <code>allow-new</code>, the typed text is added if no option matches or the list is closed',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>native-autocomplete</code>',
                description:
                    'Same as native <code>autocomplete</code> options to use in HTML5 validation',
                type: 'String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>remove-on-keys</code>',
                description: 'Allow removing last tag when pressing given keys, if input is empty',
                type: 'Array',
                values: '—',
                default: '<code>["Backspace"]</code>',
            },
            {
                name: '<code>confirm-keys</code>',
                description:
                    'Array of keys (https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/key/Key_Values) which will add a tag when typing (default comma, tab and enter)',
                type: 'Array',
                values: '—',
                default: '<code>[",", "Tab", "Enter"]</code>',
            },
            {
                name: '<code>on-paste-separators</code>',
                description: 'Array of chars used to split when pasting a new string',
                type: 'Array',
                values: '—',
                default: "<code>[',']</code>",
            },
            {
                name: '<code>before-adding</code>',
                description: 'Function to validate the value of the tag before adding',
                type: 'Function',
                values: '—',
                default: '<code>(tagToAdd) => true</code>',
            },
            {
                name: '<code>allow-duplicates</code>',
                description: 'Allows adding the same tag multiple times',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>create-tag</code>',
                description: 'Function to create tag item to push into v-model (tags)',
                type: 'Function',
                values: '—',
                default: '<code>(tagToAdd) => tagToAdd</code>',
            },
            {
                name: '<code>readonly</code>',
                description: 'Disable input/typing',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>check-infinite-scroll</code>',
                description:
                    'Makes the autocomplete component check if list reached scroll end and emit <code>infinite-scroll</code> event.',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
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
                    'With <code>autocomplete</code>, render the options when the list opens for the first time, not with the page. See <code>render-on-open</code> on the Dropdown page for what else changes',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>compat-fallthrough</code>',
                description:
                    'Whether the <code>class</code>, <code>style</code>, and <code>id</code> attributes are applied to the root &lt;div&gt; element or the underlying &lt;input&gt; element. If <code>true</code>, they are applied to the root &lt;div&gt; element, which is compatible with Buefy for Vue 2. An <code>id</code> that the <code>label-for</code> of the parent &lt;b-field&gt; points at goes to the native element instead when one is rendered, so the label is associated with it.',
                type: 'Boolean',
                values: '-',
                default:
                    '<code>true</code>. Can be changed via the <code>defaultCompatFallthrough</code> config option.',
            },
            formProps.idOnInput,
            {
                name: 'Any other native attribute',
                description: '—',
                type: '—',
                values: '—',
                default: '—',
            },
            formProps.expanded,
            formProps.loading,
            formProps.icon,
            formProps.iconPack,
            formProps.useHtml5Validation,
            formProps.validationMessage,
            noEffect(formProps.locale),
            formProps.statusIcon,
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
                name: '<code>tag</code>',
                description: 'For customizing content in tag item.',
                props: '<code>tag: String|Number|Object</code>',
            },
            {
                name: '<code>selected</code>',
                description: 'For customizing content of selected item.',
                props: '<code>tags: Array</code>',
            },
        ],
        events: [
            {
                name: '<code>update:modelValue</code>',
                description: 'Triggers when tags are added/removed',
                parameters: '<code>value: Array</code>',
            },
            {
                name: '<code>typing</code>',
                description: 'User started typing a tag',
                parameters: '<code>value: String</code>',
            },
            {
                name: '<code>add</code>',
                description: 'Triggers when a tag has been added',
                parameters: '<code>value: String|Object</code>',
            },
            {
                name: '<code>remove</code>',
                description: 'Triggers when a tag has been removed',
                parameters: '<code>value: String|Object</code>',
            },
            {
                name: '<code>infinite-scroll</code>',
                description:
                    'Triggers when the autocomplete <code>.dropdown-list</code> has reached scroll end',
                parameters: '—',
            },
            formEvents.focus,
            formEvents.blur,
        ],
        methods: [
            {
                name: '<code>addTag</code>',
                description: 'Add a tag programmatically',
                parameters: '<code>tag?: String|Object</code>',
                return: 'void',
            },
            {
                name: '<code>removeTag</code>',
                description: 'Remove tag at specific index',
                parameters: '<code>index: Number, event?: Event</code>',
                return: 'String|Object',
            },
            {
                name: '<code>removeLastTag</code>',
                description: 'Remove the last tag',
                return: 'void',
            },
        ],
    },
]
