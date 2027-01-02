import { flushPromises, shallowMount, mount } from '@vue/test-utils'
import type { ComponentMountingOptions, VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import BCheckbox from '@components/checkbox/Checkbox.vue'
import BField from '@components/field/Field.vue'
import type { FieldMessageProp } from '@components/field/Field.vue'
import BFieldBody from '@components/field/FieldBody.vue'
import BInput from '@components/input/Input.vue'
import { part, stateClass } from '../../../test-adapters/parts'

type BFieldInstance = InstanceType<typeof BField>

const components = {
    'b-field': BField,
    'b-field-body': BFieldBody,
    'b-input': BInput,
}

describe('BField', () => {
    it('is called', () => {
        const wrapper = shallowMount(BField)
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BField')
    })

    it('render correctly', () => {
        const wrapper = shallowMount(BField)
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('sets fieldLabelSize to "is-normal" when horizontal==true and input elements are inside', () => {
        const wrapper = mount(BField, {
            props: { horizontal: true },
            slots: { default: [BInput] },
            global: {
                components,
            },
        })

        expect(wrapper.vm.$data).toEqual(expect.objectContaining({ fieldLabelSize: 'is-normal' }))
    })

    it('sets input class with type value when prop "type" is changed dynamically', async () => {
        const type = 'is-danger'
        const wrapper = mount(BField, {
            slots: { default: [BInput] },
            global: {
                components,
            },
        })
        await wrapper.setProps({ type })
        expect(wrapper.find(part('input')).classes()).toContain(stateClass('input', 'type:danger'))
    })

    describe('class names for the root div.field', () => {
        it('contains "is-expanded" when prop "expanded" is set', () => {
            const wrapper = shallowMount(BField, { props: { expanded: true } })
            expect(wrapper.find(part('field')).classes()).toContain(stateClass('field', 'expanded'))
        })
    })

    describe('Passing a message prop', () => {
        // `slot` may be a template string
        const generateMountOptions = ({
            message,
            slot,
        }: {
            message: FieldMessageProp
            slot?: string
        }) => {
            return {
                props: { message },
                slots: {
                    default: [BInput, '<button class="button">Button</button>'],
                    ...(slot ? { message: slot } : {}),
                },
                global: {
                    components,
                },
            }
        }

        it('adds a help <p> element in the root div.field when "message" prop is passed', () => {
            const message = 'Some string message'
            const mountOptions = generateMountOptions({ message })
            const wrapper = shallowMount(BField, mountOptions)
            expect(
                wrapper
                    .find(part('field'))
                    .find(`p${part('field.message')}`)
                    .text(),
            ).toEqual(message)
        })

        it('changes the <p> element content in the root div.field when "message" prop is changed dynamically', async () => {
            const message = 'Some string message'
            const mountOptions = generateMountOptions({ message: 'initial message' })
            const wrapper = shallowMount(BField, mountOptions)
            await wrapper.setProps({ message })
            expect(
                wrapper
                    .find(part('field'))
                    .find(`p${part('field.message')}`)
                    .text(),
            ).toEqual(message)
        })

        it('given an array of string as message, it joins the messages with line breaks', () => {
            const message = [
                'Some string message 1',
                'Some string message 2',
                'Some string message 3',
                'Some string message 4',
                'Some string message 5',
            ]
            const mountOptions = generateMountOptions({ message })
            const wrapper = shallowMount(BField, mountOptions)
            expect(
                wrapper
                    .find(`p${part('field.message')}`)
                    .html()
                    .split('<br>').length,
            ).toEqual(message.length)
        })

        it('given an object as message, it grabs the keys and joins them with line breaks', () => {
            const message = {
                message1: 'Some string message 1',
                message2: 'Some string message 2',
                message3: 'Some string message 3',
                message4: 'Some string message 4',
                message5: 'Some string message 5',
            }
            const mountOptions = generateMountOptions({ message })
            const wrapper = shallowMount(BField, mountOptions)
            expect(
                wrapper
                    .find(`p${part('field.message')}`)
                    .html()
                    .split('<br>').length,
            ).toEqual(Object.keys(message).length)
        })

        it(`given an array of string with an object as one of the elements as message, it grabs the
        keys of the object and joins them with the messages with line breaks`, () => {
            const message = [
                'Some string message 1',
                {
                    message2: 'Some string message 2',
                    message3: 'Some string message 3',
                },
                'Some string message 4',
                'Some string message 5',
            ]
            const mountOptions = generateMountOptions({ message })
            const wrapper = shallowMount(BField, mountOptions)
            expect(
                wrapper
                    .find(`p${part('field.message')}`)
                    .html()
                    .split('<br>').length,
            ).toEqual(5)
        })

        it('messages are passed down to the message slot', () => {
            const message = 'Some string message'
            const slot = '<template #message="{ messages }">{{ messages.join("") }}</template>'
            const mountOptions = generateMountOptions({ message, slot })
            const wrapper = shallowMount(BField, mountOptions)
            expect(wrapper.find(`p${part('field.message')}`).text()).toEqual(message)
        })
    })

    describe('managing groups', () => {
        const mountOptions = {
            props: {
                grouped: true,
            },
            slots: {
                default: [BInput, '<button class="button">Button</button>'],
            },
            global: {
                components,
            },
        }

        it('groups the children together in an inner field', () => {
            const wrapper = mount(BField, mountOptions)
            const innerField = wrapper.find(part('field.body')).find(part('field.group'))
            expect(innerField.classes()).toContain(stateClass('field.group', 'grouped'))
        })

        it('appends the classname with value of position when "position" prop is passed', () => {
            const { props } = mountOptions
            const wrapper = mount(BField, {
                ...mountOptions,
                props: {
                    ...props,
                    position: 'is-centered',
                },
            })
            const innerField = wrapper.find(part('field.body')).find(part('field.group'))
            expect(innerField.classes()).toContain(stateClass('field.group', 'grouped'))
            expect(innerField.classes()).toContain(stateClass('field.group', 'position:centered'))
        })

        it('contains "is-grouped-multiline" when prop "groupMultiline" is set', () => {
            const { props } = mountOptions
            const wrapper = mount(BField, {
                ...mountOptions,
                props: {
                    ...props,
                    groupMultiline: true,
                },
            })
            const innerField = wrapper.find(part('field.body')).find(part('field.group'))
            expect(innerField.classes()).toContain(stateClass('field.group', 'wrap'))
        })

        it('adds a label element under the root div.field when "label" prop is passed', () => {
            const { props } = mountOptions
            const wrapper = shallowMount(BField, {
                ...mountOptions,
                props: {
                    ...props,
                    label: 'Some label',
                },
            })
            expect(wrapper.find(part('field')).find('label').isVisible()).toBe(true)
        })

        it('should reflect validation status of wrapped input unless type is specified', async () => {
            const wrapper = mount(BField, mountOptions)
            const input = wrapper.findComponent(BInput)

            input.vm.setInvalid()
            await wrapper.vm.$nextTick()
            await wrapper.vm.$nextTick() // setInvalid takes effect on the first $nextTick
            expect(wrapper.vm.newType).toBe('is-danger')

            input.vm.setValidity(null, null)
            await wrapper.vm.$nextTick()
            await wrapper.vm.$nextTick() // setValidity takes effect on the first $nextTick
            expect(wrapper.vm.newType).toBeFalsy()

            await wrapper.setProps({ type: 'is-warning' })

            input.vm.setInvalid()
            await wrapper.vm.$nextTick()
            await wrapper.vm.$nextTick() // setInvalid takes effect on the first $nextTick
            expect(wrapper.vm.newType).toBe('is-warning')

            input.vm.setValidity(null, null)
            await wrapper.vm.$nextTick()
            await wrapper.vm.$nextTick() // setValidity takes effect on the first $nextTick
            expect(wrapper.vm.newType).toBe('is-warning')
        })
    })

    describe('Passing true for horizontal prop', () => {
        const generateMountOptions = (
            props?: ComponentMountingOptions<BFieldInstance>['props'],
        ) => {
            return {
                props: {
                    horizontal: true,
                    ...props,
                },
                slots: {
                    default: BField,
                },
                global: {
                    components,
                },
            }
        }

        it('adds "is-horizontal" to root div.field', () => {
            const mountOptions = generateMountOptions()
            const wrapper = shallowMount(BField, mountOptions)
            expect(wrapper.find(part('field')).classes()).toContain(
                stateClass('field', 'horizontal'),
            )
        })

        it('produces a div.field-label + .field-body', () => {
            const mountOptions = generateMountOptions()
            const wrapper = mount(BField, mountOptions)
            expect(wrapper.find(part('field')).find(part('field.label-column')).isVisible()).toBe(
                true,
            )
            expect(
                wrapper
                    .find(part('field'))
                    .find(`${part('field.label-column')} + ${part('field.body')}`)
                    .isVisible(),
            ).toBe(true)
        })

        it('adds a label element under .field-label when "label" prop is passed', () => {
            const mountOptions = generateMountOptions({ label: 'Some label' })
            const wrapper = mount(BField, mountOptions)
            expect(
                wrapper
                    .find(part('field.label-column'))
                    .find(`label${part('field.label')}`)
                    .isVisible(),
            ).toBe(true)
        })

        it('adds a help <p> element in the div.field-body when "message" prop is passed', () => {
            const message = 'Some message'
            const mountOptions = generateMountOptions({ message })
            const wrapper = mount(BField, mountOptions)
            const helpWrapper = wrapper
                .find(part('field'))
                .find(part('field.body'))
                .find(part('field.message'))
            expect(helpWrapper.isVisible()).toBe(true)
            expect(helpWrapper.text()).toEqual(message)
        })

        // #4107
        const renderWithMessageSlot = (template: string) =>
            mount(
                {
                    components: { BField, BInput },
                    template,
                },
                { global: { components } },
            )

        it('renders the "message" slot instead of the "message" prop', () => {
            const wrapper = renderWithMessageSlot(`
                <b-field label="Label" message="From the prop" horizontal>
                    <b-input />
                    <template #message="{ messages }">From the slot: {{ messages.join(', ') }}</template>
                </b-field>`)
            const helps = wrapper.findAll(`${part('field.body')} ${part('field.message')}`)
            expect(helps.length).toBe(1)
            expect(helps[0].text()).toBe('From the slot: From the prop')
        })

        it('renders the "message" slot without a "message" prop', () => {
            const wrapper = renderWithMessageSlot(`
                <b-field label="Label" horizontal>
                    <b-input />
                    <template #message>Only the slot</template>
                </b-field>`)
            expect(wrapper.find(`${part('field.body')} ${part('field.message')}`).text()).toBe(
                'Only the slot',
            )
        })

        it('renders the "message" slot once, below the first control', () => {
            const wrapper = renderWithMessageSlot(`
                <b-field label="Label" horizontal>
                    <b-input />
                    <b-input />
                    <template #message>Slot message</template>
                </b-field>`)
            const innerFields = wrapper.findAll(`${part('field.body')} > ${part('field')}`)
            expect(innerFields.length).toBe(2)
            expect(innerFields[0].find(part('field.message')).text()).toBe('Slot message')
            expect(innerFields[1].find(part('field.message')).exists()).toBe(false)
        })
    })

    describe('hasAddons with dynamic slot children', () => {
        it('returns true when multiple children are wrapped in a fragment (e.g. via v-for)', () => {
            const wrapper = mount(
                {
                    components: { BField, BInput },
                    template: '<b-field><b-input v-for="i in 2" :key="i" /></b-field>',
                },
                { global: { components } },
            )
            expect(wrapper.findComponent(BField).vm.hasAddons()).toBe(true)
            expect(wrapper.find(part('field.body')).find(part('field.group')).classes()).toContain(
                stateClass('field.group', 'addons'),
            )
        })
    })

    // #4031: the error went up to the outer field and back down as props,
    // which an input can't overwrite, so it never cleared
    describe('HTML5 validation of a horizontal field', () => {
        const renderForm = (grouped: boolean) =>
            mount(
                {
                    components: { BField, BInput },
                    data: () => ({ grouped }),
                    template: `
                        <b-field label="Name" horizontal :grouped="grouped">
                            <b-input required validation-message="Required" />
                            <b-input />
                        </b-field>`,
                },
                { global: { components }, attachTo: document.body },
            )
        const settle = async () => {
            // setValidity writes on the next tick, then the props update
            await nextTick()
            await nextTick()
        }

        it.each([true, false])('clears the error once fixed (grouped: %s)', async (grouped) => {
            const wrapper = renderForm(grouped)
            const inputs = wrapper.findAll('input')
            const innerFields = () => wrapper.findAll(`${part('field.body')} > ${part('field')}`)

            await inputs[0].setValue('')
            await inputs[0].trigger('blur')
            await settle()
            expect(inputs[0].classes()).toContain(stateClass('input', 'type:danger'))
            expect(innerFields()[0].find(part('field.message')).text()).toBe('Required')
            // the other control isn't marked invalid
            expect(inputs[1].classes()).not.toContain(stateClass('input', 'type:danger'))

            await inputs[0].setValue('Ada')
            await inputs[0].trigger('blur')
            await settle()
            expect(inputs[0].classes()).not.toContain(stateClass('input', 'type:danger'))
            expect(innerFields()[0].find(part('field.message')).exists()).toBe(false)
            wrapper.unmount()
        })
    })

    describe('with grouped and horizontal true', () => {
        let wrapper: VueWrapper<BFieldInstance>

        beforeEach(() => {
            wrapper = mount(BField, {
                props: {
                    grouped: true,
                    horizontal: true,
                },
                slots: {
                    default: [BInput, BInput],
                },
                global: {
                    components,
                },
            })
        })

        it('should wrap each child in a field under a field-body', () => {
            const body = wrapper.findComponent(BFieldBody)
            expect(body.exists()).toBe(true)
            const childFields = body.findAllComponents(BField)
            expect(childFields.length).toBe(2)
            expect(childFields[0].findComponent(BInput).exists()).toBe(true)
            expect(childFields[1].findComponent(BInput).exists()).toBe(true)
        })

        describe('when validation fails', () => {
            let childFields: VueWrapper<BFieldInstance>[]

            beforeEach(async () => {
                await wrapper.setData({
                    newType: 'is-danger',
                    newMessage: 'error message',
                })
                const body = wrapper.findComponent(BFieldBody)
                childFields = body.findAllComponents(BField)
            })

            it('should set message only to the first child field', () => {
                expect(childFields[0].props('message')).toEqual(['error message'])
                expect(childFields[1].props('message')).toBeUndefined()
            })

            it('should set type to all the child fields', () => {
                expect(childFields[0].props('type')).toBe('is-danger')
                expect(childFields[1].props('type')).toBe('is-danger')
            })
        })
    })
})

describe('BField with a label and a message', () => {
    const mountField = async () => {
        const renders = { count: 0 }
        const count = function (this: { $options: { name?: string } }) {
            if (this.$options.name === 'BField') renders.count++
        }
        const wrapper = mount(
            {
                components: { BField, BInput, BCheckbox },
                data: () => ({ type: 'is-danger' }),
                template: `<b-field label="Name" message="Wrong" :type="type">
                    <b-input /><b-checkbox>A</b-checkbox></b-field>`,
            },
            { global: { mixins: [{ beforeMount: count, beforeUpdate: count }] } },
        )
        await flushPromises()
        return { wrapper, renders }
    }

    it('renders once more for the ids that it gets in the browser', async () => {
        const { wrapper, renders } = await mountField()
        expect(wrapper.find('input').attributes('aria-describedby')).toBe(
            wrapper.find(part('field.message')).attributes('id'),
        )
        // this field and the one that it adds around several controls, and then only the first
        expect(renders.count).toBe(3)
    })

    it('describes each control once for a new type', async () => {
        const { wrapper } = await mountField()
        const field = wrapper.findComponent(BField).vm as unknown as { describeControl(): void }
        const describeControl = vi.spyOn(field, 'describeControl')
        await wrapper.setData({ type: '' })
        await flushPromises()
        expect(wrapper.find('input').attributes('aria-invalid')).toBeUndefined()
        expect(describeControl).toHaveBeenCalledTimes(2)
    })
})
