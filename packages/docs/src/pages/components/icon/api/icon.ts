export default [
    {
        props: [
            {
                name: '<code>type</code>',
                description: 'Type (color) of the icon, optional',
                type: 'String, Object',
                values: `<code>is-white</code>, <code>is-black</code>, <code>is-light</code>,
                    <code>is-dark</code>, <code>is-primary</code>, <code>is-info</code>, <code>is-success</code>,
                    <code>is-warning</code>, <code>is-danger</code>,
                    and any other colors you've added with <code>$custom-colors</code> in Sass`,
                default: '—',
            },
            {
                name: '<code>component</code>',
                description:
                    'Component to be used instead of default <code>&lt;i&gt;</code> tag. Useful for custom icon components like FontAwesome Vue components',
                type: 'String',
                values: '—',
                default:
                    'Uses global config <code>defaultIconComponent</code> or <code>&lt;i&gt;</code> tag',
            },
            {
                name: '<code>pack</code>',
                description: 'Icon pack to use',
                type: 'String',
                values: '<code>mdi</code>, <code>fa</code>, <code>fas</code>, <code>far</code>, <code>fad</code>, <code>fal</code>',
                default: '<code>mdi</code>',
            },
            {
                name: '<code>icon</code>',
                description: 'Icon name',
                type: 'String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>alias</code>',
                description: `Named icon alias from the global <code>iconAliases</code> config
                    (e.g. <code>"chevronLeft"</code>, <code>"check"</code>).
                    When set, renders what the alias defines: an inline SVG, a delegated component, or the icon of a pack.
                    Takes precedence over <code>icon</code> and <code>pack</code>.`,
                type: 'String',
                values: `Any key defined in <code>IconAliases</code>:
                    <code>checkboxOn</code>, <code>checkboxIndeterminate</code>,
                    <code>chevronLeft</code>, <code>chevronRight</code>, <code>chevronDown</code>, <code>chevronUp</code>,
                    <code>menuDown</code>, <code>menuUp</code>, <code>check</code>, <code>alertCircle</code>,
                    <code>alert</code>, <code>information</code>, <code>close</code>, <code>closeCircle</code>,
                    <code>eye</code>, <code>eyeOff</code>, <code>themeLight</code>, <code>themeDark</code>,
                    <code>themeSystem</code>, <code>themeCustom</code>, or any custom key added via <code>iconAliases</code>`,
                default: '—',
            },
            {
                name: '<code>meaning</code>',
                description: `One of the icons of Buefy's own controls, by what it means. It is drawn by the adapters of the <code>icons</code> option, see <a href="/documentation/icon-sources#meanings">Icon Sources</a>, or else by the icon pack. Needs no <code>icon</code>. Needs <code>app.use(Buefy)</code> or <code>app.use(BuefyOptions)</code>: without them the icon is empty`,
                type: 'String',
                values: `<code>previous</code>, <code>next</code>, <code>sortAscending</code>, <code>success</code>,
                    <code>danger</code>, <code>warning</code>, <code>info</code>, <code>passwordShow</code>,
                    <code>passwordHide</code>, <code>plus</code>, <code>minus</code>, <code>close</code>,
                    <code>clear</code>, <code>delete</code>, <code>expand</code>, <code>collapse</code>,
                    <code>loading</code>, <code>folder</code>, <code>folderOpen</code>, <code>file</code>,
                    <code>star</code>, <code>dropdown</code>, <code>themeLight</code>, <code>themeDark</code>,
                    <code>themeSystem</code>, <code>themeCustom</code>`,
                default: '—',
            },
            {
                name: '<code>size</code>',
                description: 'Icon size, optional',
                type: 'String',
                values: '<code>is-small</code>, <code>is-medium</code>, <code>is-large</code>',
                default: '—',
            },
            {
                name: '<code>custom-size</code>',
                description: 'Overrides icon font size, optional',
                type: 'String',
                values: `Depends on library: <code>null</code> (smallest), <code>fa-lg</code>, <code>fa-2x</code>, <code>fa-3x</code>,
                <code>fa-4x</code>, <code>fa-5x</code>,
                    <code>mdi-18px</code>, <code>mdi-24px</code>, <code>mdi-36px</code>, <code>mdi-48px</code>`,
                default: 'Depends on <code>size</code> prop',
            },
            {
                name: '<code>custom-class</code>',
                description: `Add class to icon font (<code>&lt;i&gt;</code> tag), optional.
                    See <a href="https://materialdesignicons.com/getting-started" target="_blank">here for MDI</a>,
                    <a href="http://fontawesome.io/examples/" target="_blank">here for FontAwesome 4</a> and
                    <a href="https://fontawesome.com/how-to-use/on-the-web/using-with/vuejs" target="_blank">here for FontAwesome 5</a> custom classes`,
                type: 'String',
                values: '—',
                default: '—',
            },
        ],
    },
]
