export default [
    {
        sass: '<code>$radio-active-background-color</code>',
        css: '<code>--bulma-radio-active-background-color</code>',
        description: 'The background color of the active radio input',
        default: '<code>$primary</code>',
    },
    {
        sass: '<code>$radio-shadow</code>',
        css: '<code>--bulma-radio-shadow</code>',
        description: 'The shadow of the radio input',
        default: '<code>$shadow</code>',
    },
    {
        sass: '<code>$radio-size</code>',
        css: '<code>--bulma-radio-size</code>',
        description: 'The size of the radio input',
        default: '<code>1.25em</code>',
    },
    {
        sass: '<code>$radio-border-color</code>',
        css: '<code>--bulma-radio-border-color</code>',
        description: 'The border color of the radio input',
        default: 'A gray with a contrast of 3:1, see <code>$input-border-strength</code>',
    },
    {
        sass: '<code>$input-border-strength</code>',
        css: '<code>--bulma-input-border-strength</code>',
        description:
            'A number without a unit: how much the border differs from the usual one of Bulma. <code>0</code> is the look of Buefy 3.9 and earlier, and a higher number is stronger. It works for inputs, selects and radios',
        default: '<code>1</code>',
    },
    {
        sass: '<code>$radio-colors</code>',
        description: 'Colors of the <code>type</code> prop',
        default: '<code>$form-colors</code>',
    },
]
