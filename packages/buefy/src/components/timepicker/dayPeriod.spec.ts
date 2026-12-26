import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import BClockpicker from '@components/clockpicker/Clockpicker.vue'
import BDatetimepicker from '@components/datetimepicker/Datetimepicker.vue'
import BTimepicker from '@components/timepicker/Timepicker.vue'

enableAutoUnmount(afterEach)

const at = (hours: number, minutes: number) => new Date(2024, 0, 2, hours, minutes)

// before the time: ja, zh, ko, hu, tr; with dots or spaces: es, en-CA, el;
// with text after the time: bg; in brackets with a date: eu
const LOCALES = 'en-US eu ja zh zh-TW ko hu tr es en-CA el fi sv vi bg ar'.split(' ')
const TIMES = [at(0, 5), at(9, 0), at(9, 30), at(12, 0), at(12, 30), at(21, 0), at(23, 59)]

describe('BTimepicker with the 12 hour format', () => {
    const parse = (locale: string, text: string) => {
        const { vm } = mount(BTimepicker, {
            props: { locale, hourFormat: '12', modelValue: at(3, 4) },
        })
        return vm.timeParser(text, vm)
    }

    it.each(LOCALES)('reads back the times it writes in %s', (locale) => {
        const { vm } = mount(BTimepicker, {
            props: { locale, hourFormat: '12', modelValue: at(3, 4) },
        })
        TIMES.forEach((time) => {
            expect(vm.timeParser(vm.timeFormatter(time, vm), vm)).toEqual(time)
        })
    })

    it.each([
        ['ja', '午後9:30', at(21, 30)],
        ['ja', '午後 9:30', at(21, 30)],
        ['ja', '9:30 PM', at(21, 30)],
        ['ja', 'PM 9:30', at(21, 30)],
        ['ja', '9:30', at(9, 30)],
        ['ko', '오후9:30', at(21, 30)],
        ['es', '9:30 p. m.', at(21, 30)],
        ['es', '9:30 p.m.', at(21, 30)],
        ['es', '9:30 pm', at(21, 30)],
        ['en-US', '9:30 p.m.', at(21, 30)],
        ['en-US', '9:30 Pm', at(21, 30)],
        ['en-US', '12:30 a.m.', at(0, 30)],
        ['bg', '9:30 PM', at(21, 30)],
        ['bg', '9:30 AM', at(9, 30)],
    ])('in %s reads %s', (locale, text, expected) => {
        expect(parse(locale, text)).toEqual(expected)
    })
})

describe('BDatetimepicker with the 12 hour format', () => {
    const mountPicker = async (locale: string, hourFormat = '12') => {
        const wrapper = mount(BDatetimepicker, {
            props: { timepicker: { hourFormat }, modelValue: at(3, 4) },
        })
        // the format of the time picker is only known once it is mounted
        await wrapper.setProps({ locale })
        return wrapper.vm
    }

    it.each(LOCALES)('reads back the times it writes in %s', async (locale) => {
        const vm = await mountPicker(locale)
        // both are the same without AM and PM
        expect(vm.defaultDatetimeFormatter(at(9, 30))).not.toBe(
            vm.defaultDatetimeFormatter(at(21, 30)).replace('21', '9'),
        )
        TIMES.forEach((time) => {
            expect(vm.defaultDatetimeParser(vm.defaultDatetimeFormatter(time))).toEqual(time)
        })
    })

    it.each([
        ['1/2/2024, 9:30 PM', at(21, 30)],
        ['1/2/2024 9:30 pm', at(21, 30)],
        ['1/2/2024 9:30 AM', at(9, 30)],
        ['1/2/2024 9:30', at(9, 30)],
        ['1/2/2024 12:30 AM', at(0, 30)],
        ['1/2/2024 21:30', at(21, 30)],
    ])('reads %s', async (text, expected) => {
        expect((await mountPicker('en-US')).defaultDatetimeParser(text)).toEqual(expected)
    })

    it('reads the 24 hour format as written', async () => {
        const vm = await mountPicker('en-US', '24')
        expect(vm.defaultDatetimeParser('1/2/2024, 21:30')).toEqual(at(21, 30))
        expect(vm.defaultDatetimeParser('1/2/2024, 00:30')).toEqual(at(0, 30))
    })
})

describe('AM and PM with the 24 hour format', () => {
    const typeTime = async (picker: typeof BTimepicker, text: string, props: object) => {
        const wrapper = mount(picker, {
            props: { locale: 'en-GB', editable: true, modelValue: at(3, 4), ...props },
        })
        await wrapper.find('input').setValue(text)
        return wrapper.emitted('update:modelValue')!.slice(-1)[0][0]
    }
    const pickers = [
        ['BTimepicker', BTimepicker],
        ['BClockpicker', BClockpicker as unknown as typeof BTimepicker],
    ] as const

    describe.each(pickers)('in %s', (_, picker) => {
        it.each([
            ['en-GB', '9:30 PM', at(21, 30)],
            ['en-GB', '9:30pm', at(21, 30)],
            ['en-GB', 'PM 9:30', at(21, 30)],
            ['en-GB', '21:30 PM', at(21, 30)],
            ['en-GB', '9:30 AM', at(9, 30)],
            ['en-GB', '12:30 AM', at(0, 30)],
            ['en-GB', '12:30 PM', at(12, 30)],
            ['da', '9.30 PM', at(21, 30)],
            ['fr-CA', '9 h 30 p.m.', at(21, 30)],
            // not in the format of the locale
            ['fr-CA', '9:30 PM', at(21, 30)],
            ['es', '9:30 p. m.', at(21, 30)],
            ['sv', '9:30 em', at(21, 30)],
            ['ja', '午後9:30', at(21, 30)],
            ['ja', '午前12:30', at(0, 30)],
            ['zh', 'AM 12:30', at(0, 30)],
            // the German word for "on"
            ['de', 'am 12:30', at(12, 30)],
            ['de', 'PM 9:30', at(21, 30)],
            // a part of another text
            ['de', 'am Abend 12:30', at(12, 30)],
            ['en-GB', '12:30 amber', at(12, 30)],
            ['en-GB', '9 PM', null],
            ['en-GB', 'PM', null],
        ])('reads "%s" "%s"', async (locale, text, expected) => {
            expect(await typeTime(picker, text, { locale })).toEqual(expected)
        })

        it('reads them where the format is an option', async () => {
            const props = { locale: 'en-US', hourFormat: '24' }
            expect(await typeTime(picker, '9:30 PM', props)).toEqual(at(21, 30))
        })

        it.each([
            ['9:30 PM', at(21, 30)],
            ['PM 9:30', at(21, 30)],
            ['12:30 AM', at(0, 30)],
            ['9:30:00 PM', at(21, 30)],
            ['9:30: PM', null],
        ])('reads "%s" with optional seconds', async (text, expected) => {
            expect(await typeTime(picker, text, { enableSeconds: true })).toEqual(expected)
        })
    })

    describe('in BDatetimepicker', () => {
        const typeDate = async (text: string, props: object) => {
            const wrapper = mount(BDatetimepicker, { props: { editable: true, ...props } })
            // the format of the time picker is only known once it is mounted
            await wrapper.setProps({ modelValue: at(3, 4) })
            await wrapper.find('input').setValue(text)
            return wrapper.emitted('update:modelValue')!.slice(-1)[0][0]
        }

        it.each([
            ['en-GB', '02/01/2024, 9:30 PM', at(21, 30)],
            ['en-GB', '02/01/2024 PM 9:30', at(21, 30)],
            ['en-GB', '02/01/2024, 12:30 AM', at(0, 30)],
            ['en-GB', '02/01/2024, 9:30:00 PM', at(21, 30)],
        ])('reads "%s" "%s" with optional seconds', async (locale, text, expected) => {
            const props = { locale, timepicker: { enableSeconds: true } }
            expect(await typeDate(text, props)).toEqual(expected)
        })

        it.each([
            ['vi', '9:30 PM 2/1/2024', at(21, 30)],
            ['vi', '9:30 CH 2/1/2024', at(21, 30)],
            ['en-GB', '02/01/2024 PM', null],
        ])('reads "%s" "%s"', async (locale, text, expected) => {
            expect(await typeDate(text, { locale })).toEqual(expected)
        })
    })
})
