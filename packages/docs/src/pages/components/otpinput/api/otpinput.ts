import { formProps } from '../../../../data/formApi'

export default [
    {
        props: [
            {
                name: '<code>v-model</code>',
                description:
                    'OTP code as a string; leading zeroes are preserved. <code>null</code> is treated as an empty code.',
                type: 'String | null',
                values: '—',
                default: '<code>""</code>',
            },
            {
                name: '<code>length</code>',
                description: 'Number of characters in the code',
                type: 'Number',
                values: 'Positive integer',
                default: '<code>6</code>',
            },
            {
                name: '<code>mode</code>',
                description:
                    'Allowed characters. Other characters are removed when entered or pasted.',
                type: 'String',
                values: '<code>numeric</code>, <code>alphanumeric</code>',
                default: '<code>numeric</code>',
            },
            {
                name: '<code>disabled</code>',
                description: 'Disable the input',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>readonly</code>',
                description: 'Make the input read-only',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>size</code>',
                description: 'Vertical size of the input',
                type: 'String',
                values: '<code>is-small</code>, <code>is-medium</code>, <code>is-large</code>',
                default: '—',
            },
            {
                name: '<code>rounded</code>',
                description: 'Make the digit boxes fully rounded',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>expanded</code>',
                description: 'Fill the width of the parent and expand the boxes',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>loading</code>',
                description: 'Show a loading indicator beside the boxes',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>use-html5-validation</code>',
                description: 'Enable HTML5 native validation',
                type: 'Boolean',
                values: '—',
                default:
                    '<code>true</code>. Can be changed via <code>defaultUseHtml5Validation</code> config option.',
            },
            {
                name: '<code>validation-message</code>',
                description: 'Message shown when HTML5 validation fails',
                type: 'String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>compat-fallthrough</code>',
                description:
                    'Whether class, style, and id attributes are applied to the root element or the native input',
                type: 'Boolean',
                values: '—',
                default:
                    '<code>true</code>. Can be changed via <code>defaultCompatFallthrough</code> config option.',
            },
            formProps.idOnInput,
            {
                name: 'Any native attribute',
                description:
                    'Attributes such as <code>name</code>, <code>required</code> and <code>aria-label</code> are added to the underlying &lt;input&gt; element. <code>autocomplete</code>, <code>inputmode</code> and <code>pattern</code> replace the values that Buefy sets. <code>maxlength</code> has no effect: use <code>length</code>.',
                type: '—',
                values: '—',
                default: '—',
            },
        ],
        events: [
            {
                name: '<code>update:modelValue</code>',
                description:
                    'Triggers when the user changes the code, when a value of the app has characters that are not allowed or is too long, when a new <code>length</code> or <code>mode</code> shortens the code, and when a reset of the form changes it. To set your own code in a reset, use <code>@reset.prevent</code> on the form',
                parameters: '<code>value: String</code>',
            },
            {
                name: '<code>complete</code>',
                description:
                    'Triggers when the user has entered all characters, and again each time they change a full code to another one. It does not trigger when the app sets the value',
                parameters: '<code>value: String</code>',
            },
            {
                name: '<code>focus</code>',
                description: 'Triggers when the input receives focus',
                parameters: '<code>event: Event</code>',
            },
            {
                name: '<code>blur</code>',
                description: 'Triggers when the input loses focus',
                parameters: '<code>event: Event</code>',
            },
            {
                name: 'Any native event',
                description:
                    'Listeners such as <code>@keydown</code> are added to the underlying &lt;input&gt; element',
                parameters: '<code>event: Event</code>',
            },
        ],
        methods: [
            {
                name: '<code>focus</code>',
                description: 'Focus the native input',
                return: '—',
            },
            {
                name: '<code>checkHtml5Validity</code>',
                description: 'Check the native input validity',
                return: '<code>isValid: Boolean</code>',
            },
        ],
    },
]
