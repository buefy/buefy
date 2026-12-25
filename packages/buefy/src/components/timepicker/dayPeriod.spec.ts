import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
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
