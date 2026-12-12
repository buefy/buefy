import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import BField from '@components/field/Field.vue'
import BAutocomplete from '@components/autocomplete/Autocomplete.vue'
import BClockpicker from '@components/clockpicker/Clockpicker.vue'
import BDatepicker from '@components/datepicker/Datepicker.vue'
import BInput from '@components/input/Input.vue'
import BNumberinput from '@components/numberinput/Numberinput.vue'
import BSelect from '@components/select/Select.vue'
import BTaginput from '@components/taginput/Taginput.vue'
import BTimepicker from '@components/timepicker/Timepicker.vue'
import BUpload from '@components/upload/Upload.vue'

// #4159: with compat-fallthrough, `id` used to land on the wrapper <div>, so
// `<b-field label-for>` pointed at an element a <label> cannot label
const components = {
    'b-field': BField,
    'b-autocomplete': BAutocomplete,
    'b-clockpicker': BClockpicker,
    'b-datepicker': BDatepicker,
    'b-input': BInput,
    'b-numberinput': BNumberinput,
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
        expect(wrapper.find('#target').classes()).toContain('control')
    })

    it('keeps the id on the root outside a field', () => {
        const wrapper = render('<b-input id="target" />')
        expect(wrapper.find('#target').classes()).toContain('control')
    })

    it('moves only the id of the targeted control', () => {
        const wrapper = render(`
            <b-field label="Label" label-for="second" grouped>
                <b-input id="first" />
                <b-input id="second" />
            </b-field>`)
        expect(wrapper.find('#first').classes()).toContain('control')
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
        expect(wrapper.find('#target').classes()).toContain('control')
        await wrapper.setData({ labelFor: 'target' })
        expect(wrapper.find('#target').element.tagName).toBe('INPUT')
    })
})
