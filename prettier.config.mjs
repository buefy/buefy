/**
 * @see https://prettier.io/docs/configuration
 * @type {import("prettier").Config}
 */
export default {
    trailingComma: 'all',
    endOfLine: 'lf',
    bracketSameLine: true,
    singleQuote: true,
    semi: false,
    printWidth: 100,
    overrides: [
        {
            // Buefy's Sass styleguide uses double quotes (see .github/CONTRIBUTING.md)
            files: '*.scss',
            options: { singleQuote: false },
        },
        {
            // Readers see this code in the narrow editor of a lesson or the Playground
            files: [
                'packages/docs/src/pages/learn/lessons/*/*/**/*.{vue,ts,js,css}',
                'packages/docs/src/learn/examples/**/*.vue',
            ],
            excludeFiles: '**/Text.vue',
            options: { printWidth: 80 },
        },
    ],
}
