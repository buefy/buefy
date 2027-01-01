import { addTo, insertAfter, insertBefore, replace } from '../steps'
import type { Steps } from '../steps'

/** The start of a column, or all of it. */
const columnStart = (label: string) => new RegExp(`<b-table-column[^>]*?label="${label}"[^>]*>`)
const column = (label: string) =>
    new RegExp(`${columnStart(label).source}[\\s\\S]*?</b-table-column>`)

const asRating = (code: string) => code.replaceAll('year', 'rating').replaceAll('Year', 'Rating')

export const steps: Steps = {
    '01-columns': [
        (code, { shown }) =>
            replace(
                insertAfter(code, '<script setup lang="ts">', shown(0)),
                /<table>[\s\S]*<\/table>/,
                shown(1),
            ),
        (code, { hint }) => insertBefore(code, '</b-table>', hint[0] + asRating(hint[0])),
    ],

    '02-load-data': [
        (code, { shown }) => replace(code, /import .* from 'buefy'/, shown(0)),
        (code, { shown, inline }) =>
            replace(code, new RegExp(`import { ${inline('records')} } from .*`), shown(0)),
        (code, { inline }) =>
            addTo(code, inline('<b-table>'), inline(':loading="isLoading"'), ':data="records"'),
        (code, { shown }) => insertBefore(code, '</b-table>', shown(0)),
        (code, { shown, inline }) =>
            addTo(
                insertBefore(code, /<b-table\s/, shown(0)),
                inline('<b-table>'),
                inline('v-else'),
            ),
        (code, { shown, inline }) =>
            replace(
                replace(
                    insertBefore(code, 'onMounted(', shown(0)),
                    '@click="load"',
                    inline('@click="retry"'),
                ),
                /<h1.*<\/h1>/,
                shown(1),
            ),
    ],

    '03-sort': [
        (code, { shown }) => replace(code, columnStart('Year'), shown(0)),
        (code, { before, inline }) =>
            replace(
                code,
                columnStart('Rating'),
                before[0]
                    .shown(0)
                    .replace('field="year"', `field="${inline('rating')}"`)
                    .replace('Year', 'Rating'),
            ),
        (code, { shown, inline }) =>
            addTo(code, inline('<b-table>'), shown(0), ':mobile-cards="false"'),
    ],

    '04-pages': [
        (code, { shown }) => insertAfter(code, 'const hasFailed = ref(false)', shown(0)),
        (code, { shown, inline }) =>
            addTo(code, inline('<b-table>'), shown(0), ":default-sort=\"['rating', 'desc']\""),
        (code, { shown, inline }) =>
            insertAfter(
                replace(
                    replace(code, 'BNotification,', `BNotification, ${inline('BSelect')},`),
                    'BButton,',
                    `BButton, ${inline('BField')},`,
                ),
                '</h1>',
                shown(0),
            ),
        (code, { before }) => {
            const option = /<option.*<\/option>/.exec(before[2].shown(0))![0]
            const more = ['20', '50'].map((rows) => option.replaceAll('10', rows))
            return insertBefore(code, '</b-select>', more.join(''))
        },
    ],

    '05-cells': [
        (code, { shown }) => insertBefore(code, '</script>', shown(0)),
        (code, { shown, inline }) =>
            replace(
                replace(code, 'BTableColumn,', `BTableColumn, ${inline('BTag')},`),
                '{{ row.rating }}',
                shown(0),
            ),
        (code, { inline }) => replace(code, 'year: number', inline('released: string')),
        (code, { shown }) => insertBefore(code, '</script>', shown(0)),
        (code, { shown }) => replace(code, column('Year'), shown(0)),
    ],

    '06-row-details': [
        (code, { inline }) =>
            insertAfter(
                code,
                'rating: number',
                `\n${inline('summary: string')}\n${inline('maintainer: string')}\n`,
            ),
        (code, { shown, inline }) =>
            addTo(code, inline('<b-table>'), shown(0), 'aria-page-label="Page"'),
        (code, { shown }) => insertBefore(code, '<template #empty>', shown(0)),
        (code, { shown }) => replace(code, column('Title'), shown(0)),
    ],
}
