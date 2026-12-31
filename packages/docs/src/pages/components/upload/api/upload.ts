import { formEvents, formProps, noEffect } from '../../../../data/formApi'

export default [
    {
        props: [
            {
                name: '<code>v-model</code>',
                description: 'Binding value',
                type: 'File, Array<File>',
                values: '—',
                default: '—',
            },
            {
                name: '<code>drag-drop</code>',
                description: 'Accepts drag & drop and change its style',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>type</code>',
                description: 'Type (color) of the drag area when hovered',
                type: 'String',
                values: `<code>is-white</code>, <code>is-black</code>, <code>is-light</code>,
                    <code>is-dark</code>, <code>is-primary</code>, <code>is-info</code>, <code>is-success</code>,
                    <code>is-warning</code>, <code>is-danger</code>,
                    and any other colors you've added with <code>$custom-colors</code> in Sass`,
                default: '<code>is-primary</code>',
            },
            {
                name: '<code>disabled</code>',
                description: 'Same as native <code>disabled</code>',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>name</code>',
                description: 'Same as native <code>name</code>',
                type: 'String',
                values: '—',
                default: '-',
            },
            {
                name: '<code>required</code>',
                description: 'Same as native <code>required</code>',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>accept</code>',
                description: 'Same as native <code>accept</code>',
                type: 'String',
                values: '—',
                default: '-',
            },
            { ...formProps.loading, description: 'Add the loading state to the drag & drop area' },
            {
                name: '<code>multiple</code>',
                description:
                    'Same as native, also push new item to <code>v-model</code> instead of replacing',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>native</code>',
                description:
                    'Replace last chosen files every time (like native file input element)',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            { ...formProps.expanded, description: 'Upload will be expanded (full-width)' },
            { ...formProps.rounded, description: 'Upload will be rounded' },
            {
                name: '<code>compat-fallthrough</code>',
                description:
                    'Whether the <code>class</code>, <code>style</code>, and <code>id</code> attributes are applied to the root &lt;label&gt; element or the underlying &lt;input&gt; element. If <code>true</code>, they are applied to the root &lt;label&gt; element, which is compatible with Buefy for Vue 2. An <code>id</code> that the <code>label-for</code> of the parent &lt;b-field&gt; points at goes to the native element instead when one is rendered, so the label is associated with it.',
                type: 'Boolean',
                values: '-',
                default:
                    '<code>true</code>. Can be changed via the <code>defaultCompatFallthrough</code> config option.',
            },
            formProps.idOnInput,
            noEffect(formProps.size),
            noEffect(formProps.icon),
            noEffect(formProps.iconPack),
            noEffect(formProps.maxlength),
            formProps.useHtml5Validation,
            formProps.validationMessage,
            noEffect(formProps.locale),
            noEffect(formProps.statusIcon),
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
                description:
                    'Triggers when the file list is changed, by the file dialog or by a drop with <code>drag-drop</code>. Listen to this event (or use <code>v-model</code>) instead of <code>input</code>, which is the native event of the underlying &lt;input&gt; element and does not fire on a drop.',
                parameters: '<code>value: File</code> or <code>File[]</code>',
            },
            {
                name: '<code>change</code>',
                description:
                    'Native change event that bubbles up from the underlying input element',
                parameters: '<code>event: Event</code>',
            },
            {
                name: '<code>invalid</code>',
                description: 'Triggers when a file is rejected due to type validation',
                parameters: '—',
            },
            {
                ...formEvents.focus,
                description:
                    'Never emitted. Listen to <code>@focusin</code> on an element around it.',
            },
            {
                ...formEvents.blur,
                description:
                    'Never emitted. Listen to <code>@focusout</code> on an element around it.',
            },
        ],
        slots: [
            {
                name: 'default',
                description: 'Upload button/content area',
                props: '—',
            },
        ],
        methods: [
            {
                name: '<code>checkHtml5Validity</code>',
                description:
                    'Check validation of HTML5 (add the message and type/color), also updates the <code>isValid</code> property',
                return: '<code>isValid: Boolean</code>',
            },
        ],
    },
]
