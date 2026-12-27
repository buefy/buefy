import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

import { markDeprecated } from '../build/mark-deprecated.mjs'
import BAutocomplete from './components/autocomplete/Autocomplete.vue'
import BClockpicker from './components/clockpicker/Clockpicker.vue'
import BColorpicker from './components/colorpicker/Colorpicker.vue'
import BDatepicker from './components/datepicker/Datepicker.vue'
import BDatetimepicker from './components/datetimepicker/Datetimepicker.vue'
import BDialog from './components/dialog/Dialog.vue'
import BInput from './components/input/Input.vue'
import BModal from './components/modal/Modal.vue'
import BNotification from './components/notification/Notification.vue'
import BNumberinput from './components/numberinput/Numberinput.vue'
import BSelect from './components/select/Select.vue'
import BTaginput from './components/taginput/Taginput.vue'
import BTimepicker from './components/timepicker/Timepicker.vue'
import BUpload from './components/upload/Upload.vue'
import FormElementMixin from './utils/FormElementMixin'
import MessageMixin from './utils/MessageMixin'
import TimepickerMixin from './utils/TimepickerMixin'

type Props = Record<string, unknown>

/** The props that a component declares again, only to deprecate them: file, origin and names. */
const REDECLARED: [string, unknown, unknown, string[]][] = [
    ['autocomplete/Autocomplete', BAutocomplete, FormElementMixin, ['locale']],
    ['clockpicker/Clockpicker', BClockpicker, FormElementMixin, ['maxlength']],
    [
        'clockpicker/Clockpicker',
        BClockpicker,
        TimepickerMixin,
        ['tzOffset', 'focusable', 'incrementSeconds'],
    ],
    ['colorpicker/Colorpicker', BColorpicker, FormElementMixin, ['maxlength', 'locale']],
    ['datepicker/Datepicker', BDatepicker, FormElementMixin, ['maxlength']],
    ['datetimepicker/Datetimepicker', BDatetimepicker, FormElementMixin, ['maxlength']],
    [
        'dialog/Dialog',
        BDialog,
        BModal,
        [
            'component',
            'content',
            'props',
            'events',
            'width',
            'hasModalCard',
            'fullScreen',
            'autoFocus',
            'closeButtonAriaLabel',
            'destroyOnHide',
            'renderOnMounted',
        ],
    ],
    ['input/Input', BInput, FormElementMixin, ['locale']],
    ['notification/Notification', BNotification, MessageMixin, ['title']],
    ['numberinput/Numberinput', BNumberinput, FormElementMixin, ['maxlength', 'locale']],
    ['select/Select', BSelect, FormElementMixin, ['maxlength', 'locale', 'statusIcon']],
    ['taginput/Taginput', BTaginput, FormElementMixin, ['locale']],
    ['timepicker/Timepicker', BTimepicker, FormElementMixin, ['maxlength']],
    ['timepicker/Timepicker', BTimepicker, TimepickerMixin, ['tzOffset']],
    [
        'upload/Upload',
        BUpload,
        FormElementMixin,
        ['size', 'icon', 'iconPack', 'maxlength', 'locale', 'statusIcon'],
    ],
]

/** Deprecated props that a component defines itself. */
const OWN = ['closeOnClick']

const props = (component: unknown) => (component as { props: Props }).props

/** What Vue does with a prop: the types it accepts, and the value without one. */
const definition = (prop: unknown) => {
    const options =
        typeof prop === 'function' || Array.isArray(prop)
            ? { type: prop }
            : (prop as { type: unknown; default?: unknown })
    const value = 'default' in options ? options.default : undefined
    return { type: options.type, default: typeof value === 'function' ? value() : value }
}

const markedInSource = (file: string) => {
    const path = resolve(__dirname, `components/${file}.vue`)
    const marks = readFileSync(path, 'utf-8').matchAll(/@deprecated(?:(?!\*\/)[^])*\*\/\s*(\w+):/g)
    return [...marks].map(([, name]) => name).filter((name) => !OWN.includes(name!))
}

describe('props that are declared again to deprecate them (#4661)', () => {
    it.each(REDECLARED)('%s defines them as before', (_, component, origin, names) => {
        for (const name of names) {
            expect(props(origin)).toHaveProperty(name)
            expect(definition(props(component)[name])).toEqual(definition(props(origin)[name]))
        }
    })

    it.each([...new Set(REDECLARED.map(([file]) => file))])('%s has no other ones', (file) => {
        const listed = REDECLARED.filter(([other]) => other === file).flatMap(
            ([, , , names]) => names,
        )

        expect(markedInSource(file).sort()).toEqual(listed.sort())
    })
})

describe('markDeprecated', () => {
    const dts = `
declare const Upload: DefineComponent<{
/** @deprecated Not here. */
locale: StringConstructor;
}, {}, {}, {}, {}, DefineComponent<{
locale: StringConstructor;
}>, {}, {}, {}, Readonly<ExtractPropTypes<{
locale: StringConstructor;
}>>, {
locale: string;
child: DefineComponent<{
locale: StringConstructor;
}>;
method(options: { locale: string }): DefineComponent<{
locale: StringConstructor;
}>;
}>;
declare const Input: DefineComponent<{
locale: StringConstructor;
}>;
export interface Options {
    locale?: string;
}
`

    it('repeats the comment in the type of that component only', () => {
        const [upload, input] = markDeprecated(dts).split('declare const Input')

        // not those of `child` and `method`, which are other types
        expect(upload!.match(/@deprecated Not here/g)).toHaveLength(4)
        expect(input).not.toContain('@deprecated')
    })

    it('throws if there is nothing to copy', () => {
        expect(() => markDeprecated('declare const a: DefineComponent<{ b: string }>')).toThrow(
            'found no comment',
        )
    })

    it('throws if it misses a declaration', () => {
        expect(() =>
            markDeprecated(`
declare const Select: DefineComponent<{
/** @deprecated Not here. */
locale: StringConstructor;
}, { locale: string }, Partial<{ locale: string }>>;
`),
        ).toThrow('`locale` on line')
    })
})
