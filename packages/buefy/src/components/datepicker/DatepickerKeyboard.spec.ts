import { afterEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BDatepicker from '@components/datepicker/Datepicker.vue'

const APRIL = 3
const day = (date: number, month = APRIL) => new Date(2020, month, date)

describe('Datepicker arrow keys', () => {
    let wrapper: VueWrapper<InstanceType<typeof BDatepicker>>

    const mountPicker = (props: InstanceType<typeof BDatepicker>['$props']) => {
        wrapper = mount(BDatepicker, {
            props: { inline: true, locale: 'en-US', ...props },
            attachTo: document.body,
        })
    }
    const getTabStops = () =>
        wrapper.findAll<HTMLElement>('.datepicker-body a[role="button"]:not([tabindex="-1"])')
    // Presses the key on the focused day or month
    const press = async (key: string) => {
        getTabStops()[0].element.focus()
        await getTabStops()[0].trigger('keydown', { key })
        await wrapper.vm.$nextTick()
    }
    const getShown = () =>
        wrapper
            .findAll<HTMLSelectElement>('.datepicker-header select')
            .map(({ element }) => Number(element.value))
    // The focused element must also be the only one that Tab can reach
    const getFocused = () => {
        const stops = getTabStops().map(({ element }) => element)
        return stops.length === 1 && stops[0] === document.activeElement
            ? stops[0].textContent!.trim()
            : null
    }

    afterEach(() => wrapper.unmount())

    it.each([
        // The days of other months are visible, but cannot be selected by default
        ['ArrowRight', 30, '1', [4, 2020]],
        ['ArrowDown', 28, '5', [4, 2020]],
        ['ArrowLeft', 1, '31', [2, 2020]],
        ['ArrowUp', 3, '27', [2, 2020]],
        ['ArrowRight', 15, '16', [3, 2020]],
    ])('moves to the nearest day with %s on day %s', async (key, date, expected, shown) => {
        mountPicker({ modelValue: day(date) })
        await press(key)

        expect([getFocused(), getShown()]).toEqual([expected, shown])
    })

    it.each([
        ['ArrowLeft', 1, { minDate: day(1) }],
        ['ArrowUp', 3, { minDate: day(1) }],
        ['ArrowRight', 30, { maxDate: day(30) }],
        ['ArrowDown', 28, { maxDate: day(30) }],
        // Searched forever
        ['ArrowRight', 4, { selectableDates: [day(3), day(4)] }],
    ])('keeps the focus with %s on day %s if no day follows', async (key, date, props) => {
        mountPicker({ modelValue: day(date), ...props })
        await press(key)

        expect([getFocused(), getShown()]).toEqual([String(date), [3, 2020]])
    })

    it('moves to the same day of another month', async () => {
        mountPicker({ modelValue: day(1), selectableDates: [day(1), day(1, 4)] })
        await press('ArrowRight')

        expect([getFocused(), getShown()]).toEqual(['1', [4, 2020]])
    })

    it('keeps the focus if no month follows', async () => {
        mountPicker({ type: 'month', modelValue: day(1), minDate: day(1) })
        await press('ArrowLeft')

        expect(getFocused()).toBe('April')
    })

    it.each([
        ['ArrowLeft', { minDate: day(15) }],
        ['ArrowRight', { maxDate: day(15) }],
    ])('reaches the month of a limit in its middle with %s', async (key, limit) => {
        const next = key === 'ArrowLeft' ? APRIL + 1 : APRIL - 1
        mountPicker({ type: 'month', modelValue: day(1, next), ...limit })
        await press(key)
        expect(getFocused()).toBe('April')

        await press(key)
        expect(getFocused()).toBe('April')

        await press('Enter')
        expect(wrapper.emitted('update:modelValue')).toEqual([[day(1)]])
    })

    it('skips months that cannot be selected', async () => {
        mountPicker({
            type: 'month',
            modelValue: day(1),
            selectableDates: [day(1), day(1, 8)],
        })
        await press('ArrowRight')

        expect(getFocused()).toBe('September')
    })
})
