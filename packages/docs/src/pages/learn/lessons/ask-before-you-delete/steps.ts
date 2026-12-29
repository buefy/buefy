import { addTo, insertAfter, insertBefore, replace } from '../steps'
import type { Steps } from '../steps'

export const steps: Steps = {
    '01-confirm': [
        (code, { shown }) =>
            insertAfter(
                insertAfter(code, /import .* from 'vue'/, shown(0)),
                /import { throwbacks } .*/,
                shown(1),
            ),
        (code, { shown }) => insertBefore(code, '</script>', shown(0)),
        (code, { shown }) => replace(code, /<throwback-table.*\/>/, shown(0)),
        (code, { shown }) => replace(code, /onConfirm: .*/, shown(0)),
    ],

    '02-undo': [
        (code, { shown }) =>
            replace(
                replace(code, /import .* from 'vue'\nimport .* from 'buefy'/, shown(0)),
                /const dialog[\s\S]*(?=<\/script>)/,
                `${shown(1)}\n`,
            ),
        (code, { shown }) => insertBefore(code, '</script>', shown(0)),
        (code, { inline }) =>
            replace(
                replace(code, ':records="records"', inline(':records="shown"')),
                /@click="[^"]*"/,
                inline('@click="remove(row)"'),
            ),
        (code, { shown }) =>
            replace(
                insertAfter(code, /onAction: [\s\S]*?\n {8}},/, shown(1)),
                /}\s*(?=<\/script>)/,
                `${shown(0)}\n}\n`,
            ),
    ],

    '03-edit-in-a-modal': [
        (code, { shown }) => replace(code, /import .* from 'buefy'/, shown(0)),
        (code, { shown }) => insertBefore(code, '</script>', shown(0)),
        (code, { shown }) => insertBefore(code, '<b-button', shown(0)),
        (code, { shown }) => insertAfter(code, '</throwback-table>', shown(0)),
        (code, { shown }) =>
            insertBefore(
                insertAfter(code, '<script setup lang="ts">', shown(0)),
                '</script>',
                shown(1),
            ),
        (code, { shown }) => replace(code, /<form[\s\S]*<\/form>/, shown(0)),
    ],

    '04-when-it-fails': [
        (code, { shown }) => insertAfter(code, 'const isEditing = ref(false)', shown(0)),
        (code, { shown }) => replace(code, /function save[\s\S]*?\n}/, shown(0)),
        (code, { inline }) =>
            insertBefore(code, inline('isEditing.value = true'), inline('hasFailed.value = false')),
        (code, { shown, inline }) =>
            addTo(
                addTo(
                    code,
                    inline('<b-modal>'),
                    inline(':can-cancel="!isSaving"'),
                    ':auto-focus="false"',
                ),
                inline('<edit-form>'),
                shown(0),
                ':record="edited"',
            ),
        (code, { shown, inline }) =>
            replace(
                replace(code, 'BInput,', `BInput, ${inline('BMessage')},`),
                /const props = .*/,
                shown(0),
            ),
        (code, { shown, inline }) =>
            replace(
                code,
                new RegExp(`${inline('<div class="buttons">')}[\\s\\S]*?</div>`),
                shown(0),
            ),
    ],
}
