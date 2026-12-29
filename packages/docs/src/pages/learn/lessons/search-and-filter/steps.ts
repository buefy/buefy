import { insertAfter, insertBefore, replace } from '../steps'
import type { Steps } from '../steps'

const FOUND = /const found = [\s\S]*?\n\)/

/** The last field of the bar, and all of it. */
const LAST_FIELD = /<\/b-field>(?=\s*<\/div>)/

export const steps: Steps = {
    '01-search-box': [
        (code, { shown }) => replace(code, /\/\/ The script .*/, shown(0)),
        (code, { shown }) => replace(code, /<!-- [\s\S]*? -->/, shown(0)),
        (code, { shown }) =>
            insertBefore(
                insertAfter(code, '<script setup lang="ts">', shown(0)),
                '</script>',
                shown(1),
            ),
        (code, { shown }) => replace(code, /<throwback-table .*\/>/, shown(0)),
    ],

    '02-suggestions': [
        (code, { shown }) => insertAfter(code, /const search .*/, shown(0)),
        (code, { shown }) => replace(code, FOUND, shown(0)),
        (code, { shown }) => replace(code, /<filter-bar .*\/>/, shown(0)),
        (code, { shown }) =>
            insertBefore(replace(code, /import .* from 'buefy'/, shown(0)), '</script>', shown(1)),
        (code, { shown }) => insertAfter(code, LAST_FIELD, shown(0)),
    ],

    '03-date-range': [
        (code, { shown, inline }) =>
            insertAfter(
                insertBefore(code, 'const contains', shown(0)),
                'v-model:maintainer="maintainer"',
                `${inline('v-model:from="from"')}\n${inline('v-model:until="until"')}`,
            ),
        (code, { shown }) => replace(code, FOUND, shown(0)),
        (code, { shown, inline }) =>
            insertBefore(
                replace(code, 'BAutocomplete,', `BAutocomplete, ${inline('BDatepicker')},`),
                '</script>',
                shown(0),
            ),
        (code, { shown }) => insertAfter(code, LAST_FIELD, shown(0)),
        (code, { before, inline }) =>
            insertAfter(
                code,
                LAST_FIELD,
                before[3]
                    .shown(0)
                    .replace('label="From"', inline('label="Until"'))
                    .replace('v-model="from"', inline('v-model="until"')),
            ),
    ],

    '04-chosen-filters': [
        (code, { shown }) =>
            replace(code, /import .* from 'vue'\nimport [\s\S]* from 'buefy'/, shown(0)),
        (code, { shown }) => insertBefore(code, '</script>', shown(0)),
        (code, { shown }) => insertBefore(code, '</script>', shown(0)),
        (code, { shown, inline }) =>
            insertBefore(
                replace(code, '<div>', `<div ${inline('ref="bar"')}>`),
                /<\/div>\s*<\/template>/,
                shown(0),
            ),
    ],
}
