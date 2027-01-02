// @see https://eslint.org/docs/latest/use/configure/configuration-files
import eslint from '@eslint/js'
import { globalIgnores, includeIgnoreFile } from 'eslint/config'
import { withVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import pluginVue from 'eslint-plugin-vue'
import pluginVitest from '@vitest/eslint-plugin'
import skipFormattingConfig from '@vue/eslint-config-prettier/skip-formatting'
import globals from 'globals'

import { fileURLToPath } from 'node:url'

const gitignorePath = fileURLToPath(new URL('.gitignore', import.meta.url))

export default withVueTs(
    {
        rootDir: import.meta.dirname, // monorepo root
        // a few docs components still use plain <script> blocks
        scriptLangs: ['ts', 'js'],
    },

    // include .gitignore ignore patterns
    includeIgnoreFile(gitignorePath),

    // only library and docs sources are linted
    globalIgnores([
        'CHANGELOG.md',
        '**/temp-dts/**',
        'packages/buefy/build/**',
        'packages/buefy/test-package/**',
        'packages/buefy/rollup.config.mjs',
        'packages/buefy/vitest.config.mts',
        'packages/docs/vitest.config.mts',
        'packages/buefy/src/types/**',
        'packages/docs/public/**',
        'packages/docs/src/pages/**',
        'packages/docs/vite.config.mjs',
    ]),

    // report stale eslint-disable comments
    {
        linterOptions: { reportUnusedDisableDirectives: 'error' },
    },

    {
        languageOptions: {
            globals: { ...globals.browser },
        },
    },
    // tooling config files run in Node
    {
        files: ['*.config.{js,mjs,ts,mts}'],
        languageOptions: {
            globals: { ...globals.node },
        },
    },

    // add js configs
    eslint.configs.recommended,

    // add vue with ts configs
    pluginVue.configs['flat/recommended'],
    vueTsConfigs.recommended,

    // add vitest configs
    {
        files: ['**/*.spec.ts'],
        ...pluginVitest.configs.recommended,
    },

    // the name on the certificate is whatever somebody types
    {
        files: ['packages/docs/src/learn/certificate*.ts'],
        ignores: ['**/*.spec.ts'],
        rules: {
            'no-restricted-properties': [
                'error',
                ...['innerHTML', 'outerHTML', 'insertAdjacentHTML', 'DOMParser'].map(
                    (property) => ({ property, message: 'Use textContent.' }),
                ),
            ],
        },
    },

    // formatting is handled by Prettier as a separate task
    skipFormattingConfig,

    // project specific modifications
    {
        name: 'buefy/overrides',
        rules: {
            // ESLint
            eqeqeq: ['error', 'always', { null: 'ignore' }],
            'no-console': 'warn',
            // allow debugger during development
            'no-debugger': process.env.NODE_ENV === 'production' ? 'error' : 'off',
            // keep the destructuring behavior previously inherited from `standard`
            'prefer-const': ['error', { destructuring: 'all' }],

            // TypeScript
            // allow module augmentation such as `interface RouteMeta extends Route {}`
            '@typescript-eslint/no-empty-object-type': [
                'error',
                {
                    allowInterfaces: 'with-single-extends',
                },
            ],
            // short-circuit and ternary statements were allowed under `standard`
            '@typescript-eslint/no-unused-expressions': [
                'error',
                {
                    allowShortCircuit: true,
                    allowTernary: true,
                    allowTaggedTemplates: true,
                },
            ],

            // Vue
            'vue/attributes-order': 'off',
            'vue/multi-word-component-names': 'warn',
            'vue/no-reserved-keys': 'off',
            'vue/require-default-prop': 'off',
            'vue/require-v-for-key': 'warn',
            'vue/order-in-components': [
                'error',
                {
                    order: [
                        'el',
                        'name',
                        'parent',
                        'functional',
                        ['delimiters', 'comments'],
                        ['components', 'directives', 'filters'],
                        'extends',
                        'mixins',
                        'inheritAttrs',
                        'model',
                        ['props', 'propsData'],
                        'data',
                        'computed',
                        'watch',
                        'methods',
                        'LIFECYCLE_HOOKS',
                        ['template', 'render'],
                        'renderError',
                    ],
                },
            ],
        },
    },

    // tests make several small components in one file, and check what is logged
    {
        name: 'buefy/tests',
        files: ['**/*.spec.ts'],
        rules: { 'vue/one-component-per-file': 'off', 'no-console': 'off' },
    },
)
