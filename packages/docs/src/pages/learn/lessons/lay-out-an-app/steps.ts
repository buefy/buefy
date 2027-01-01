import { addTo, insertAfter, insertBefore, replace } from '../steps'
import type { Steps } from '../steps'

/** Adds code at the end of the script. */
const toScript = (code: string, added: string) => insertBefore(code, '</script>', added)

export const steps: Steps = {
    '01-navbar': [
        (code, { shown }) => replace(`${shown(0)}\n${code}`, /<nav[\s\S]*<\/nav>/, shown(1)),
        (code, { shown, inline }) => insertBefore(code, inline('</b-navbar>'), shown(0)),
    ],

    '02-user-menu': [
        (code, { shown }) =>
            insertAfter(
                replace(code, /import .* from 'buefy'/, shown(0)),
                /<b-navbar-item tag="div">[\s\S]*?<\/b-navbar-item>/,
                shown(1),
            ),
        (code, { shown, inline }) => {
            const clicks = {
                Profile: inline(`@click="toast.open('This is your profile.')"`),
                'Sign out': inline(`@click="toast.open('You are signed out.')"`),
            }
            return Object.entries(clicks).reduce(
                (code, [item, click]) =>
                    replace(code, `<b-dropdown-item>${item}`, `<b-dropdown-item ${click}>${item}`),
                insertAfter(
                    replace(code, 'BNavbarItem,\n}', `BNavbarItem,\n${inline('useToast')},\n}`),
                    "from 'buefy'",
                    shown(0),
                ),
            )
        },
    ],

    '03-side-menu': [
        (code, { shown }) =>
            replace(
                insertAfter(code, '<script setup lang="ts">', shown(0)),
                /<a\s[\s\S]*<\/a>/,
                shown(1),
            ),
        (code, { shown }) =>
            replace(code, /(?<=<script setup lang="ts">)[\s\S]*(?=<\/script>)/, `\n${shown(0)}\n`),
        (code, { shown }) => replace(code, /<h1[\s\S]*<ThrowbackTable \/>/, shown(0)),
        (code, { shown, inline }) =>
            insertAfter(
                insertAfter(code, inline('<main class="section">'), shown(0)),
                inline('</main>'),
                shown(1),
            ),
        (code, { inline }) => {
            const inert = inline(':inert="isDrawerOpen || undefined"')
            return replace(
                replace(code, inline('<AppNavbar />'), `<AppNavbar ${inert} />`),
                inline('<main class="section">'),
                `<main class="section" ${inert}>`,
            )
        },
    ],

    '04-tabs': [
        (code, { shown }) => toScript(code, shown(0)),
        (code, { shown, inline }) =>
            replace(
                replace(
                    code,
                    '{ BButton, BSidebar }',
                    `{ BButton, ${inline('BCheckbox')}, BSidebar, ${inline('BTabItem')}, ${inline('BTabs')} }`,
                ),
                inline('<ThrowbackTable />'),
                shown(0),
            ),
    ],

    '05-fit-a-phone': [
        (code, { shown }) => insertAfter(code, /import ThrowbackTable.*/, shown(0)),
        (code, { shown }) => toScript(code, shown(0)),
        (code, { shown }) => insertBefore(code, /<b-tabs /, shown(0)),
        (code, { shown }) => insertAfter(code, 'label="Maintainer"', shown(0)),
    ],
}
