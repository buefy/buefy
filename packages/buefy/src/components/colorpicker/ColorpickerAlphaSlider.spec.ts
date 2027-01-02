import { afterEach, describe, expect, it } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import Color from '@utils/color'
import BColorpickerAlphaSlider from '@components/colorpicker/ColorpickerAlphaSlider.vue'
import { part } from '../../../test-adapters/parts'

describe('BColorpickerAlphaSlider', () => {
    it.each([
        ['ArrowLeft', 50, 49],
        ['ArrowDown', 50, 49],
        ['PageDown', 50, 40],
        ['PageDown', 45, 40],
        ['PageDown', 0, 0],
    ])('the %s key moves it from %i to %i percent', async (key, from, to) => {
        const wrapper = mount(BColorpickerAlphaSlider, {
            props: { value: (1 - from / 100) * 255, color: '#123456' },
        })
        const thumb = wrapper.find(part('colorpicker.alpha-thumb'))

        await thumb.trigger('keydown', { key })

        expect(thumb.attributes('aria-valuenow')).toBe(`${to}`)
    })

    it('render correctly', () => {
        const wrapper = shallowMount(BColorpickerAlphaSlider, {
            props: {
                value: 100,
                color: Color.parse('#123456'),
            },
        })

        expect(wrapper.html()).toMatchSnapshot()
    })

    describe('interaction', () => {
        const mountSlider = (value = 255) => {
            const wrapper = mount(BColorpickerAlphaSlider, {
                props: { value, color: '#123456' },
                attachTo: document.body,
            })
            // jsdom has no layout
            wrapper.element.getBoundingClientRect = () => new DOMRect(100, 0, 200, 10)
            return wrapper
        }

        let wrapper: ReturnType<typeof mountSlider>

        const thumb = () => wrapper.find(part('colorpicker.alpha-thumb'))
        const percent = () => Number(thumb().attributes('aria-valuenow'))
        const lastValue = () => wrapper.emitted<number[]>().input?.slice(-1)[0][0]
        const pointer = async (type: string, clientX: number) => {
            window.dispatchEvent(new MouseEvent(type, { clientX, cancelable: true }))
            await wrapper.vm.$nextTick()
        }

        afterEach(() => wrapper.unmount())

        it('shows the transparency and follows the value', async () => {
            wrapper = mountSlider(255)
            expect(percent()).toBe(0)

            await wrapper.setProps({ value: 0 })
            expect(percent()).toBe(100)
        })

        it('uses the color as the end of the gradient', async () => {
            wrapper = mountSlider()
            await wrapper.setProps({ color: '#abcdef' })

            expect(wrapper.vm.startColor).toBe('#abcdef')
            expect(wrapper.vm.endColor).toBe('#abcdef00')
        })

        it.each([
            ['ArrowRight', 46],
            ['ArrowUp', 46],
            ['Home', 0],
            ['End', 100],
            ['PageUp', 50],
            ['PageDown', 40],
        ])('the %s key moves it from 45 to %i percent', async (key, expected) => {
            wrapper = mountSlider(255 * 0.55)
            expect(percent()).toBe(45)

            await thumb().trigger('keydown', { key })

            expect(percent()).toBe(expected)
            expect(lastValue()).toBeCloseTo((1 - expected / 100) * 255)
        })

        it('ignores other keys', async () => {
            wrapper = mountSlider()

            await thumb().trigger('keydown', { key: 'Tab' })

            expect(lastValue()).toBeUndefined()
        })

        it('follows the pointer until it is released', async () => {
            wrapper = mountSlider()

            await pointer('mousemove', 150)
            expect(lastValue()).toBeUndefined()

            await wrapper.trigger('mousedown')
            await pointer('mousemove', 150)
            expect(percent()).toBe(25)
            await pointer('mousemove', 999)
            expect(percent()).toBe(100)
            expect(lastValue()).toBe(0)

            await pointer('mouseup', 999)
            expect(document.activeElement).toBe(thumb().element)
            await pointer('mousemove', 150)
            expect(percent()).toBe(100)
        })

        it('follows a finger', async () => {
            wrapper = mountSlider()

            await wrapper.trigger('touchstart')
            const move = new Event('touchmove', { cancelable: true })
            Object.assign(move, { touches: [{ clientX: 200 }] })
            window.dispatchEvent(move)
            await wrapper.vm.$nextTick()

            expect(percent()).toBe(50)
        })

        it('focuses the thumb on click', async () => {
            wrapper = mountSlider()

            await wrapper.trigger('click')

            expect(document.activeElement).toBe(thumb().element)
        })

        it('stops listening when unmounted', async () => {
            wrapper = mountSlider()
            await wrapper.trigger('mousedown')

            wrapper.unmount()
            window.dispatchEvent(new MouseEvent('mousemove', { clientX: 150 }))

            expect(wrapper.vm.percent).toBe(0)
        })
    })
})
