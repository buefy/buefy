export default [
    {
        sass: '<code>$icon-svg-width</code>',
        css: '<code>--bulma-icon-svg-width</code>',
        description: 'The width of the icon SVG',
        default: '<code>100%</code>',
    },
    {
        sass: '<code>$icon-svg-height</code>',
        css: '<code>--bulma-icon-svg-height</code>',
        description: 'The height of the icon SVG. It follows the width unless you set it',
        default: '<code>$icon-svg-width</code>',
    },
    {
        sass: '—',
        css: '<code>--bulma-icon-adapter-size</code>',
        description: 'The size of an SVG that an adapter of the <code>icons</code> option answered',
        default: '<code>1.5rem</code>',
    },
    {
        sass: '—',
        css: '<code>--bulma-icon-adapter-size-small</code>',
        description: 'The same, for <code>is-small</code>',
        default: '<code>1em</code>',
    },
    {
        sass: '—',
        css: '<code>--bulma-icon-adapter-size-medium</code>',
        description: 'The same, for <code>is-medium</code>',
        default: '<code>2rem</code>',
    },
    {
        sass: '—',
        css: '<code>--bulma-icon-adapter-size-large</code>',
        description: 'The same, for <code>is-large</code>',
        default: '<code>3rem</code>',
    },
]
