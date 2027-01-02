import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import BField from '@components/field/Field.vue'
import BAutocomplete from '@components/autocomplete/Autocomplete.vue'
import BClockpicker from '@components/clockpicker/Clockpicker.vue'
import BDatepicker from '@components/datepicker/Datepicker.vue'
import BInput from '@components/input/Input.vue'
import BNumberinput from '@components/numberinput/Numberinput.vue'
import BOtpinput from '@components/otpinput/Otpinput.vue'
import BSelect from '@components/select/Select.vue'
import BTaginput from '@components/taginput/Taginput.vue'
import BTimepicker from '@components/timepicker/Timepicker.vue'
import BUpload from '@components/upload/Upload.vue'
import { part } from '../../../test-adapters/parts'

// #4159: with compat-fallthrough, `id` used to land on the wrapper <div>, so
// `<b-field label-for>` pointed at an element a <label> cannot label
const components = {
    'b-field': BField,
    'b-autocomplete': BAutocomplete,
    'b-clockpicker': BClockpicker,
    'b-datepicker': BDatepicker,
    'b-input': BInput,
    'b-numberinput': BNumberinput,
    'b-otpinput': BOtpinput,
    'b-select': BSelect,
    'b-taginput': BTaginput,
    'b-timepicker': BTimepicker,
    'b-upload': BUpload,
}

enableAutoUnmount(afterEach)

const render = (template: string) =>
    mount({ template }, { global: { components }, attachTo: document.body })

const controls: [string, string][] = [
    ['b-input', 'INPUT'],
    ['b-input type="textarea"', 'TEXTAREA'],
    ['b-select', 'SELECT'],
    ['b-numberinput', 'INPUT'],
    ['b-otpinput', 'INPUT'],
    ['b-autocomplete :data="[]"', 'INPUT'],
    ['b-taginput', 'INPUT'],
    ['b-datepicker', 'INPUT'],
    ['b-timepicker', 'INPUT'],
    ['b-clockpicker', 'INPUT'],
    ['b-upload', 'INPUT'],
]

describe('BField label-for', () => {
    describe.each([true, false])('compat-fallthrough: %s', (compat) => {
        it.each(controls)('labels the native element of <%s>', (control, tagName) => {
            const wrapper = render(`
                <b-field label="Label" label-for="target">
                    <${control} id="target" class="custom" :compat-fallthrough="${compat}" />
                </b-field>`)
            const targets = wrapper.findAll('#target')
            expect(targets).toHaveLength(1)
            const target = targets[0].element as HTMLInputElement
            expect(target.tagName).toBe(tagName)
            expect(target.labels?.[0]?.textContent?.trim()).toBe('Label')
            // compat-fallthrough still decides where `class` goes
            expect(target.classList.contains('custom')).toBe(!compat)
        })
    })

    it('keeps the id on the root if no label-for targets it', () => {
        const wrapper = render(`
            <b-field label="Label" label-for="other">
                <b-input id="target" />
            </b-field>`)
        expect(wrapper.find('#target').element.matches(part('input.control'))).toBe(true)
    })

    it('keeps the id on the root outside a field', () => {
        const wrapper = render('<b-input id="target" />')
        expect(wrapper.find('#target').element.matches(part('input.control'))).toBe(true)
    })

    // the inner Buefy control used to keep compat-fallthrough on, so these
    // attributes landed on its wrapper rather than the native input
    it.each(controls.filter(([, tagName]) => tagName === 'INPUT'))(
        'applies attributes of <%s> to the native element without compat-fallthrough',
        (control) => {
            const wrapper = render(
                `<${control} id="target" class="custom" style="color: red" :compat-fallthrough="false" />`,
            )
            const target = wrapper.find('#target')
            expect(target.element.tagName).toBe('INPUT')
            expect(target.classes()).toContain('custom')
            expect(target.attributes('style')).toContain('color: red')
        },
    )

    it('moves the id when a full taginput gets room for its input', async () => {
        const wrapper = mount(
            {
                template: `
                    <b-field label="Label" label-for="target">
                        <b-taginput id="target" :maxtags="2" v-model="tags" />
                    </b-field>`,
                data: () => ({ tags: ['a', 'b'] }),
            },
            { global: { components } },
        )
        expect(wrapper.find('#target').element.tagName).toBe('DIV')
        await wrapper.setData({ tags: ['a'] })
        expect(wrapper.findAll('#target')).toHaveLength(1)
        expect(wrapper.find('#target').element.tagName).toBe('INPUT')
    })

    it('looks through a nested field without label-for', () => {
        const wrapper = render(`
            <b-field label="Label" label-for="target">
                <b-field>
                    <b-input id="target" />
                </b-field>
            </b-field>`)
        expect(wrapper.find('#target').element.tagName).toBe('INPUT')
    })

    it('moves only the id of the targeted control', () => {
        const wrapper = render(`
            <b-field label="Label" label-for="second" grouped>
                <b-input id="first" />
                <b-input id="second" />
            </b-field>`)
        expect(wrapper.find('#first').element.matches(part('input.control'))).toBe(true)
        expect(wrapper.find('#second').element.tagName).toBe('INPUT')
    })

    it.each([
        ['grouped', 'grouped'],
        ['addons', ''],
        ['horizontal', 'horizontal'],
    ])('looks through the inner fields of a %s field', (_, attrs) => {
        const wrapper = render(`
            <b-field label="Label" label-for="target" ${attrs}>
                <b-input id="target" />
                <b-input />
            </b-field>`)
        const target = wrapper.find('#target').element as HTMLInputElement
        expect(target.tagName).toBe('INPUT')
        expect(target.labels).toHaveLength(1)
    })

    it.each([
        ['an inline <b-datepicker>', '<b-datepicker id="target" inline />'],
        ['an inline <b-timepicker>', '<b-timepicker id="target" inline />'],
        [
            'a <b-datepicker> with a custom trigger',
            '<b-datepicker id="target"><template #trigger><button>Pick</button></template></b-datepicker>',
        ],
        [
            'a full <b-taginput>',
            `<b-taginput id="target" :maxtags="2" :model-value="['a', 'b']" />`,
        ],
    ])('keeps the id on the root of %s', (_, control) => {
        const wrapper = render(`<b-field label="Label" label-for="target">${control}</b-field>`)
        const targets = wrapper.findAll('#target')
        expect(targets).toHaveLength(1)
        expect(targets[0].element.tagName).toBe('DIV')
    })

    it('follows a label-for that changes', async () => {
        const wrapper = mount(
            {
                template: `
                    <b-field label="Label" :label-for="labelFor">
                        <b-input id="target" />
                    </b-field>`,
                data: () => ({ labelFor: 'other' }),
            },
            { global: { components } },
        )
        expect(wrapper.find('#target').element.matches(part('input.control'))).toBe(true)
        await wrapper.setData({ labelFor: 'target' })
        expect(wrapper.find('#target').element.tagName).toBe('INPUT')
    })
})
