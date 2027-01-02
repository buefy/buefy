export default [
    {
        sass: '<code>$steps-items-focused-outline</code>',
        css: '<code>--bulma-steps-items-focused-outline</code>',
        description: 'The outline style for focused step items',
        default: '<code>none</code>',
    },
    {
        sass: '<code>$steps-details-background-color</code>',
        css: '<code>--bulma-steps-details-background-color</code>',
        description: 'The background color for step details',
        default: '<code>$body-background-color</code>',
    },
    {
        sass: '<code>$steps-maker-default-color</code>',
        css: '<code>--bulma-steps-maker-default-color</code>',
        description: 'The default color for the step marker',
        default: '<code>$grey-light</code>',
    },
    {
        sass: '<code>$steps-marker-default-border</code>',
        css: '<code>--bulma-steps-marker-default-border</code>',
        description: 'The default border for the step marker',
        default: '<code>.2em solid #fff</code>',
    },
    {
        sass: '<code>$steps-default-color</code>',
        css: '<code>--bulma-steps-default-color</code>',
        description: 'The default color for steps',
        default: '<code>$grey-lighter</code>',
    },
    {
        sass: '<code>$step-previous-background-color</code>',
        css: '<code>--bulma-step-previous-background-color</code>',
        description: 'The background color for previous steps',
        default: '<code>$primary</code>',
    },
    {
        css: '<code>--bulma-step-previous-color</code>',
        description: 'The color for previous steps',
        default: '<code>$primary-invert</code>',
    },
    {
        sass: '<code>$steps-active-color</code>',
        css: '<code>--bulma-steps-active-color</code>',
        description:
            'The color for the active step. Its number and edge get a darker or lighter shade where this one would be hard to read',
        default: '<code>$primary</code>',
    },
    {
        sass: '<code>$steps-divider-height</code>',
        css: '<code>--bulma-steps-divider-height</code>',
        description: 'The height of the step divider',
        default: '<code>.2em</code>',
    },
    {
        sass: '<code>$steps-vertical-padding</code>',
        css: '<code>--bulma-steps-vertical-padding</code>',
        description: 'The vertical padding for steps',
        default: '<code>1em 0</code>',
    },
    {
        sass: '<code>$steps-mobile-max-width</code>',
        description: 'Up to this screen width, <code>mobile-mode</code> applies',
        default: '<code>$tablet</code>',
    },
    {
        sass: '<code>$steps-colors</code>',
        description: 'Colors of the <code>type</code> prop',
        default: '<code>$colors</code>',
    },
    {
        css: '<code>--bulma-step-size</code>',
        description: 'The size of a step marker. Set by <code>size</code>',
        default: '—',
    },
    {
        css: '<code>--bulma-step-horizontal-connector-color</code>',
        description: 'The line between steps. Set by the type of the step',
        default: '—',
    },
    {
        css: '<code>--bulma-step-vertical-connector-color</code>',
        description: 'The line between vertical steps. Set by the type of the step',
        default: '—',
    },
]
