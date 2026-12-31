import { formProps } from '../../../../data/formApi'

export default [
    {
        props: [
            {
                name: '<code>type</code>',
                description: 'Type (color) of the switch, optional',
                type: 'String',
                values: `<code>is-white</code>, <code>is-black</code>, <code>is-light</code>,
                    <code>is-dark</code>, <code>is-primary</code>, <code>is-info</code>, <code>is-success</code>,
                    <code>is-warning</code>, <code>is-danger</code>,
                    and any other colors you've added with <code>$custom-colors</code> in Sass`,
                default: '—',
            },
            {
                name: '<code>passive-type</code>',
                description: 'Type (color) of the switch when switch is passive, optional',
                type: 'String',
                values: `<code>is-white</code>, <code>is-black</code>, <code>is-light</code>,
                    <code>is-dark</code>, <code>is-primary</code>, <code>is-info</code>, <code>is-success</code>,
                    <code>is-warning</code>, <code>is-danger</code>,
                    and any other colors you've added with <code>$custom-colors</code> in Sass`,
                default: '—',
            },
            {
                name: '<code>v-model</code>',
                description: 'Binding value',
                type: 'Any',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>native-value</code>',
                description: 'Same as native <code>value</code>',
                type: 'Any',
                values: '—',
                default: '—',
            },
            {
                name: '<code>true-value</code>',
                description: `Overrides the returned value when it's checked`,
                type: 'Any',
                values: '—',
                default: '<code>true</code>',
            },
            {
                name: '<code>false-value</code>',
                description: `Overrides the returned value when it's not checked`,
                type: 'Any',
                values: '—',
                default: '<code>false</code>',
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
                default: '—',
            },
            {
                name: '<code>size</code>',
                description: 'Size  of the control, optional',
                type: 'String',
                values: '<code>is-small</code>, <code>is-medium</code>, <code>is-large</code>',
                default: '—',
            },
            {
                name: '<code>rounded</code>',
                description: 'Rounded style',
                type: 'Boolean',
                values: '—',
                default: '<code>true</code>',
            },
            {
                name: '<code>outlined</code>',
                description: 'Outlined style',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>aria-labelledby</code>',
                description:
                    'Accessibility label to establish relationship between the switch and control label',
                type: 'String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>required</code>',
                description: 'Same as native <code>required</code>',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>left-label</code>',
                description: 'Label is shown on the left side',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            formProps.idOnInput,
        ],
        events: [
            {
                name: '<code>update:modelValue</code>',
                description: 'Triggers when the value of the switch is changed',
                parameters: '<code>value: Boolean</code>',
            },
            {
                name: '<code>change</code>',
                description:
                    'Native change event that bubbles up from the underlying input element',
                parameters: '<code>event: Event</code>',
            },
            {
                name: 'Any native event',
                description:
                    'Listeners such as <code>@click</code> are added to the root &lt;label&gt; element',
                parameters: '<code>event: Event</code>',
            },
        ],
        slots: [
            {
                name: 'default',
                description: 'Switch label',
                props: '—',
            },
        ],
        methods: [
            {
                name: '<code>focus</code>',
                description: 'Focus the switch',
                return: 'void',
            },
        ],
    },
]
