import { shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import BRate from '@components/rate/Rate.vue'
import { part, stateClass } from '../../../test-adapters/parts'

let wrapper: VueWrapper<InstanceType<typeof BRate>>

describe('BRate', () => {
    beforeEach(() => {
        wrapper = shallowMount(BRate)
    })

    it('is vue instance', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BRate')
    })

    it('renders props.customText', async () => {
        await wrapper.setProps({ customText: 'Points' })
        expect(wrapper.text()).toMatch('Points')
    })

    it('reacts when value changes', async () => {
        const value = 5.5
        const percent = 50
        await wrapper.setProps({ modelValue: value })
        expect(wrapper.vm.newValue).toBe(value)
        expect(wrapper.vm.valueDecimal).toBe(percent)
        expect(wrapper.vm.halfStyle).toBe(`width:${percent}%`)

        await wrapper.setProps({ disabled: true })
        expect(wrapper.vm.checkHalf(value + 0.5)).toBeTruthy()
        expect(wrapper.vm.rateClass(value + 0.5)).toBe('set-half')
    })

    it('is displaying correctly', async () => {
        const texts = ['foo', 'bar']
        let value = 1

        await wrapper.setProps({ modelValue: value, texts, showText: true })
        expect(wrapper.vm.showMe).toBe(texts[value - 1])

        await wrapper.setProps({ showScore: true })
        expect(wrapper.vm.showMe).toBe(`${value}`)

        await wrapper.setProps({ disabled: true })
        expect(wrapper.vm.showMe).toBe(`${value}`)

        value = 0
        await wrapper.setProps({ modelValue: value, showScore: true })
        expect(wrapper.vm.showMe).toBe('')
    })

    it('manage methods correctly', async () => {
        const event = {
            stopPropagation: vi.fn(),
        }
        let value = 0

        await wrapper.setProps({ modelValue: value, disabled: true })
        wrapper.vm.previewRate(value + 1, event)
        expect(wrapper.vm.hoverValue).toBe(value)

        value = 1
        await wrapper.setProps({ disabled: false })
        wrapper.vm.previewRate(value, event)
        expect(wrapper.vm.hoverValue).toBe(value)

        expect(event.stopPropagation).toHaveBeenCalledTimes(1)

        // a star under the pointer must not hide the value
        value = 0
        await wrapper.setProps({ disabled: true })
        expect(wrapper.vm.hoverValue).toBe(value)

        await wrapper.setProps({ disabled: false })
        wrapper.vm.previewRate(1, event)
        wrapper.vm.resetNewValue()
        expect(wrapper.vm.hoverValue).toBe(value)

        value = 0
        await wrapper.setProps({ disabled: true })
        wrapper.vm.confirmValue(value + 1)
        expect(wrapper.vm.newValue).toBe(value)

        value = 1
        await wrapper.setProps({ disabled: false })
        wrapper.vm.confirmValue(value)
        expect(wrapper.vm.newValue).toBe(value)
    })

    describe('with the keyboard', () => {
        const press = async (props: Record<string, unknown>, ...keys: string[]) => {
            const rate = shallowMount(BRate, { props })
            for (const key of keys) await rate.trigger('keydown', { key })
            return rate.emitted('update:modelValue')?.map(([value]) => value) ?? []
        }

        it.each([
            [2, ['ArrowRight', 'ArrowUp'], [3, 4]],
            [4, ['ArrowLeft', 'ArrowDown'], [3, 2]],
            [2, ['End', 'Home'], [5, 1]],
            // a value between two stars goes to the next one
            [3.5, ['ArrowRight'], [4]],
            [3.5, ['ArrowLeft'], [3]],
            // stays in the range
            [0, ['ArrowRight', 'ArrowLeft'], [1]],
            [5, ['ArrowRight', 'End'], []],
            [2, ['a', 'Tab'], []],
        ])('changes %s with %j', async (modelValue, keys, values) => {
            expect(await press({ modelValue }, ...keys)).toEqual(values)
        })

        it('shows the new value while the pointer is on a star', async () => {
            const stars = wrapper.findAll(part('rate.item'))
            await stars[2].trigger('mousemove')
            await stars[2].trigger('click')
            await wrapper.trigger('keydown', { key: 'ArrowRight' })
            expect(wrapper.findAll(part('rate.item', 'filled'))).toHaveLength(4)
        })

        it('follows the order of the stars, not the rtl prop', async () => {
            expect(await press({ modelValue: 3, rtl: true }, 'ArrowRight')).toEqual([4])

            const rate = shallowMount(BRate, {
                props: { modelValue: 3 },
                attrs: { style: 'direction: rtl' },
                attachTo: document.body,
            })
            await rate.trigger('keydown', { key: 'ArrowLeft' })
            await rate.trigger('keydown', { key: 'ArrowRight' })
            expect(rate.emitted('update:modelValue')).toEqual([[4], [3]])
            rate.unmount()
        })

        it('does nothing when it is disabled', async () => {
            expect(await press({ modelValue: 3, disabled: true }, 'ArrowRight')).toEqual([])
        })

        it('shows the value when it is disabled under the pointer', async () => {
            const rate = shallowMount(BRate, { props: { modelValue: 1 } })
            const stars = rate.findAll(part('rate.item'))
            await stars[3].trigger('mousemove')
            expect(rate.findAll(part('rate.item', 'filled'))).toHaveLength(4)
            await rate.setProps({ modelValue: 2.5, disabled: true })
            expect(rate.findAll(part('rate.item', 'filled'))).toHaveLength(2)
            expect(stars[2].classes()).toContain(stateClass('rate.item', 'half'))
        })

        it('is a slider with the value and its text', async () => {
            const texts = ['Bad', 'Good']
            await wrapper.setProps({ modelValue: 2, max: 2, texts, showText: true })
            expect(wrapper.attributes()).toMatchObject({
                role: 'slider',
                tabindex: '0',
                'aria-valuemin': '0',
                'aria-valuemax': '2',
                'aria-valuenow': '2',
                'aria-valuetext': 'Good',
            })
            await wrapper.setProps({ showText: false, customText: 'of 2 stars' })
            expect(wrapper.attributes('aria-valuetext')).toBe('2 of 2 stars')

            await wrapper.setProps({ disabled: true })
            expect(wrapper.attributes('aria-disabled')).toBe('true')
            expect(wrapper.attributes()).not.toHaveProperty('tabindex')
        })
    })
})
