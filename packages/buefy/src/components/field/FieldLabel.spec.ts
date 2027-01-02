import { createSSRApp, defineComponent, h, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { mount } from '@vue/test-utils'
import type { ComponentMountingOptions, VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import {
    BAutocomplete,
    BCheckbox,
    BCheckboxButton,
    BDropdown,
    BRadio,
    BRadioButton,
    BRate,
    BSlider,
    BSwitch,
    BTable,
    BClockpicker,
    BColorpicker,
    BDatepicker,
    BDatetimepicker,
    BField,
    BInput,
    BModal,
    BNumberinput,
    BOtpinput,
    BSelect,
    BSidebar,
    BTaginput,
    BTimepicker,
    BUpload,
} from '../..'
import { part } from '../../../test-adapters/parts'

const components = {
    BAutocomplete,
    BCheckbox,
    BCheckboxButton,
    BDropdown,
    BRadio,
    BRadioButton,
    BRate,
    BSlider,
    BSwitch,
    BTable,
    BClockpicker,
    BColorpicker,
    BDatepicker,
    BDatetimepicker,
    BField,
    BInput,
    BModal,
    BNumberinput,
    BOtpinput,
    BSelect,
    BSidebar,
    BTaginput,
    BTimepicker,
    BUpload,
}

describe('BField label', () => {
    let wrapper: VueWrapper | undefined
    const render = async (template: string, data: object = {}) => {
        const options: ComponentMountingOptions<unknown> = { attachTo: document.body }
        wrapper = mount(defineComponent({ components, data: () => data, template }), options)
        await nextTick()
        return wrapper
    }
    const label = (text = 'Name') =>
        [...document.querySelectorAll('label')].find(
            (el) => el.matches(part('field.label')) && el.textContent!.trim() === text,
        )!
    // what a click on the label focuses
    const target = (text?: string) => label(text).control
    const group = () => {
        const groups = [...document.querySelectorAll('[role="group"]')]
        return groups.map((el) => document.getElementById(el.getAttribute('aria-labelledby')!))
    }

    afterEach(() => {
        wrapper?.unmount()
        wrapper = undefined
    })

    it.each([
        ['<b-input />', 'input'],
        ['<b-input type="textarea" />', 'textarea'],
        ['<b-select><option>A</option></b-select>', 'select'],
        ['<b-numberinput />', 'input'],
        ['<b-otpinput />', 'input'],
        ['<b-autocomplete />', 'input'],
        ['<b-taginput />', 'input'],
        ['<b-upload />', 'input'],
        ['<b-datepicker />', 'input'],
        ['<b-timepicker />', 'input'],
        ['<b-clockpicker />', 'input'],
        ['<b-datetimepicker />', 'input'],
    ])('points to the input of %s', async (control, selector) => {
        await render(`<b-field label="Name">${control}</b-field>`)
        const input = document.querySelector(`${part('field')} ${selector}`)
        expect(input).toBeTruthy()
        expect(target()).toBe(input)
        expect(group()).toEqual([])
    })

    it.each([
        ['two inputs', '<b-input /><b-input />'],
        ['a colorpicker', '<b-colorpicker />'],
        ['an inline datepicker', '<b-datepicker inline />'],
        ['an inline datetimepicker', '<b-datetimepicker inline />'],
        ['radios', '<b-radio native-value="a" /><b-radio native-value="b" />'],
        ['radio buttons', '<b-radio-button native-value="a" />'],
        ['a checkbox', '<b-checkbox />'],
        ['a checkbox button', '<b-checkbox-button native-value="a" />'],
        ['a switch', '<b-switch />'],
        ['a slider', '<b-slider />'],
        ['a rate', '<b-rate />'],
        ['a radio and an input', '<b-radio native-value="a" /><b-input />'],
        ['labeled fields', '<b-field label="A"><b-input /></b-field><b-input />'],
    ])('names a group with %s', async (_, controls) => {
        await render(`<b-field label="Name">${controls}</b-field>`)
        expect(group()).toEqual([label()])
        expect(label().htmlFor).toBe('')
    })

    it.each([
        ['horizontal', '<b-field label="Name" horizontal><b-input /></b-field>'],
        ['grouped', '<b-field label="Name" grouped><b-input /><p>Text</p></b-field>'],
        ['addons', '<b-field label="Name"><b-input /><p>Text</p></b-field>'],
        ['nested', '<b-field label="Name"><b-field><b-input /></b-field></b-field>'],
        ['label slot', '<b-field><template #label>Name</template><b-input /></b-field>'],
    ])('points to the input of a field with %s', async (_, template) => {
        await render(template)
        expect(target()).toBe(document.querySelector('input'))
        expect(group()).toEqual([])
    })

    it('belongs to the closest field, and the outer one is a group', async () => {
        await render(`<b-field label="Outer">
            <b-input class="outer" />
            <b-field label="Inner"><b-input class="inner" /></b-field>
        </b-field>`)
        expect(group()).toEqual([label('Outer')])
        expect(target('Inner')!.closest('.inner')).toBeTruthy()
    })

    it('does nothing for a field without a label, or without a form component', async () => {
        await render('<b-field><b-input /></b-field><b-field label="Name"><input /></b-field>')
        expect(document.querySelector('input[id]')).toBeNull()
        expect(label().hasAttribute('for')).toBe(false)
        expect(group()).toEqual([])
    })

    it.each([
        ['a dropdown', '<b-dropdown inline><b-input class="search" /></b-dropdown>'],
        [
            'a table',
            `<b-table :data="[{}]" :columns="[{ field: 'a', label: 'A', sortable: true }]" />`,
        ],
    ])('is not for the controls in %s', async (_, content) => {
        await render(`<b-field label="Name">${content}</b-field>`)
        expect(
            document.querySelector(`.search input, ${part('table.mobile-sort')} select`),
        ).toBeTruthy()
        expect(target()).toBeNull()
        expect(group()).toEqual([])
    })

    it.each(['b-modal', 'b-sidebar'])('is not for the controls in an open %s', async (overlay) => {
        await render(`<b-field label="Name"><b-select />
            <${overlay} :model-value="true">
                <b-input class="outside" />
                <b-field label="Inner"><b-input class="inner" /></b-field>
            </${overlay}>
        </b-field>`)
        expect(document.querySelector('.outside input')).toBeTruthy()
        expect(target()).toBe(document.querySelector('select'))
        expect(target('Inner')!.closest('.inner')).toBeTruthy()
        expect(group()).toEqual([])
    })

    it('works in the footer of a picker', async () => {
        await render(`<b-field label="Day"><b-datepicker inline>
            <b-field label="Name"><b-input class="inner" /></b-field>
        </b-datepicker></b-field>`)
        expect(target()!.closest('.inner')).toBeTruthy()
        expect(group()).toEqual([label('Day')])
    })

    it('ignores hidden inputs and controls in the label', async () => {
        await render(`<b-field>
            <template #label>Name<b-checkbox /></template>
            <b-input type="hidden" /><b-input class="shown" />
        </b-field>`)
        expect(target()!.closest('.shown')).toBeTruthy()
        expect(group()).toEqual([])
    })

    it('keeps the aria-label of the field', async () => {
        await render('<b-field label="Name" aria-label="Better"><b-input /><b-input /></b-field>')
        const field = document.querySelector('[role="group"]')!
        expect(field.getAttribute('aria-label')).toBe('Better')
        expect(field.hasAttribute('aria-labelledby')).toBe(false)
    })

    it('follows controls in keep-alive', async () => {
        const app = await render(
            `<b-field label="Name"><keep-alive>
                <b-input v-if="shown === 'input'" />
                <b-select v-else-if="shown === 'select'" />
            </keep-alive></b-field>`,
            { shown: 'input' },
        )
        for (const shown of ['select', 'input', 'select', 'input']) {
            await app.setData({ shown })
            await nextTick()
            expect(target()).toBe(document.querySelector(shown))
            expect(group()).toEqual([])
        }
        await app.setData({ shown: '' })
        await nextTick()
        expect(label().hasAttribute('for')).toBe(false)
    })

    it('follows an input that becomes a textarea', async () => {
        const app = await render('<b-field label="Name"><b-input :type="type" /></b-field>', {
            type: 'text',
        })
        await app.setData({ type: 'textarea' })
        await nextTick()
        expect(target()).toBe(document.querySelector('textarea'))
    })

    it('mounts controls with another provider of BField', () => {
        wrapper = mount(BInput, { global: { provide: { BField: {} } } })
        expect(wrapper.find('input').exists()).toBe(true)
    })

    it('keeps label-for', async () => {
        await render(`<b-field label="Name" label-for="mine"><b-input id="mine" /><b-input />
            </b-field>`)
        expect(target()!.id).toBe('mine')
        expect(group()).toEqual([])
    })

    it('keeps the ids of the app', async () => {
        await render(`<div>
            <b-field label="Native"><b-input id="a" :compat-fallthrough="false" /></b-field>
            <b-field label="Root"><b-input id="b" /></b-field>
        </div>`)
        expect(target('Native')!.id).toBe('a')
        expect(document.getElementById('b')!.contains(target('Root'))).toBe(true)
    })

    it('follows changes', async () => {
        const data = {
            id: 'a' as string | undefined,
            second: false,
            name: 'Name',
            labelFor: undefined,
        }
        const app = await render(
            `<b-field :label="name" :label-for="labelFor">
                <b-input :id="id" :compat-fallthrough="false" />
                <b-input v-if="second" />
            </b-field>`,
            data,
        )
        expect(label().htmlFor).toBe('a')

        for (const id of ['b', undefined]) {
            await app.setData({ id })
            await nextTick()
            expect(target()).toBe(document.querySelector('input'))
        }

        await app.setData({ second: true })
        await nextTick()
        expect(group()).toEqual([label()])
        await app.setData({ second: false })
        await nextTick()
        expect(group()).toEqual([])
        expect(target()).toBe(document.querySelector('input'))

        await app.setData({ labelFor: 'other' })
        await nextTick()
        expect(label().htmlFor).toBe('other')
        await app.setData({ labelFor: undefined })
        await nextTick()
        expect(target()).toBe(document.querySelector('input'))
    })

    it('moves to the outer field when the inner label is removed', async () => {
        const app = await render(
            `<b-field label="Outer"><b-field :label="inner"><b-input /></b-field></b-field>`,
            { inner: 'Inner' as string | undefined },
        )
        expect(target('Inner')).toBeTruthy()
        expect(target('Outer')).toBeNull()

        await app.setData({ inner: undefined })
        await nextTick()
        expect(target('Outer')).toBe(document.querySelector('input'))
    })

    it('gives every input its own id, also in several apps', async () => {
        await render('<b-field label="Name"><b-input /></b-field>')
        const other = mount(BField, {
            props: { label: 'Other' },
            slots: { default: () => h(BInput) },
            attachTo: document.body,
        })
        await nextTick()
        const ids = [...document.querySelectorAll('input')].map(({ id }) => id)
        expect(new Set(ids).size).toBe(2)
        expect(ids).not.toContain('')
        other.unmount()
    })

    it('is linked after hydration, without a mismatch', async () => {
        const Page = defineComponent({
            components,
            template: `<div>
                <b-field label="Name"><b-input /></b-field>
                <b-field label="Two"><b-input /><b-input /></b-field>
            </div>`,
        })
        const html = await renderToString(createSSRApp(Page))
        expect(html).not.toMatch(/ for=| role="group"|b-control|b-label/)

        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const error = vi.spyOn(console, 'error').mockImplementation(() => {})
        const host = document.createElement('div')
        host.innerHTML = html
        document.body.append(host)
        const app = createSSRApp(Page)
        app.mount(host)
        await nextTick()
        expect(target()).toBe(host.querySelector('input'))
        expect(group()).toEqual([label('Two')])
        expect(warn).not.toHaveBeenCalled()
        expect(error).not.toHaveBeenCalled()
        app.unmount()
        host.remove()
        vi.restoreAllMocks()
    })
})
