export default [
    {
        title: 'The request',
        props: [
            {
                name: '<code>name</code>',
                description: `The name as it is written in the template, such as <code>home</code> of <code>icon-left="home"</code>. For an icon of Buefy, the name of the icon font, such as <code>chevron-left</code>. Empty if the icon is asked for by <code>meaning</code> or <code>alias</code> only`,
                type: 'String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>meaning</code>',
                description: `Set for an icon of Buefy's own controls that the app didn't choose`,
                type: 'String',
                values: 'See <a href="#meanings">the list</a>',
                default: '—',
            },
            {
                name: '<code>alias</code>',
                description: `The <code>alias</code> prop of <code>Icon</code>, a key of <code>iconAliases</code>`,
                type: 'String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>pack</code>',
                description: `The <code>pack</code> or <code>icon-pack</code> prop, if it is set. Use it to answer only for a pack of your own`,
                type: 'String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>size</code>',
                description: `The size of the icon. Buefy sizes an SVG itself, so most adapters don't need it`,
                type: 'String',
                values: '<code>is-small</code>, <code>is-medium</code>, <code>is-large</code>',
                default: '—',
            },
        ],
    },
    {
        title: 'The answer, one of these',
        props: [
            {
                name: '<code>{ path, viewBox }</code>',
                description: `The <code>d</code> of one SVG path, filled with the color of the text. Join several paths into one string. <code>viewBox</code> is <code>0 0 24 24</code> by default`,
                type: 'String, String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>{ component, props, stroke }</code>',
                description: `A Vue component, or the name of one that the app registered, with its props. <code>stroke: true</code> for an icon that is drawn with lines: Buefy then leaves its fill and its lines as the library made them`,
                type: 'Component or String, Object, Boolean',
                values: '—',
                default: '—',
            },
            {
                name: '<code>{ use, viewBox, stroke }</code>',
                description: `The address of a <code>&lt;symbol&gt;</code> of an SVG sprite, such as <code>/icons.svg#home</code> or <code>#home</code>`,
                type: 'String, String, Boolean',
                values: '—',
                default: '—',
            },
            {
                name: '<code>{ class, text }</code>',
                description: `The classes of an icon font. <code>text</code> is for a font that draws a word as an icon`,
                type: 'String or Array, String',
                values: '—',
                default: '—',
            },
            {
                name: '<code>null</code>',
                description: `The adapter doesn't have the icon. The next one is asked`,
                type: '—',
                values: '—',
                default: '—',
            },
        ],
    },
]
