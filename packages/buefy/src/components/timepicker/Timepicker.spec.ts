import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BTimepicker from '@components/timepicker/Timepicker.vue'
import config, { setOptions } from '@utils/config'
import { part } from '../../../test-adapters/parts'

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

            const root = wrapper.find(part('timepicker'))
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

            const root = wrapper.find(part('timepicker'))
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

describe('BTimepicker choosing a time', () => {
    const at = (hours: number, minutes: number, seconds = 0) =>
        new Date(2024, 0, 15, hours, minutes, seconds)

    const mountPicker = (props: object = {}) =>
        mount(BTimepicker, {
            props: {
                locale: 'en-US',
                hourFormat: '24',
                timeCreator: () => at(0, 0),
                ...props,
            },
        })

    type Picker = ReturnType<typeof mountPicker>

    const selects = (wrapper: Picker) => wrapper.findAll('select')
    const lastValue = (wrapper: Picker) =>
        wrapper.emitted<(Date | null)[]>()['update:modelValue']?.slice(-1)[0][0]
    const enabledOptions = (wrapper: Picker, index: number) =>
        selects(wrapper)
            [index].findAll('option')
            // the first option is the placeholder
            .filter((o) => !o.element.hidden && !o.element.disabled)
            .map((o) => Number(o.element.value))
    const type = async (wrapper: Picker, text: string) => {
        await wrapper.find('input').setValue(text)
        await wrapper.find('input').trigger('change')
    }

    it('emits a value once hours and minutes are chosen', async () => {
        const wrapper = mountPicker()

        await selects(wrapper)[0].setValue(14)
        expect(lastValue(wrapper)).toBeUndefined()

        await selects(wrapper)[1].setValue(35)
        expect(lastValue(wrapper)).toEqual(at(14, 35))
    })

    it('keeps the date of the current value', async () => {
        const wrapper = mountPicker({ modelValue: new Date(2020, 5, 7, 8, 9) })

        await selects(wrapper)[0].setValue(10)

        expect(lastValue(wrapper)).toEqual(new Date(2020, 5, 7, 10, 9))
    })

    it('includes the seconds when they are enabled', async () => {
        const wrapper = mountPicker({ enableSeconds: true, modelValue: at(8, 9, 10) })

        await selects(wrapper)[2].setValue(45)

        expect(lastValue(wrapper)).toEqual(at(8, 9, 45))
    })

    it('fills in the default minutes and seconds when the hour is chosen', async () => {
        const wrapper = mountPicker({
            enableSeconds: true,
            defaultMinutes: 15,
            defaultSeconds: 20,
        })

        await selects(wrapper)[0].setValue(9)

        expect(lastValue(wrapper)).toEqual(at(9, 15, 20))
    })

    it('fills in the default seconds when the minutes are chosen', async () => {
        const wrapper = mountPicker({ enableSeconds: true, defaultSeconds: 20 })

        await selects(wrapper)[1].setValue(5)
        await selects(wrapper)[0].setValue(9)

        expect(lastValue(wrapper)).toEqual(at(9, 5, 20))
    })

    describe('with the 12 hour format', () => {
        it('moves the hour when AM or PM is chosen', async () => {
            const wrapper = mountPicker({ hourFormat: '12', modelValue: at(9, 30) })
            const meridiem = selects(wrapper)[2]
            expect(meridiem.element.value).toBe('AM')

            await meridiem.setValue('PM')
            expect(lastValue(wrapper)).toEqual(at(21, 30))

            await meridiem.setValue('AM')
            expect(lastValue(wrapper)).toEqual(at(9, 30))
        })

        it('offers 12 as midnight in the morning and as noon in the afternoon', async () => {
            const wrapper = mountPicker({ hourFormat: '12', modelValue: at(9, 30) })
            const valueOf12 = () =>
                selects(wrapper)[0]
                    .findAll('option')
                    .find((o) => o.text() === '12')!.element.value

            expect(valueOf12()).toBe('0')

            await wrapper.setProps({ modelValue: at(21, 30) })
            expect(valueOf12()).toBe('12')
        })

        it('clears the value with reset-on-meridian-change', async () => {
            const wrapper = mountPicker({
                hourFormat: '12',
                modelValue: at(9, 30),
                resetOnMeridianChange: true,
            })

            await selects(wrapper)[2].setValue('PM')

            expect(lastValue(wrapper)).toBeNull()
            expect(wrapper.vm.hoursSelected).toBeNull()
            expect(wrapper.vm.minutesSelected).toBeNull()
        })

        it('selects AM or PM when switching from the 24 hour format', async () => {
            const wrapper = mountPicker({ modelValue: at(21, 30) })

            await wrapper.setProps({ hourFormat: '12' })

            expect(selects(wrapper)[2].element.value).toBe('PM')
        })
    })

    describe('limits', () => {
        it('disables times before min-time and after max-time', () => {
            const wrapper = mountPicker({
                enableSeconds: true,
                incrementMinutes: 10,
                incrementSeconds: 10,
                minTime: at(9, 20, 30),
                maxTime: at(11, 40, 10),
                modelValue: at(9, 20, 40),
            })

            expect(enabledOptions(wrapper, 0)).toEqual([9, 10, 11])
            expect(enabledOptions(wrapper, 1)).toEqual([20, 30, 40, 50])
            expect(enabledOptions(wrapper, 2)).toEqual([30, 40, 50])
        })

        it('disables minutes and seconds after max-time in the last hour', () => {
            const wrapper = mountPicker({
                enableSeconds: true,
                incrementMinutes: 10,
                incrementSeconds: 10,
                maxTime: at(11, 40, 10),
                modelValue: at(11, 40, 0),
            })

            expect(enabledOptions(wrapper, 1)).toEqual([0, 10, 20, 30, 40])
            expect(enabledOptions(wrapper, 2)).toEqual([0, 10])
        })

        it('disables all minutes and seconds when the chosen hour is out of range', () => {
            const wrapper = mountPicker({
                enableSeconds: true,
                minTime: at(9, 0),
                modelValue: at(7, 0),
            })

            expect(enabledOptions(wrapper, 1)).toEqual([])
            expect(enabledOptions(wrapper, 2)).toEqual([])
        })

        it('disables unselectable minutes only in their own hour', async () => {
            const wrapper = mountPicker({
                incrementMinutes: 15,
                unselectableTimes: [at(10, 15), at(10, 45)],
                modelValue: at(10, 0),
            })
            expect(enabledOptions(wrapper, 1)).toEqual([0, 30])

            await wrapper.setProps({ modelValue: at(11, 0) })
            expect(enabledOptions(wrapper, 1)).toEqual([0, 15, 30, 45])
        })

        it('disables an hour that is unselectable at the chosen minute', () => {
            const wrapper = mountPicker({
                incrementHours: 6,
                incrementMinutes: 15,
                unselectableTimes: [at(12, 15)],
                modelValue: at(6, 15),
            })

            expect(enabledOptions(wrapper, 0)).toEqual([0, 6, 18])
        })

        it('disables an hour when all its minutes are unselectable', () => {
            const wrapper = mountPicker({
                incrementHours: 6,
                incrementMinutes: 30,
                unselectableTimes: [at(12, 0), at(12, 30)],
            })

            expect(enabledOptions(wrapper, 0)).toEqual([0, 6, 18])
        })

        it('compares unselectable times to the second when seconds are enabled', () => {
            const wrapper = mountPicker({
                enableSeconds: true,
                incrementHours: 6,
                incrementMinutes: 15,
                incrementSeconds: 15,
                unselectableTimes: [at(12, 15, 30), at(6, 45, 30), at(6, 15, 45)],
                modelValue: at(6, 15, 30),
            })

            expect(enabledOptions(wrapper, 0)).toEqual([0, 6, 18])
            expect(enabledOptions(wrapper, 1)).toEqual([0, 15, 30])
            expect(enabledOptions(wrapper, 2)).toEqual([0, 15, 30])
        })
    })

    describe('typing a time', () => {
        it.each([
            ['24', '13:45', at(13, 45)],
            ['24', '08:00', at(8, 0)],
            ['24', '00:20', at(0, 20)],
            ['12', '9:30 AM', at(9, 30)],
            ['12', '9:30 PM', at(21, 30)],
            ['12', '9:30 pm', at(21, 30)],
            ['12', '9:00 AM', at(9, 0)],
            ['12', '9:00 PM', at(21, 0)],
            ['12', '12:00 AM', at(0, 0)],
            ['12', '12:00 PM', at(12, 0)],
        ])('with the %s hour format parses %s', async (hourFormat, text, expected) => {
            const wrapper = mountPicker({ editable: true, hourFormat })

            await type(wrapper, text)

            expect(lastValue(wrapper)).toEqual(expected)
        })

        it('parses the seconds and keeps the date', async () => {
            const wrapper = mountPicker({
                editable: true,
                enableSeconds: true,
                modelValue: new Date(2020, 5, 7, 8, 9, 10),
            })

            await type(wrapper, '10:11:12')
            expect(lastValue(wrapper)).toEqual(new Date(2020, 5, 7, 10, 11, 12))

            await type(wrapper, '10:00:05')
            expect(lastValue(wrapper)).toEqual(new Date(2020, 5, 7, 10, 0, 5))
        })

        it.each([
            ['en-US', '24', '10:30', at(10, 30)],
            ['en-US', '24', '00:20', at(0, 20)],
            ['en-US', '12', '9:30 PM', at(21, 30)],
            ['en-US', '12', '12:05 AM', at(0, 5)],
            ['en-US', '12', '9:30', at(9, 30)],
            ['en-US', undefined, '9:30 PM', at(21, 30)],
            ['en-US', undefined, '9:30 AM', at(9, 30)],
            ['de-DE', undefined, '21:30', at(21, 30)],
            ['da-DK', undefined, '21.30', at(21, 30)],
            ['fr-CA', undefined, '21 h 30', at(21, 30)],
            ['ko-KR', undefined, '오후 9:30', at(21, 30)],
        ])(
            'reads seconds as optional (%s, hour format %s, %s)',
            async (locale, hourFormat, text, expected) => {
                const props = { editable: true, enableSeconds: true, locale, hourFormat }
                const wrapper = mountPicker({ ...props, modelValue: at(8, 9, 10) })

                await type(wrapper, text)

                expect(lastValue(wrapper)).toEqual(expected)
            },
        )

        it.each([
            ['24', '10:30:'],
            ['24', '10:30:xx'],
            ['24', '10:'],
            ['12', '10:30: PM'],
        ])('with the %s hour format and seconds clears the value for "%s"', async (...args) => {
            const [hourFormat, text] = args
            const wrapper = mountPicker({
                editable: true,
                enableSeconds: true,
                hourFormat,
                modelValue: at(8, 9),
            })

            await type(wrapper, text)

            expect(lastValue(wrapper)).toBeNull()
        })

        it.each([false, true])(
            'clears digits without a separator (seconds: %s)',
            async (enableSeconds) => {
                const props = { editable: true, enableSeconds, locale: 'da-DK' }
                const wrapper = mountPicker({ ...props, modelValue: at(8, 9) })

                await type(wrapper, '1030')

                expect(lastValue(wrapper)).toBeNull()
            },
        )

        it.each([
            ['24', 'nonsense'],
            ['24', '25:00'],
            ['24', '10:75'],
            ['12', '0:30 PM'],
            ['24', ''],
        ])('with the %s hour format clears the value for "%s"', async (hourFormat, text) => {
            const wrapper = mountPicker({ editable: true, hourFormat, modelValue: at(8, 9) })

            await type(wrapper, text)

            expect(lastValue(wrapper)).toBeNull()
            expect(wrapper.find('input').element.value).toBe('')
        })
    })

    it('closes the open dropdown with Escape', async () => {
        const wrapper = mountPicker({ openOnFocus: true })
        const dropdown = wrapper.findComponent({ name: 'BDropdown' })

        await wrapper.find('input').trigger('focus')
        expect(dropdown.vm.isActive).toBe(true)

        document.dispatchEvent(new KeyboardEvent('keyup', { key: 'a' }))
        expect(dropdown.vm.isActive).toBe(true)

        document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape' }))
        await wrapper.vm.$nextTick()
        expect(dropdown.vm.isActive).toBe(false)
        expect(wrapper.emitted().blur).toBeTruthy()
        wrapper.unmount()
    })

    // what Safari does with a click on the label of the field
    it('stays open when a click comes before the focus', async () => {
        const wrapper = mountPicker({ openOnFocus: true })
        const input = wrapper.find('input')

        input.element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
        input.element.dispatchEvent(new FocusEvent('focus'))
        await new Promise((resolve) => setTimeout(resolve, 10))

        expect(wrapper.findComponent({ name: 'BDropdown' }).vm.isActive).toBe(true)
        wrapper.unmount()
    })

    it.each([
        ['incrementHours', 'Hour'],
        ['incrementMinutes', 'Minute'],
        ['incrementSeconds', 'Second'],
    ])('rejects a %s below 1', (prop, name) => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

        expect(() => mountPicker({ enableSeconds: true, [prop]: 0 })).toThrow(
            `${name} increment cannot be null or less than 1.`,
        )
        warn.mockRestore()
    })

    it('uses the global formatter, parser and time creator', async () => {
        const { defaultTimeFormatter, defaultTimeParser, defaultTimeCreator } = config
        setOptions(
            Object.assign(config, {
                defaultTimeFormatter: (date: Date) => `at ${date.getHours()}`,
                defaultTimeParser: () => at(5, 0),
                defaultTimeCreator: () => new Date(1999, 0, 1),
            }),
        )
        try {
            const wrapper = mountPicker({ editable: true, timeCreator: undefined })

            await type(wrapper, 'anything')
            expect(lastValue(wrapper)).toEqual(at(5, 0))
            expect(wrapper.find('input').element.value).toBe('at 5')
            expect(wrapper.vm.sampleTime.getFullYear()).toBe(1999)
        } finally {
            setOptions(
                Object.assign(config, {
                    defaultTimeFormatter,
                    defaultTimeParser,
                    defaultTimeCreator,
                }),
            )
        }
    })

    it.each([
        ['da', '00.30'],
        ['fi', '0.30'],
        ['fr-CA', '00 h 30'],
        ['en-GB', '00:30'],
    ])('reads a time after midnight in %s', async (locale, text) => {
        const wrapper = mountPicker({ locale, editable: true })
        await type(wrapper, text)
        expect(lastValue(wrapper)).toEqual(at(0, 30))
    })

    it('keeps 0 minutes and seconds with other defaults', async () => {
        const defaults = { enableSeconds: true, defaultMinutes: 30, defaultSeconds: 15 }
        const wrapper = mountPicker({ ...defaults, modelValue: at(10, 0, 0) })
        await selects(wrapper)[0].setValue(11)
        expect(lastValue(wrapper)).toEqual(at(11, 0, 0))
        await selects(wrapper)[1].setValue(5)
        expect(lastValue(wrapper)).toEqual(at(11, 5, 0))

        const empty = mountPicker(defaults)
        await selects(empty)[0].setValue(11)
        expect(lastValue(empty)).toEqual(at(11, 30, 15))
    })
})
