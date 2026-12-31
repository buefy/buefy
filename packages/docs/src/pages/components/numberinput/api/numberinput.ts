import { formProps, noEffect } from '../../../../data/formApi'

export default [
    {
        props: [
            {
                name: '<code>v-model</code>',
                description: 'Binding value',
                type: 'Number',
                values: '—',
                default: '—',
            },
            {
                name: '<code>type</code>',
                description: 'Type (color) of the control, optional',
                type: 'String',
                values: `<code>is-white</code>, <code>is-black</code>, <code>is-light</code>,
                    <code>is-dark</code>, <code>is-primary</code>, <code>is-info</code>, <code>is-success</code>,
                    <code>is-warning</code>, <code>is-danger</code>,
                    and any other colors you've added with <code>$custom-colors</code> in Sass`,
                default: '<code>is-primary</code>',
            },
            formProps.size,
            formProps.expanded,
            formProps.loading,
            {
                name: '<code>editable</code>',
                description: 'Editable input',
                type: 'Boolean',
                values: '—',
                default: '<code>true</code>',
            },
            formProps.iconPack,
            {
                name: '<code>min</code>',
                description: 'Minimum allowed value',
                type: 'Number, String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>max</code>',
                description: 'Maximum allowed value',
                type: 'Number, String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>step</code>',
                description: 'Incremental number step',
                type: 'Number, String',
                values: '—',
                default: '1',
            },
            {
                name: '<code>min-step</code>',
                description:
                    'Minimum step-size allowed. Input value is validated to be integer multiple of <code>min-step</code>',
                type: 'Number, String',
                values: '—',
                default: 'Defaults to value of <code>step</code>',
            },
            {
                name: '<code>exponential</code>',
                description: 'The factor of incrementation on long press',
                type: 'Boolean, Number',
                values: 'Between <code>0</code> excluded and <code>10</code>, setting to <code>true</code> is equivalent to passing <code>true</code>',
                default: 'false',
            },
            {
                name: '<code>controls</code>',
                description: 'Show controls (+/-)',
                type: 'Boolean',
                values: '—',
                default: '<code>true</code>',
            },
            {
                name: '<code>controls-rounded</code>',
                description: 'Show rounded controls',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>controls-position</code>',
                description: 'Position of controls',
                type: 'String',
                values: '<code>compact</code>',
                default: '—',
            },
            {
                name: '<code>controls-alignment</code>',
                description: 'Alignment of controls',
                type: 'String',
                values: '<code>left</code>, <code>right</code>, <code>center</code>',
                default: '<code>center</code>',
            },
            {
                name: '<code>aria-minus-label</code>',
                description: 'Accessibility label for the minus button.',
                type: 'String',
                values: '—',
                default: '<code>Decrease</code>',
            },
            {
                name: '<code>aria-plus-label</code>',
                description: 'Accessibility label for the plus button.',
                type: 'String',
                values: '—',
                default: '<code>Increase</code>',
            },
            {
                name: '<code>long-press</code>',
                description:
                    'Long press on the plus or minus button will increment/decrement the input value.',
                type: 'Boolean',
                values: '—',
                default: '<code>true</code>',
            },
            {
                name: '<code>disabled</code>',
                description: 'Same as native disabled',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>placeholder</code>',
                description: 'Same as native placeholder',
                type: 'Number, String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>autocomplete</code>',
                description: 'Same as native autocomplete',
                type: 'String',
                values: '—',
                default: '—',
            },
            formProps.rounded,
            noEffect(formProps.maxlength),
            formProps.useHtml5Validation,
            formProps.validationMessage,
            noEffect(formProps.locale),
            formProps.statusIcon,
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
            formProps.icon,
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
                parameters: '<code>value: Number|null</code>',
            },
            {
                name: '<code>input</code>',
                description:
                    'Native input event of the underlying &lt;input&gt; element. The plus and minus buttons do not trigger it, <code>update:modelValue</code> covers both',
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
                    'Listeners such as <code>@click</code> are added to the underlying &lt;input&gt; element, not to the plus and minus buttons',
                parameters: '<code>event: Event</code>',
            },
        ],
        methods: [
            {
                name: '<code>increment</code>',
                description: 'Programmatically increment the input value by the step amount',
                return: '—',
            },
            {
                name: '<code>decrement</code>',
                description: 'Programmatically decrement the input value by the step amount',
                return: '—',
            },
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
