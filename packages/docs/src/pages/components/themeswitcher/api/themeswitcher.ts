export default [
    {
        title: 'Theme Switcher',
        props: [
            {
                name: '<code>v-model</code>',
                description: `Selected theme, optional. Without it, the component manages the choice itself. When the page loads, a stored choice wins over this value.`,
                type: 'String',
                values: `A name in <code>themes</code>, or <code>system</code>`,
                default: `—`,
            },
            {
                name: '<code>storage-key</code>',
                description: `Key in <code>localStorage</code> that holds the choice. The system theme is not stored: choosing it removes the key. An empty string turns storage off.`,
                type: 'String',
                values: `—`,
                default: `<code>theme</code>`,
            },
            {
                name: '<code>label</code>',
                description: `Accessible name of the control. The <code>toggle</code> and <code>swap</code> variants use the label of their second theme instead.`,
                type: 'String',
                values: `—`,
                default: `<code>Color theme</code>`,
            },
            {
                name: '<code>themes</code>',
                description: `Themes to choose from, at least two. An item is a name, or an object with a <code>value</code> and optionally a <code>label</code>, <code>icon</code> and <code>iconPack</code>. The name is the value of <code>data-theme</code>, except for <code>system</code>, which follows the operating system. A theme without a label shows its name, and one without an icon a palette. Set <code>defaultThemeSwitcherThemes</code> in the constructor options to change the default for your whole app.`,
                type: 'Array&lt;String | Object&gt;',
                values: `—`,
                default: `<code>['light', 'dark', 'system']</code>`,
            },
            {
                name: '<code>variant</code>',
                description: `Look of the control. <code>toggle</code> and <code>swap</code> switch between the first two themes other than <code>system</code>.`,
                type: 'String',
                values: `<code>icons</code>, <code>dropdown</code>, <code>buttons</code>, <code>radio</code>, <code>toggle</code>, <code>swap</code>`,
                default: `<code>icons</code>`,
            },
            {
                name: '<code>type</code>',
                description: `Type (color) of the control, optional`,
                type: 'String',
                values: `<code>is-white</code>, <code>is-black</code>, <code>is-light</code>,
                    <code>is-dark</code>, <code>is-primary</code>, <code>is-info</code>, <code>is-success</code>,
                    <code>is-warning</code>, <code>is-danger</code>,
                    and any other colors you've set in the <code>$colors</code> list on Sass`,
                default: `—`,
            },
            {
                name: '<code>position</code>',
                description: `Position of the menu of the <code>dropdown</code> variant`,
                type: 'String',
                values: `Same as <code>position</code> of <code>Dropdown</code>`,
                default: `Bottom right`,
            },
            {
                name: '<code>icon-pack</code>',
                description: `Icon pack of the icons in <code>themes</code>. An item can set its own with <code>iconPack</code>.`,
                type: 'String',
                values: `<code>mdi</code>, <code>fa</code>, <code>fas</code>, <code>far</code>, <code>fad</code>, <code>fal</code>, or a custom one`,
                default: `Your default icon pack, <code>mdi</code> unless you changed it`,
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
        slots: [
            {
                name: '<code>icon</code>',
                description: `Your own icon for each theme, in every variant. It replaces the icons in <code>themes</code> and the built-in ones, but not the caret of the dropdown.`,
                props: `<code>value: string</code>, <code>label: string</code>`,
            },
            {
                name: '<code>default</code>',
                description: `Your own control instead of a variant. Call <code>setTheme</code> with the name of the theme that the user picks.`,
                props: `<code>theme: string</code>, <code>setTheme: (value: string) => void</code>, <code>themes: { value, label }[]</code>, <code>disabled: boolean</code>`,
            },
        ],
        events: [
            {
                name: '<code>change</code>',
                description: 'Triggers when the user picks a theme',
                parameters: `<code>value: string</code>`,
            },
            {
                name: '<code>update:modelValue</code>',
                description:
                    'Triggers whenever the choice changes, also when a stored choice is restored or another switcher is used',
                parameters: `<code>value: string</code>`,
            },
        ],
    },
]
