import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, onTestFinished, vi } from 'vitest'

import { BClockpicker } from '@components/clockpicker'
import { BColorpicker } from '@components/colorpicker'
import { BDatepicker } from '@components/datepicker'
import { BField } from '@components/field'
import { BInput } from '@components/input'
import { BNumberinput } from '@components/numberinput'
import { BOtpinput } from '@components/otpinput'
import { BTaginput } from '@components/taginput'
import { BTimepicker } from '@components/timepicker'
import { part } from '../../test-adapters/parts'

const usePhone = () => {
    const userAgent = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Android')
    onTestFinished(() => userAgent.mockRestore())
}

const mountInField = (name: string, attributes = '') => {
    const wrapper = mount(
        {
            components: {
                BClockpicker,
                BColorpicker,
                BDatepicker,
                BField,
                BInput,
                BNumberinput,
                BOtpinput,
                BTaginput,
                BTimepicker,
            },
            props: { message: { type: String, default: 'Missing' } },
            template: `<b-field><b-${name} ref="control" ${attributes} :validation-message="message" /></b-field>`,
        },
        { attachTo: document.body },
    )
    onTestFinished(() => wrapper.unmount())
    const input = wrapper.find('input')
    // every message that the field shows, also for a moment
    const field = wrapper.findComponent(BField)
    const shown: string[] = []
    field.vm.$watch(
        'newMessage',
        (message: string | null) => {
            if (message) shown.push(message)
        },
        { flush: 'sync' },
    )
    return {
        wrapper,
        input,
        shown,
        leave: async () => {
            input.element.focus()
            input.element.blur()
            await flushPromises()
        },
        messages: () => wrapper.findAll(part('field.message')).map((help) => help.text()),
    }
}

// https://github.com/buefy/buefy/issues/4733
describe('validation-message', () => {
    describe.each(['computer', 'phone'])('on a %s', (device) => {
        it.each(['timepicker', 'clockpicker'])('is the only text of b-%s', async (name) => {
            if (device === 'phone') usePhone()
            const { wrapper, input, shown, leave, messages } = mountInField(
                name,
                'editable required',
            )
            expect(input.attributes('type')).toBe(device === 'phone' ? 'time' : 'text')
            await leave()
            expect(messages()).toEqual(['Missing'])

            // closing the dropdown validates again
            const picker = wrapper.vm.$refs.control as InstanceType<typeof BTimepicker>
            picker.onActiveChange(false)
            await flushPromises()
            expect(messages()).toEqual(['Missing'])
            expect(new Set(shown)).toEqual(new Set(['Missing']))

            await input.setValue('10:30')
            await input.trigger('change')
            await flushPromises()
            expect(messages()).toEqual([])
        })

        it.each(['input', 'numberinput', 'otpinput', 'timepicker', 'clockpicker'])(
            'of b-%s changes with the next check',
            async (name) => {
                if (device === 'phone') usePhone()
                const { wrapper, leave, messages } = mountInField(name, 'editable required')
                await leave()
                await wrapper.setProps({ message: 'Still missing' })
                await flushPromises()
                expect(messages()).toEqual(['Missing'])
                await leave()
                expect(messages()).toEqual(['Still missing'])
            },
        )
    })

    it.each([
        ['datepicker', 'editable required', 'computer'],
        ['datepicker', 'editable required', 'phone'],
        ['colorpicker', 'mobile-native', 'phone'],
    ])('is the only text of b-%s %s on a %s', async (name, attributes, device) => {
        if (device === 'phone') usePhone()
        const { wrapper, input, shown, leave, messages } = mountInField(name, attributes)
        // a color input always has a value
        input.element.setCustomValidity('Invalid')
        await leave()
        const picker = wrapper.vm.$refs.control as InstanceType<typeof BDatepicker>
        picker.onActiveChange(false)
        await flushPromises()
        expect(messages()).toEqual(['Missing'])
        expect(new Set(shown)).toEqual(new Set(['Missing']))
    })

    it('is the only text of b-numberinput', async () => {
        const { input, shown, leave, messages } = mountInField('numberinput', 'required')
        await leave()
        expect(messages()).toEqual(['Missing'])
        expect(new Set(shown)).toEqual(new Set(['Missing']))

        await input.setValue('1')
        await leave()
        expect(messages()).toEqual([])
    })

    it('is the only text of b-taginput while the user types', async () => {
        const { input, shown, messages } = mountInField('taginput', 'required')
        await input.setValue('a')
        await input.setValue('')
        await flushPromises()
        expect(messages()).toEqual(['Missing'])
        expect(new Set(shown)).toEqual(new Set(['Missing']))
    })
})
