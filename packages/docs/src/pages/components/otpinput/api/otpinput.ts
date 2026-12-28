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
                name: '<code>icon</code>',
                description: 'Icon name to be added',
                type: 'String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>icon-pack</code>',
                description: 'Icon pack to use',
                type: 'String',
                values: '<code>mdi</code>, <code>fa</code>, <code>fas</code>, <code>far</code>, <code>fad</code>, <code>fal</code>',
                default: 'Uses global config <code>defaultIconPack</code>',
            },
            {
                name: '<code>maxlength</code>',
                description: 'Maximum length of the native input value',
                type: 'String, Number',
                values: '—',
                default: '—',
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
                name: '<code>locale</code>',
                description: 'Locale used for validation messages',
                type: 'String, Array',
                values: '—',
                default: 'Uses global config <code>defaultLocale</code>',
            },
            {
                name: '<code>status-icon</code>',
                description: 'Show status icon using field and variant prop',
                type: 'Boolean',
                values: '—',
                default:
                    '<code>true</code>. Can be changed via <code>defaultStatusIcon</code> config option.',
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
                description: 'Triggers when the code changes',
                parameters: '<code>value: String</code>',
            },
            {
                name: '<code>complete</code>',
                description: 'Triggers when a complete code is entered',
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
