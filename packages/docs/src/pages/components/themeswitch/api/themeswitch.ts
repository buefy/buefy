export default [
    {
        title: 'Theme Switch',
        props: [
            {
                name: '<code>v-model</code>',
                description: `Selected theme, optional. Without it, the component manages the choice itself. When the page loads, a stored choice wins over this value.`,
                type: 'String',
                values: `<code>light</code>, <code>dark</code>, <code>system</code>`,
                default: `—`,
            },
            {
                name: '<code>storage-key</code>',
                description: `Key in <code>localStorage</code> that holds the choice. Only <code>light</code> and <code>dark</code> are stored: choosing the system theme removes the key. An empty string turns storage off.`,
                type: 'String',
                values: `—`,
                default: `<code>theme</code>`,
            },
            {
                name: '<code>label</code>',
                description: `Accessible name of the group`,
                type: 'String',
                values: `—`,
                default: `<code>Color theme</code>`,
            },
            {
                name: '<code>light-label</code>',
                description: `Accessible name and tooltip of the light option`,
                type: 'String',
                values: `—`,
                default: `<code>Light theme</code>`,
            },
            {
                name: '<code>dark-label</code>',
                description: `Accessible name and tooltip of the dark option`,
                type: 'String',
                values: `—`,
                default: `<code>Dark theme</code>`,
            },
            {
                name: '<code>system-label</code>',
                description: `Accessible name and tooltip of the system option`,
                type: 'String',
                values: `—`,
                default: `<code>Match system theme</code>`,
            },
            {
                name: '<code>light-icon</code>',
                description: `Icon of the light option. Without it, the built-in <code>themeLight</code> alias is used, which needs no icon font.`,
                type: 'String',
                values: `—`,
                default: `—`,
            },
            {
                name: '<code>dark-icon</code>',
                description: `Icon of the dark option. Without it, the built-in <code>themeDark</code> alias is used.`,
                type: 'String',
                values: `—`,
                default: `—`,
            },
            {
                name: '<code>system-icon</code>',
                description: `Icon of the system option. Without it, the built-in <code>themeSystem</code> alias is used.`,
                type: 'String',
                values: `—`,
                default: `—`,
            },
            {
                name: '<code>icon-pack</code>',
                description: `Icon pack of the icons that you set`,
                type: 'String',
                values: `<code>mdi</code>, <code>fa</code>, <code>fas</code>, <code>far</code>, <code>fad</code>, <code>fal</code>, or a custom one`,
                default: `<code>mdi</code>`,
            },
            {
                name: '<code>size</code>',
                description: `Size of the control, optional`,
                type: 'String',
                values: `<code>is-small</code>, <code>is-medium</code>, <code>is-large</code>`,
                default: `—`,
            },
            {
                name: '<code>disabled</code>',
                description: `Disable the control`,
                type: 'Boolean',
                values: `—`,
                default: `<code>false</code>`,
            },
        ],
        events: [
            {
                name: '<code>change</code>',
                description: 'Triggers when the user picks an option',
                parameters: `<code>value: 'light' | 'dark' | 'system'</code>`,
            },
            {
                name: '<code>update:modelValue</code>',
                description:
                    'Triggers whenever the choice changes, also when a stored choice is restored or another switch is used',
                parameters: `<code>value: 'light' | 'dark' | 'system'</code>`,
            },
        ],
    },
]
