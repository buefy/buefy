import { defineComponent, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import { BCheckbox, BField, BInput } from '../..'
import { part, stateClass } from '../../../test-adapters/parts'

describe('BField slots that the app adds and removes', () => {
    const render = (template: string, data: object) =>
        mount(
            defineComponent({
                components: { BCheckbox, BField, BInput },
                data: () => data,
                template,
            }),
        )

    it.each([
        ['alone', '<b-field><b-input />SLOT</b-field>'],
        ['horizontal', '<b-field horizontal><b-input /><b-input />SLOT</b-field>'],
        ['grouped', '<b-field grouped><b-input /><b-input />SLOT</b-field>'],
        ['addons', '<b-field><b-input /><b-input />SLOT</b-field>'],
        ['nested', '<b-field grouped><b-field><b-input />SLOT</b-field><b-input /></b-field>'],
        [
            'nested in horizontal',
            '<b-field horizontal><b-field><b-input />SLOT</b-field><b-input /></b-field>',
        ],
    ])('shows the message slot: %s', async (_, template) => {
        const slot = '<template v-if="shown" #message>{{ text }}</template>'
        const wrapper = render(template.replace('SLOT', slot), { shown: false, text: 'Wrong' })
        const messages = () =>
            wrapper.findAll(`p${part('field.message')}`).map((help) => help.text())
        expect(messages()).toEqual([])
        for (const shown of [true, false, true, false]) {
            await wrapper.setData({ shown })
            expect(messages()).toEqual(shown ? ['Wrong'] : [])
        }
        await wrapper.setData({ shown: true, text: 'Changed' })
        expect(messages()).toEqual(['Changed'])
        wrapper.unmount()
    })

    it('shows the message prop without the slot', async () => {
        const wrapper = render(
            `<b-field message="Prop"><b-input /><template v-if="shown" #message>Slot</template>
            </b-field>`,
            { shown: true },
        )
        expect(wrapper.get(`p${part('field.message')}`).text()).toBe('Slot')
        await wrapper.setData({ shown: false })
        expect(wrapper.get(`p${part('field.message')}`).text()).toBe('Prop')
        await wrapper.setData({ shown: true })
        expect(wrapper.get(`p${part('field.message')}`).text()).toBe('Slot')
        wrapper.unmount()
    })

    it('tells the input about the message slot', async () => {
        const wrapper = render(
            '<b-field><b-input /><template v-if="shown" #message>Wrong</template></b-field>',
            { shown: false },
        )
        const input = wrapper.findComponent(BInput)
        for (const shown of [true, false]) {
            await wrapper.setData({ shown })
            expect(input.vm.hasMessage).toBe(shown)
            expect(!!wrapper.findComponent(BField).vm.hasMessage).toBe(shown)
        }
        wrapper.unmount()
    })

    it.each(['', 'horizontal'])('shows the label slot: %s', async (props) => {
        const wrapper = render(
            `<b-field ${props} label-position="on-border"><b-input />
                <template v-if="shown" #label>Name</template>
            </b-field>`,
            { shown: false },
        )
        await nextTick()
        const field = wrapper.get(part('field'))
        for (const shown of [true, false, true, false]) {
            await wrapper.setData({ shown })
            await nextTick()
            expect(
                wrapper.findAll(`label${part('field.label')}`).map((label) => label.text()),
            ).toEqual(shown ? ['Name'] : [])
            expect(field.classes(stateClass('field', 'labelPosition:on-border'))).toBe(
                shown && !props,
            )
        }
        await wrapper.setData({ shown: true })
        await nextTick()
        const { id } = wrapper.get('input').element
        expect(id).not.toBe('')
        expect(wrapper.get(`label${part('field.label')}`).attributes('for')).toBe(id)
        wrapper.unmount()
    })
})
