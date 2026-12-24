import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BTimepicker from '@components/timepicker/Timepicker.vue'

let wrapper: VueWrapper<InstanceType<typeof BTimepicker>>

describe('BTimepicker', () => {
    beforeEach(() => {
        wrapper = shallowMount(BTimepicker, {
            props: {
                // fixes the locale, and hour format to avoid flaky tests
                locale: 'en-US',
                hourFormat: '24',
            },
            global: {
                stubs: {
                    // these components must not be stubs
                    // to reproduce a snapshot closer to the legacy one
                    //
                    // "disables hour if no selectable minutes available"
                    // test case also depends on slots in <b-select>
                    'b-dropdown': false,
                    'b-dropdown-item': false,
                    'b-field': false,
                    'b-select': false,
                },
            },
        })
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BTimepicker')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('returns "1" for nativeStep is enableSeconds is true', async () => {
        expect(wrapper.vm.nativeStep).toBeUndefined()
        await wrapper.setProps({ enableSeconds: true })
        expect(wrapper.vm.nativeStep).toBe('1')
    })

    it('disables hour if no selectable minutes available', async () => {
        await wrapper.setProps({
            minTime: new Date(2019, 8, 22, 11, 55),
            incrementMinutes: 10,
        })
        expect(wrapper.find('option[value="11"]').attributes().disabled).toBe('')
        expect(wrapper.find('option[value="12"]').attributes().disabled).toBeUndefined()
    })

    it.each([
        ['12:30 AM', 0, 30],
        ['12:30 am', 0, 30],
        ['12:30 PM', 12, 30],
        ['12:00 AM', 0, 0],
        ['12:00 PM', 12, 0],
        ['9:00 am', 9, 0],
        ['9:00am', 9, 0],
        ['9:00 pm', 21, 0],
        // narrow no-break space, as some engines write it
        ['9:00\u202fAM', 9, 0],
        ['9:30\u202fPM', 21, 30],
        ['9:59 PM', 21, 59],
        // the hour 0 doesn't exist in this format
        ['0:30 AM', null, null],
    ])('parses "%s" with the 12 hour format', async (text, hours, minutes) => {
        const wrapper = mount(BTimepicker, {
            props: { locale: 'en-US', hourFormat: '12', editable: true },
        })

        await wrapper.find('input').setValue(text)
        await wrapper.find('input').trigger('change')

        const [[value]] = wrapper.emitted<(Date | null)[]>()['update:modelValue'].slice(-1)
        expect(value?.getHours() ?? null).toBe(hours)
        expect(value?.getMinutes() ?? null).toBe(minutes)
    })

    describe('with compat fallthrough', () => {
        const attrs = {
            class: 'fallthrough-class',
            style: 'font-size: 2rem;',
            id: 'fallthrough-id',
        }

        it('should bind class, style, and id to the root div if compatFallthrough is true (default)', async () => {
            const wrapper = shallowMount(BTimepicker, {
                attrs,
                global: {
                    stubs: {
                        'b-dropdown': false,
                    },
                },
            })

            const root = wrapper.find('div.timepicker')
            expect(root.classes(attrs.class)).toBe(true)
            expect(root.attributes('style')).toBe(attrs.style)
            expect(root.attributes('id')).toBe(attrs.id)

            const input = wrapper.findComponent({ ref: 'input' })
            expect(input.classes(attrs.class)).toBe(false)
            expect(input.attributes('style')).toBeUndefined()
            expect(input.attributes('id')).toBeUndefined()
        })

        it('should bind class, style, and id to the underlying input if compatFallthrough is false', async () => {
            const wrapper = shallowMount(BTimepicker, {
                attrs,
                props: {
                    compatFallthrough: false,
                },
                global: {
                    stubs: {
                        'b-dropdown': false,
                    },
                },
            })

            const root = wrapper.find('div.timepicker')
            expect(root.classes(attrs.class)).toBe(false)
            expect(root.attributes('style')).toBeUndefined()
            expect(root.attributes('id')).toBeUndefined()

            const input = wrapper.findComponent({ ref: 'input' })
            expect(input.classes(attrs.class)).toBe(true)
            expect(input.attributes('style')).toBe(attrs.style)
            expect(input.attributes('id')).toBe(attrs.id)
        })
    })

    it('removes the document keyup listener when unmounted', () => {
        const add = vi.spyOn(document, 'addEventListener')
        const remove = vi.spyOn(document, 'removeEventListener')
        const wrapper = shallowMount(BTimepicker)
        const keyup = add.mock.calls.find(([type]) => type === 'keyup')
        expect(keyup).toBeDefined()

        wrapper.unmount()

        expect(remove).toHaveBeenCalledWith('keyup', keyup![1])
        add.mockRestore()
        remove.mockRestore()
    })
})

// #4116: a `value` attribute bound alongside v-model replaced the formatted time
it("BTimepicker doesn't forward a value attribute to the input", async () => {
    const first = new Date(2024, 0, 15, 10, 30)
    const wrapper = mount(BTimepicker, {
        props: { modelValue: first, timeFormatter: () => 'formatted' },
        attrs: { value: first },
    })

    const second = new Date(2024, 0, 15, 11, 45)
    await wrapper.setProps({ modelValue: second, value: second } as object)

    expect(wrapper.find('input').element.value).toBe('formatted')
    wrapper.unmount()
})

it.each([true, false])(
    'BTimepicker forwards updated attributes (compat-fallthrough: %s)',
    async (compat) => {
        const wrapper = mount(BTimepicker, {
            props: { compatFallthrough: compat },
            attrs: { 'aria-label': 'first' },
        })
        await wrapper.setProps({ 'aria-label': 'second' } as object)

        expect(wrapper.find('input').attributes('aria-label')).toBe('second')
        wrapper.unmount()
    },
)
