import { formProps, noEffect } from '../../../../data/formApi'

export default [
    {
        props: [
            {
                name: '<code>v-model</code>',
                description: 'Binding value',
                type: 'Any',
                values: '—',
                default: '—',
            },
            formProps.size,
            {
                name: '<code>placeholder</code>',
                description: 'Text when nothing is selected',
                type: 'String',
                values: '—',
                default: '—',
            },
            formProps.loading,
            { ...formProps.expanded, description: 'Select will be expanded (full-width)' },
            formProps.icon,
            formProps.iconPack,
            {
                name: '<code>native-size</code>',
                description: 'Same as native <code>size</code>',
                type: 'String, Number',
                values: '—',
                default: '—',
            },
            {
                name: '<code>multiple</code>',
                description: 'Same as native <code>multiple</code>',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            formProps.rounded,
            noEffect(formProps.maxlength),
            formProps.useHtml5Validation,
            formProps.validationMessage,
            noEffect(formProps.locale),
            noEffect(formProps.statusIcon),
            {
                name: '<code>compat-fallthrough</code>',
                description:
                    'Whether the <code>class</code>, <code>style</code>, and <code>id</code> attributes are applied to the root &lt;div&gt; element or the underlying &lt;select&gt; element. If <code>true</code>, they are applied to the root &lt;div&gt; element, which is compatible with Buefy for Vue 2. An <code>id</code> that the <code>label-for</code> of the parent &lt;b-field&gt; points at goes to the native element instead when one is rendered, so the label is associated with it.',
                type: 'Boolean',
                values: '-',
                default:
                    '<code>true</code>. Can be changed via the <code>defaultCompatFallthrough</code> config option.',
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
                description: 'Triggers when value is changed',
                parameters: '<code>value: Any</code>',
            },
            {
                name: '<code>change</code>',
                description:
                    'Native change event that bubbles up from the underlying select element',
                parameters: '<code>event: Event</code>',
            },
            {
                name: '<code>focus</code>',
                description: 'Triggers when input has received focus',
                parameters: '<code>event: $event</code>',
            },
            {
                name: '<code>blur</code>',
                description: 'Triggers when input has lost focus',
                parameters: '<code>event: $event</code>',
            },
            {
                name: 'Any native event',
                description:
                    'Listeners such as <code>@click</code> are added to the underlying &lt;select&gt; element, not to the icon',
                parameters: '<code>event: Event</code>',
            },
        ],
        slots: [
            {
                name: '<code>default</code>',
                description: 'Option elements for the select',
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
            {
                name: '<code>focus</code>',
                description: 'Set focus',
                return: '—',
            },
        ],
    },
]
