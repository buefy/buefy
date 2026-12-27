export default [
    {
        sass: '<code>$tooltip-arrow-size</code>',
        css: '<code>--bulma-tooltip-arrow-size</code>',
        description: 'The size of the tooltip arrow',
        default: '<code>5px</code>',
    },
    {
        sass: '<code>$tooltip-arrow-margin</code>',
        css: '<code>--bulma-tooltip-arrow-margin</code>',
        description: 'The margin of the tooltip arrow',
        default: '<code>2px</code>',
    },
    {
        sass: '<code>$tooltip-multiline-sizes</code>',
        description: 'The sizes for multiline tooltips',
        default: `<code>(small: 180px, medium: 240px, large: 300px)</code>`,
    },
    {
        sass: '<code>$tooltip-colors</code>',
        description: 'Colors of the <code>type</code> prop',
        default: '<code>$colors</code>',
    },
    {
        css: '<code>--bulma-tooltip-background-color</code>',
        description: 'The background color of the tooltip. Set by <code>type</code>',
        default: '—',
    },
    {
        css: '<code>--bulma-tooltip-color</code>',
        description: 'The text color of the tooltip. Set by <code>type</code>',
        default: '—',
    },
]
