import { addTo, insertAfter, insertBefore, replace } from '../steps'
import type { Steps } from '../steps'

const COMMENT = /<!--[\s\S]*?-->/
const buttons = /<div class="buttons mt-5">([\s\S]*?)<\/div>/

/** The field around an input, or a component that has taken its place. */
const field = (model: string) =>
    new RegExp(`<b-field[^>]*>\\s*<b-input[^>]*"${model}"[^]*?</b-field>`)

export const steps: Steps = {
    '01-app-button': [
        (_code, { shown }) => shown(0),
        (code, { shown, inline }) => insertAfter(code, `from ${inline("'buefy'")}`, shown(0)),
        (code, { inline }) =>
            [inline('type="is-primary"'), inline('rounded')].reduce(
                (code, attribute) =>
                    code.replaceAll(new RegExp(`\\s${attribute}(?=[\\s>])`, 'g'), ''),
                replace(
                    code.replaceAll(inline('b-button'), inline('AppButton')),
                    `{ ${inline('BButton')}, `,
                    '{ ',
                ),
            ),
    ],

    '02-own-props': [
        (code, { shown }) => insertBefore(code, '</script>', shown(0)),
        (code, { inline }) =>
            replace(code, inline('type="is-primary"'), inline('v-bind="looks[kind]"')),
        (code, { inline }) =>
            replace(code, '@click="clear"', `${inline('kind="quiet"')} @click="clear"`),
        (code, { inline }) =>
            replace(
                code,
                '@click="deleteAccount"',
                `${inline('kind="danger"')} @click="deleteAccount"`,
            ),
    ],

    '03-text-field': [
        (code, { shown }) => replace(code, /\/\/ .*/, shown(0)),
        (code, { shown }) => replace(code, COMMENT, shown(0)),
        (code, { shown }) => insertAfter(code, /import AppButton.*/, shown(0)),
        (code, { shown }) => replace(code, field('form.name'), shown(0)),
        (code, { hint, inline }) =>
            replace(
                replace(code, field('form.email'), hint[0]),
                new RegExp(`import .* from ${inline("'buefy'")}\n`),
                '',
            ),
    ],

    '04-pass-on': [
        (code, { shown }) => insertAfter(code, "from 'buefy'", shown(0)),
        (code, { inline }) => addTo(code, inline('<b-input>'), inline('v-bind="$attrs"')),
    ],

    '05-error-and-help': [
        (code, { inline }) =>
            insertAfter(code, `${inline('modelValue')}: string`, `\n${inline('error?: string')}\n`),
        (code, { shown, inline }) => addTo(code, inline('<b-field>'), shown(0), ':label="label"'),
        (code, { shown }) => insertBefore(code, '</b-field>', shown(0)),
        (code, { shown, inline }) =>
            replace(
                replace(code, '{ reactive', `{ ${inline('computed')}, reactive`),
                /function save[\s\S]*?\n}/,
                shown(0),
            ),
        (code, { shown }) => replace(code, /<TextField\s+v-model="form\.name"[^>]*\/>/, shown(0)),
    ],

    '06-slots-of-your-own': [
        (code, { shown }) => replace(code, COMMENT, shown(0)),
        (code, { shown }) => insertAfter(code, /import AppButton.*/, shown(0)),
        (code, { shown }) => {
            const [, form] = /<form[^>]*>([\s\S]*)<\/form>/.exec(code)!
            const [, inside] = buttons.exec(form)!
            const panel = [form.replace(buttons, ''), inside].reduce(
                (panel, moved) => replace(panel, COMMENT, moved),
                shown(0),
            )
            return replace(code, form, panel)
        },
        (code, { shown }) => replace(code, /<h2[\s\S]*<\/pre>/, shown(0)),
    ],

    '07-use-confirm': [
        (_code, { shown }) => shown(0),
        (code, { shown, inline }) =>
            [
                (code: string) => replace(code, '{ h }', `{ h, ${inline('onBeforeUnmount')} }`),
                (code: string) => insertAfter(code, inline('const dialog = useDialog()'), shown(0)),
                (code: string) => {
                    const call = inline('dialog.confirm({')
                    return replace(code, call, `const box = ${call}`)
                },
                (code: string) => insertAfter(code, /const box[\s\S]*?\n {12}}\)/, shown(1)),
            ].reduce((code, change) => change(code), code),
        (code, { shown }) => insertAfter(code, /import TextField.*/, shown(0)),
        (code, { shown }) => replace(code, /function deleteAccount[\s\S]*?\n}/, shown(0)),
    ],
}
