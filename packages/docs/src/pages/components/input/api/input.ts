import { formProps, noEffect } from '../../../../data/formApi'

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
                name: '<code>lazy</code>',
                description: "Makes the binding lazy. Note: <code>v-model.lazy</code> won't work",
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>type</code>',
                description: 'Input type, like native',
                type: 'String',
                values: 'Any native input type, and <code>textarea</code>',
                default: '<code>text</code>',
            },
            formProps.size,
            formProps.expanded,
            {
                name: '<code>password-reveal</code>',
                description: 'Add the reveal password functionality',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            formProps.loading,
            formProps.iconPack,
            formProps.icon,
            {
                name: '<code>icon-right</code>',
                description: 'Icon name to be added on the right side',
                type: 'String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>icon-clickable</code>',
                description: 'Make the icon clickable',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>icon-right-clickable</code>',
                description: 'Make the icon right clickable',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>aria-icon-label</code>',
                description: `Accessible name of the left icon when it is clickable. The name of the icon if you leave it out.`,
                type: 'String',
                values: '—',
                default: `—`,
            },
            {
                name: '<code>aria-icon-right-label</code>',
                description: `Accessible name of the right icon when it is clickable. The name of the icon if you leave it out.`,
                type: 'String',
                values: '—',
                default: `—`,
            },
            {
                name: '<code>aria-password-reveal-label</code>',
                description: `Accessible name of the button that reveals the password. It has to fit both states, because screen readers add whether the button is pressed.`,
                type: 'String',
                values: '—',
                default: `<code>Show password</code>. Can be changed via <code>defaultInputAriaPasswordRevealLabel</code> config option.`,
            },
            {
                name: '<code>icon-right-type</code>',
                description: 'Type (color) for the right icon',
                type: 'String',
                values: `<code>is-white</code>, <code>is-black</code>, <code>is-light</code>,
                    <code>is-dark</code>, <code>is-primary</code>, <code>is-info</code>, <code>is-success</code>,
                    <code>is-warning</code>, <code>is-danger</code>`,
                default: '—',
            },
            formProps.rounded,
            {
                name: '<code>autocomplete</code>',
                description: 'Native HTML5 autocomplete attribute',
                type: 'String',
                values: 'Any valid HTML5 autocomplete value',
                default: 'Uses global config <code>defaultInputAutocomplete</code>',
            },
            formProps.useHtml5Validation,
            noEffect(formProps.locale),
            formProps.statusIcon,
            formProps.maxlength,
            {
                name: '<code>has-counter</code>',
                description: 'Show character counter when <code>maxlength</code> prop is passed',
                type: 'Boolean',
                values: '—',
                default: '<code>true</code>',
            },
            {
                name: '<code>custom-class</code>',
                description: 'CSS classes to be applied on input',
                type: 'String',
                values: '—',
                default: '—',
            },
            formProps.validationMessage,
            {
                name: '<code>compat-fallthrough</code>',
                description:
                    'Whether <code>class</code>, <code>style</code>, and <code>id</code> attributes are applied to the root &lt;div&gt;, or either of &lt;input&gt; or &lt;textarea&gt; element. If <code>true</code>, they are applied to the root &lt;div&gt; element, which is compatible with Vue 2. An <code>id</code> that the <code>label-for</code> of the parent &lt;b-field&gt; points at goes to the native element instead when one is rendered, so the label is associated with it.',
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
                description: 'Triggers when the value is changed (Vue 3 v-model event)',
                parameters: '<code>value: String|Number</code>',
            },
            {
                name: '<code>input</code>',
                description: 'Native input event that bubbles up from the underlying input element',
                parameters: '<code>event: Event</code>',
            },
            {
                name: '<code>change</code>',
                description:
                    'Native change event that bubbles up from the underlying input element',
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
                name: '<code>icon-click</code>',
                description: 'Triggers when the icon is clickable and have been clicked',
                parameters: '<code>event: $event</code>',
            },
            {
                name: '<code>icon-right-click</code>',
                description: 'Triggers when the right icon is clickable and have been clicked',
                parameters: '<code>event: $event</code>',
            },
            {
                name: 'Any native event',
                description:
                    'Listeners such as <code>@click</code> are added to the underlying &lt;input&gt; or &lt;textarea&gt; element, not to the icons',
                parameters: '<code>event: Event</code>',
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
        ],
    },
]
