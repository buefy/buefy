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
    ],
}
