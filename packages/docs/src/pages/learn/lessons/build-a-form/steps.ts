import { insertAfter, insertBefore, replace } from '../steps'
import type { Steps } from '../steps'

const emailField = /<div>\s*<label for="email">[\s\S]*?<\/div>/
const emailInput = /(?<=autocomplete="email") \/>/
const endOfForm = '</form>'

export const steps: Steps = {
    '01-field-and-input': [
        (code, { shown }) => insertAfter(code, "from 'vue'", shown(0)),
        (code, { shown }) => replace(code, /<div>\s*<label for="name">[\s\S]*?<\/div>/, shown(0)),
        (code, { before }) =>
            replace(
                code,
                emailField,
                before[1]
                    .shown(0)
                    .replace('Name', 'Email')
                    .replaceAll('"name"', '"email"')
                    .replace('form.name', 'form.email'),
            ),
    ],

    '02-select-and-checkbox': [
        (code, { inline }) =>
            replace(
                code,
                '{ BField, BInput }',
                `{ ${inline('BCheckbox')}, BField, BInput, ${inline('BSelect')} }`,
            ),
        (code, { shown }) => replace(code, /const form = .*/, shown(0)),
        (code, { shown }) => insertBefore(code, '<h2', shown(0)),
        (code, { inline, hint }) =>
            insertBefore(
                code,
                '<h2',
                `<b-field>${hint[0].replace('...', inline('form.events'))}</b-field>`,
            ),
    ],

    '03-validation': [
        (code, { inline }) =>
            replace(code, 'label="Email"', `label="${inline('Email (required)')}"`),
        (code, { shown }) => replace(code, emailInput, `${shown(0)} />`),
        (code, { shown }) => insertAfter(code, /kofi@example\.com\." \/>/, shown(0)),
        (code, { inline }) =>
            insertAfter(code, 'kofi@example.com."', inline('aria-describedby="email-message"')),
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
