import { insertBefore, replace } from '../steps'
import type { Steps } from '../steps'

export const steps: Steps = {
    '01-v-model': [
        (code, { inline, shown }) =>
            replace(code, inline(':value="name" @input="rename"'), shown(0)),
        (code, { inline }) =>
            replace(code, inline(':active.sync="isOpen"'), inline('v-model="isOpen"')),
    ],

    '02-from-code': [
        (code, { shown }) => replace(code, /import \{ Dialog[\s\S]*?as Toast.*/, shown(0)),
        (code, { inline }) =>
            replace(code, inline('Dialog.confirm'), inline('dialog.confirm')).replaceAll(
                inline('Toast.open'),
                inline('toast.open'),
            ),
    ],

    '03-colors': [
        (code, { shown }) => replace(code, /\/\*[\s\S]*?\*\//, shown(0)),
        (code, { shown }) => replace(code, '59%;', `59%;\n${shown(0)}`),
        (code, { shown }) => insertBefore(code, /}\s*<\/style>/, shown(0)),
    ],

    '04-what-else': [
        (code, { inline }) =>
            replace(code, inline('<template slot="label">'), inline('<template #label>')),
        (code, { inline }) => replace(code, inline('parent: this,'), ''),
        (code, { inline }) =>
            replace(
                replace(code, 'methods: {', `${inline("emits: ['close'],")}\n    methods: {`),
                inline('this.$parent.close()'),
                inline("this.$emit('close')"),
            ),
    ],
}
