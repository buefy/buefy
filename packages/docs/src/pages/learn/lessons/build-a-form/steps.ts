import { insertAfter, insertBefore, replace } from '../steps'
import type { Steps } from '../steps'

const emailField = /<div>\s*<label for="email">[\s\S]*?<\/div>/
const emailInput = /(?<=autocomplete="email") \/>/
const endOfForm = '</form>'

export const steps: Steps = {
    '01-field-and-input': [
        (code, { shown }) =>
            replace(
                insertAfter(code, "from 'vue'", shown(0)),
                /<div>\s*<label for="name">[\s\S]*?<\/div>/,
                shown(1),
            ),
        (code, { before }) =>
            replace(
                code,
                emailField,
                before[0]
                    .shown(1)
                    .replace('Name', 'Email')
                    .replaceAll('"name"', '"email"')
                    .replace('form.name', 'form.email'),
            ),
    ],

    '02-select-and-checkbox': [
        (code, { shown }) => replace(code, /const form = .*/, shown(0)),
        (code, { inline, shown }) =>
            insertBefore(
                replace(code, 'BInput }', `BInput, ${inline('BSelect')} }`),
                '<h2',
                shown(0),
            ),
        (code, { inline, hint }) =>
            insertBefore(
                replace(code, '{ BField', `{ ${inline('BCheckbox')}, BField`),
                '<h2',
                `<b-field>${hint[0].replace('...', inline('form.events'))}</b-field>`,
            ),
    ],

    '03-validation': [
        (code, { inline }) =>
            replace(code, 'label="Email"', `label="${inline('Email (required)')}"`),
        (code, { shown }) => replace(code, emailInput, `${shown(0)} />`),
        (code, { shown }) => insertAfter(code, 'required />', shown(0)),
    ],

    '04-submit-and-loading': [
        (code, { inline }) =>
            replace(
                replace(code, '{ reactive }', `{ reactive, ${inline('ref')} }`),
                '{ BCheckbox',
                `{ ${inline('BButton')}, BCheckbox`,
            ),
        (code, { shown }) => insertBefore(code, '</script>', shown(0)),
        (code, { shown }) => {
            const [start, end] = shown(0).split('<!-- the fields -->')
            return insertBefore(insertBefore(code, '<b-field label="Name"', start), '<h2', end)
        },
        (code, { shown }) => insertBefore(code, endOfForm, shown(0)),
        (code, { inline }) =>
            insertAfter(code, 'type="is-primary"', inline(':loading="isSending"')),
        (code, { shown }) => insertBefore(code, endOfForm, shown(0)),
    ],

    '05-success-toast': [
        (code, { inline }) => replace(code, 'BSelect }', `BSelect, ${inline('useToast')} }`),
        (code, { shown }) => insertBefore(code, 'async function', shown(0)),
        (code, { shown }) => replace(code, /async function subscribe[\s\S]*?\n}/, shown(0)),
        (code, { shown }) => insertBefore(code, endOfForm, shown(0)),
    ],
}
