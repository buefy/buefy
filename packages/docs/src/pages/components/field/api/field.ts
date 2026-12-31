export default [
    {
        props: [
            {
                name: '<code>type</code>',
                description:
                    'Type (color) of the field and help message, also adds a matching icon, optional. Used by Input, Select and Autocomplete. <code>is-danger</code> also marks the form components as invalid for screen readers.',
                type: 'String, Object',
                values: `<code>is-white</code>, <code>is-black</code>, <code>is-light</code>,
                    <code>is-dark</code>, <code>is-primary</code>, <code>is-info</code>, <code>is-success</code>,
                    <code>is-warning</code>, <code>is-danger</code>,
                    and any other colors you've added with <code>$custom-colors</code> in Sass`,
                default: '—',
            },
            {
                name: '<code>label</code>',
                description:
                    'Field label. Belongs to the only text input, select or picker inside the field, or names the field as a group.',
                type: 'String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>label-for</code>',
                description:
                    'Same as native <code>for</code> set on the label, instead of the automatic link to the form component. A form control inside the field with this <code>id</code> receives it on its native element (input, textarea, or select) whenever one is rendered, even with <code>compat-fallthrough</code>.',
                type: 'String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>custom-class</code>',
                description: 'CSS classes to be applied on field label',
                type: 'String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>message</code>',
                description:
                    'Help message text. Describes the form components inside the field for screen readers.',
                type: 'String, Object, Array<String>, Array<Object>',
                values: '—',
                default: '—',
            },
            {
                name: '<code>grouped</code>',
                description:
                    'Direct child components/elements of Field will be grouped horizontally (see which ones at the top of the page). Do not mix with <code>horizontal</code> because there is an issue that the validation error cannot be reset once it is set if combined with <code>horizontal</code>.',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>group-multiline</code>',
                description: 'Allow controls to fill up multiple lines, making it responsive',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>position</code>',
                description: 'Which position should the addons appear, optional',
                type: 'String',
                values: '<code>is-centered</code>, <code>is-right</code>',
                default: '—',
            },
            {
                name: '<code>addons</code>',
                description: 'Field automatically attach controls together',
                type: 'Boolean',
                values: '—',
                default: '<code>true</code>',
            },
            {
                name: '<code>expanded</code>',
                description: 'Makes the field take up the full width available',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>horizontal</code>',
                description:
                    'Group label and control on the same line for horizontal forms. Do not mix with <code>grouped</code> because there is an issue that the validation error cannot be reset once it is set if combined with <code>grouped</code>.',
                type: 'Boolean',
                values: '—',
                default: '<code>false</code>',
            },
            {
                name: '<code>label-position</code>',
                description: 'Position of label',
                type: 'String',
                values: '<code>inside</code>, <code>on-border</code>',
                default: '-',
            },
        ],
        slots: [
            {
                name: 'default',
                description: 'Main content area where form controls are placed',
                props: '—',
            },
            {
                name: '<code>label</code>',
                description: 'Custom label',
                props: '-',
            },
            {
                name: '<code>message</code>',
                description: 'Custom message',
                props: '<code>messages: [string]</code>',
            },
        ],
    },
]
