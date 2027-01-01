import { insertAfter, insertBefore, replace } from '../steps'
import type { Steps } from '../steps'

/** Adds an attribute to an element, which is found by one that it has already. */
const addBy = (code: string, attribute: string, added: string) =>
    replace(code, attribute, `${added} ${attribute}`)

export const steps: Steps = {
    '01-brand-color': [
        (code, { shown }) => replace(code, /\/\*.*\*\//, shown(0)),
        (code, { shown }) => insertAfter(code, /import { records }.*/, shown(0)),
    ],

    '02-dark-mode': [
        (code, { inline, shown }) =>
            insertBefore(
                replace(code, 'BNavbarItem }', `BNavbarItem, ${inline('BThemeSwitcher')} }`),
                '<b-navbar-item tag="div">',
                shown(0),
            ),
        (code, { shown }) => `${code}\n${shown(0)}\n`,
    ],

    '03-sizes-and-shapes': [
        (code, { inline }) =>
            ['<b-input>', '<b-select>', '<b-button>'].reduce((code, tag) => {
                const start = inline(tag).slice(0, -1)
                return code.replaceAll(
                    new RegExp(`${start}\\s[^>]*?(?=\\s*(/?>|@click))`, 'g'),
                    (found) => `${found} ${inline('size="is-small"')}`,
                )
            }, code),
        (code, { inline }) =>
            replace(code, /(?<=<b-input[^>]*?)\s*\/>/, ` ${inline('rounded')} />`),
        (code, { inline }) => addBy(code, '@click="clear"', inline('outlined')),
    ],

    '04-icons': [
        (code, { inline }) =>
            addBy(
                replace(code, /(?<=<b-input[^>]*?)\s*\/>/, ` ${inline('icon="magnify"')} />`),
                '@click="add"',
                inline('icon-left="plus"'),
            ),
        (code, { inline, shown }) =>
            replace(
                replace(code, 'BTableColumn }', `BTableColumn, ${inline('BTooltip')} }`),
                /<b-button[\s\S]*<\/b-button>/,
                shown(0),
            ),
    ],
}
