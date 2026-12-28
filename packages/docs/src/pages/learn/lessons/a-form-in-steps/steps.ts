import { insertAfter, insertBefore, replace } from '../steps'
import type { Steps } from '../steps'

const endOfScript = '</script>'
const vueImport = /import \{[^}]*(?= \} from 'vue')/
const buefyImport = /import \{[^}]*?(?=,?\s*\} from 'buefy')/

/** The field with a label, up to its end. No field is inside another one. */
const field = (label: string) =>
    new RegExp(`<b-field\\s(?:(?!</b-field>)[\\s\\S])*?label="${label}[\\s\\S]*?</b-field>`)

/** Adds names to an import. Prettier wraps a long one, so the names are sorted in the solution. */
function importMore(code: string, from: RegExp, ...names: string[]) {
    const [start] = from.exec(code)!
    const all = [...start.replace('import {', '').split(','), ...names].map((name) => name.trim())
    return replace(code, from, `import { ${all.sort(compareNames).join(', ')}`)
}
const compareNames = (a: string, b: string) => (a < b ? -1 : 1)

export const steps: Steps = {
    '01-choices': [
        (code, { inline, shown }) =>
            replace(
                replace(code, /<b-select[\s\S]*<\/b-select>/, shown(0)),
                /BCheckbox(.*), BSelect/,
                `BCheckbox, BField, BInput, ${inline('BRadio')}`,
            ),
        (code, { inline }) =>
            replace(
                code.replaceAll('b-checkbox', inline('b-switch')),
                /BCheckbox, (.*) \}/,
                `BField, BInput, BRadio, ${inline('BSwitch')} }`,
            ),
        (code, { inline, shown }) =>
            insertBefore(
                insertAfter(code, 'parking: false,', inline("plate: '',")),
                '</form>',
                shown(0),
            ),
    ],

    '02-numbers-and-dates': [
        (code, { inline, shown }) =>
            insertAfter(
                importMore(
                    importMore(code, vueImport, inline('computed')),
                    buefyImport,
                    inline('BDatepicker'),
                    inline('BNumberinput'),
                ),
                "ticket: 'full',",
                shown(0),
            ),
        (code, { shown }) => insertAfter(code, field('Ticket'), shown(0)),
        (code, { inline, shown }) =>
            replace(
                insertBefore(code, endOfScript, shown(0)),
                inline('{{ booking }}'),
                inline('{{ data }}'),
            ),
        (code, { shown }) => insertAfter(code, field('Seats'), shown(0)),
        (code, { shown }) =>
            insertAfter(
                insertBefore(code, endOfScript, shown(0)),
                'label="Day (required)"',
                shown(1),
            ),
    ],

    '03-tags-and-a-file': [
        (code, { inline, shown }) =>
            insertAfter(
                importMore(
                    code,
                    buefyImport,
                    ...['BIcon', 'BTag', 'BTaginput', 'BUpload'].map(inline),
                ),
                "plate: '',",
                shown(0),
            ),
        (code, { shown }) => insertBefore(code, '</form>', shown(0)),
        (code, { inline, shown }) =>
            insertBefore(
                insertBefore(importMore(code, vueImport, inline('ref')), endOfScript, shown(0)),
                '</form>',
                shown(1),
            ),
        (code, { shown }) => insertBefore(code, '</form>', shown(0)),
        (code, { inline }) =>
            insertAfter(
                code,
                'day: booking.day?.toDateString(),',
                inline('photo: booking.photo?.name,'),
            ),
    ],

    '04-steps': [
        (code, { inline, shown }) =>
            insertBefore(
                importMore(
                    importMore(code, vueImport, inline('watch')),
                    buefyImport,
                    ...['BButton', 'BStepItem', 'BSteps'].map(inline),
                ),
                endOfScript,
                shown(0),
            ),
        (code, { shown }) => {
            const [start, toDetails, toExtras, end] = shown(0).split(/<!-- [\s\S]*? -->/)
            const places: [RegExp, string][] = [
                [/<b-field label="Ticket"/, start],
                [/<b-field label="Name/, toDetails],
                [/<b-field\s+label="Food/, toExtras],
                [/<\/form>/, end],
            ]
            return places.reduce((code, [place, added]) => insertBefore(code, place, added), code)
        },
        (code, { inline, shown }) => insertBefore(code, inline('</b-steps>'), shown(0)),
    ],

    '05-check-each-step': [
        (code, { shown }) => insertBefore(code, endOfScript, shown(0)),
        (code, { inline }) =>
            Object.entries({
                seats: inline('<b-numberinput>'),
                day: inline('<b-datepicker>'),
                name: '<b-input>',
                email: '<b-input>',
            }).reduce((code, [name, tag]) => {
                const start = tag.slice(0, -1)
                const model = `v-model="booking.${name}"`
                return insertAfter(
                    replace(
                        code,
                        new RegExp(`${start}\\s+(?=${model})`),
                        `${start} ${inline(`ref="${name}Control"`)} `,
                    ),
                    model,
                    inline('required'),
                )
            }, code),
        (code, { inline, shown }) =>
            insertBefore(importMore(code, buefyImport, inline('useToast')), endOfScript, shown(0)),
        (code, { shown }) => replace(code, /<form[\s\S]*?<b-steps.*>/, shown(0)),
        (code, { shown }) => replace(code, /<template #navigation[\s\S]*?<\/template>/, shown(0)),
    ],
}
