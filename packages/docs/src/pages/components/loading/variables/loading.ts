export default [
    {
        sass: '<code>$loading-background</code>',
        css: '<code>--bulma-loading-background</code>',
        description:
            'The loading background color. The default follows the theme, so it is dark in dark mode, unless you set <code>$scheme-main</code> in Sass.',
        default: '<code>rgba($scheme-main, 50%)</code>',
    },
    {
        sass: '<code>$loading-icon-size</code>',
        css: '<code>--bulma-loading-icon-size</code>',
        description: 'The loading icon size',
        default: '<code>3em</code>',
    },
    {
        sass: '<code>$loading-full-page-icon-size</code>',
        css: '<code>--bulma-loading-full-page-icon-size</code>',
        description: 'The loading icon size when loader is displayed over full page',
        default: '<code>5em</code>',
    },
]
