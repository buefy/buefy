import { formProps } from '../../../../data/formApi'

export default [
    {
        title: 'Checkbox',
        props: [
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
                name: '<code>indeterminate</code>',
                description: 'Same as native <code>indeterminate</code>',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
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
                name: '<code>required</code>',
                description: 'Same as native <code>required</code>',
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
                name: '<code>type</code>',
                description: 'Type (color) of the control, optional',
                type: 'String',
                values: `<code>is-white</code>, <code>is-black</code>, <code>is-light</code>,
                    <code>is-dark</code>, <code>is-primary</code>, <code>is-info</code>, <code>is-success</code>,
                    <code>is-warning</code>, <code>is-danger</code>,
                    and any other colors you've added with <code>$custom-colors</code> in Sass`,
                default: '—',
            },
            {
                name: '<code>aria-labelledby</code>',
                description:
                    'The <code>id</code> of what names the checkbox, or several ids with spaces between them. A checkbox with a text gives that text the <code>id</code>, unless there are several',
                type: 'String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>input-id</code>',
                description:
                    'String to set the inner input id. With <code>id-on-input</code>, an <code>id</code> then stays on the root element.',
                type: 'String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>autocomplete</code>',
                description: 'Native HTML5 autocomplete attribute',
                type: 'String',
                values: '—',
                default: '<code>on</code>',
            },
            formProps.idOnInput,
        ],
        slots: [
            {
                name: 'default',
                description: 'Label content for the checkbox',
                props: '—',
            },
        ],
        events: [
            {
                name: '<code>update:modelValue</code>',
                description: 'Triggers when the value of checkbox is changed (Vue 3 v-model event)',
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
        methods: [
            {
                name: '<code>focus()</code>',
                description: 'Set focus on the checkbox input',
                return: '—',
            },
        ],
    },
    {
        title: 'Button',
        props: [
            {
                name: '<code>v-model</code>',
                description: 'Binding value',
                type: 'Any',
                values: '—',
                default: '—',
            },
            {
                name: '<code>native-value</code>',
                description: 'Same as native <code>value</code>',
                type: 'Any',
                values: '—',
                default: '—',
            },
            {
                name: '<code>type</code>',
                description: 'Type (color) of the button <strong>when checked</strong>',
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
                name: '<code>required</code>',
                description: 'Same as native <code>required</code>',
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
                description: 'Size of the button, optional',
                type: 'String',
                values: '<code>is-small</code>, <code>is-medium</code>, <code>is-large</code>',
                default: '—',
            },
            {
                name: '<code>expanded</code>',
                description: 'Checkbox button will be expanded (full-width)',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            formProps.idOnInput,
        ],
        slots: [
            {
                name: 'default',
                description: 'Button content for the checkbox button',
                props: '—',
            },
        ],
        events: [
            {
                name: '<code>update:modelValue</code>',
                description:
                    'Triggers when the value of checkbox button is changed (Vue 3 v-model event)',
                parameters: '<code>value: Any</code>',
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
                    'Listeners such as <code>@click</code> are added to the root &lt;div&gt; element',
                parameters: '<code>event: Event</code>',
            },
        ],
        methods: [
            {
                name: '<code>focus()</code>',
                description: 'Set focus on the checkbox button input',
                return: '—',
            },
        ],
    },
]
