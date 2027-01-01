import { addTo, insertAfter, insertBefore, replace } from '../steps'
import type { Steps } from '../steps'

const startOver = /(?<=<b-button[^>]*)>(?=\s*Start over)/
const startOverFunction = /function startOver\(\) \{[\s\S]*?\n\}/
const endOfButtons = /Start over\s*<\/b-button>\s*<\/div>/
const endOfPage = '</section>'
const commentField = /<b-field>(?=\s*<b-input)/

/** Fails if the hint doesn't have what the step asks for. */
function expectIn(hint: string, ...parts: string[]) {
    for (const part of parts) {
        if (!hint.includes(part)) throw new Error(`The hint doesn't have ${part}`)
    }
}

export const steps: Steps = {
    '01-first-component': [
        (code, { shown }) =>
            replace(replace(code, /\/\/ .*/, shown(0)), /<button.*<\/button>/, shown(1)),
        (code, { inline }) =>
            replace(code, inline('<b-button'), `<b-button ${inline('type="is-primary"')}`),
        (code, { inline }) => insertAfter(code, 'type="is-primary"', inline('icon-left="send"')),
    ],

    '02-props': [
        (code, { shown }) => insertAfter(code, '</b-button>', shown(0)),
        // The name is on the page of the button, and in the hint for those who don't find it
        (code) => insertAfter(code, 'icon-left="send"', 'rounded'),
        (code, { shown }) => replace(code, "import { BButton } from 'buefy'", shown(0)),
        (code, { inline }) => insertAfter(code, 'rounded', inline(':loading="isSending"')),
        (code, { inline }) => replace(code, startOver, ` ${inline(':disabled="isSending"')}>`),
    ],

    '03-events': [
        (code, { shown }) => insertBefore(code, '</script>', shown(0)),
        (code, { inline }) =>
            replace(
                insertAfter(code, ':loading="isSending"', inline('@click="send"')),
                startOver,
                ` ${inline('@click="startOver"')}>`,
            ),
        (code, { inline, shown }) =>
            insertAfter(
                replace(
                    code,
                    '{ BButton }',
                    `{ BButton, ${inline('BTag')}, ${inline('BTaglist')} }`,
                ),
                /<h1.*/,
                shown(0),
            ),
        (code, { inline, hint }) => {
            expectIn(hint[0], inline('remove(topic)'))
            return addTo(code, '<b-tag>', hint[0], ':aria-close-label="`Remove ${topic}`"')
        },
    ],

    '04-v-model': [
        (code, { shown }) => replace(code, startOverFunction, shown(0)),
        (code, { inline, shown }) =>
            insertAfter(
                replace(
                    code,
                    '{ BButton,',
                    `{ BButton, ${['BField', 'BInput', 'BRate', 'BSwitch'].map(inline).join(', ')},`,
                ),
                /<h1.*/,
                shown(0),
            ),
        (code, { shown }) => insertBefore(code, endOfPage, shown(0)),
        (code, { inline }) =>
            replace(
                replace(code, '<b-switch', `<b-switch v-model="${inline('withName')}"`),
                '<b-input',
                `<b-input v-model="${inline('comment')}"`,
            ),
        (code) => insertAfter(code, 'aria-label="Stars"', 'show-score'),
    ],

    '05-slots': [
        (code, { inline, shown }) =>
            replace(
                replace(code, 'BInput,', `BInput, ${inline('BMessage')},`),
                /function send\(\) \{[\s\S]*?\n\}/,
                shown(0),
            ),
        (code, { inline }) =>
            insertAfter(code, "comment.value = ''", inline('isSent.value = false')),
        (code, { shown }) => insertAfter(code, endOfButtons, shown(0)),
        (code, { hint, shown }) => {
            // The hint has the name of the slot and its text in the form that the step shows
            const [start, end] = shown(0).split('…')
            expectIn(hint[0], start.replace('name', 'header'), end)
            return insertAfter(code, ':closable="false">', hint[0])
        },
        (code, { inline, shown }) =>
            insertAfter(replace(code, ` ${inline('label="Comment"')}`, ''), commentField, shown(0)),
    ],

    '06-bulma': [
        (code) => replace(code, /<h2[\s\S]*<\/pre>/, ''),
        (code, { shown }) => {
            const [start, end] = shown(0).split('<!-- all the rest -->')
            return insertBefore(replace(code, /<h1.*/, start), endOfPage, end)
        },
        (code, { shown }) =>
            replace(code, /<b-field>\s*<b-rate[\s\S]*?Add my name[\s\S]*?<\/b-field>/, shown(0)),
        (code, { inline }) =>
            replace(code, inline('class="buttons"'), inline('class="buttons is-right"')),
    ],
}
