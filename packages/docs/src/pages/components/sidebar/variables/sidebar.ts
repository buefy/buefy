export default [
    {
        sass: '<code>$sidebar-overlay-background</code>',
        css: '<code>--bulma-sidebar-overlay-background</code>',
        description: 'The background color of the sidebar overlay',
        default: '<code>$modal-background-background-color</code>',
    },
    {
        sass: '<code>$sidebar-box-shadow</code>',
        css: '<code>--bulma-sidebar-box-shadow</code>',
        description: 'The box shadow of the sidebar',
        default: "<code>5px 0 13px 3px cv.getVar('background')</code>",
    },
    {
        sass: '<code>$sidebar-width</code>',
        css: '<code>--bulma-sidebar-width</code>',
        description: 'The width of the sidebar',
        default: '<code>260px</code>',
    },
    {
        sass: '<code>$sidebar-mobile-width</code>',
        css: '<code>--bulma-sidebar-mobile-width</code>',
        description: 'The width of the sidebar on mobile',
        default: '<code>80px</code>',
    },
    {
        sass: '<code>$sidebar-mobile-breakpoint</code>',
        description: 'The breakpoint for mobile sidebar',
        default: '<code>$tablet</code>',
    },
    {
        sass: '<code>$sidebar-close-button-background</code>',
        css: '<code>--bulma-sidebar-close-button-background</code>',
        description: 'The background color of the sidebar close button',
        default: '<code>rgba(10,10,10,.3)</code>',
    },
    {
        sass: '<code>$sidebar-close-button-dark-background</code>',
        css: '<code>--bulma-sidebar-close-button-dark-background</code>',
        description: 'The background color of the sidebar close button in dark mode',
        default: '<code>rgba(10,10,10,.86)</code>',
    },
    {
        sass: '<code>$sidebar-colors</code>',
        description:
            '<em>Has no effect.</em> The <code>type</code> prop uses the colors of Bulma. Add or change one with <code>$custom-colors</code>',
        default: '<code>$navbar-colors</code>',
    },
]
