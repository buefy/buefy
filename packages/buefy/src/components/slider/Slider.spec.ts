import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { createSSRApp, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import BSlider from '@components/slider/Slider.vue'
import BSliderThumb from '@components/slider/SliderThumb.vue'
import { part } from '../../../test-adapters/parts'

type BSliderThumbInstance = InstanceType<typeof BSliderThumb>

let wrapper: VueWrapper<InstanceType<typeof BSlider>>

describe('BSlider', () => {
    beforeEach(() => {
        wrapper = shallowMount(BSlider)
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BSlider')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    // #4529
    it.each([
        { modelValue: 20, bar: ['20%', '0%'], thumbs: ['20%'] },
        { modelValue: [60, 20], bar: ['40%', '20%'], thumbs: ['60%', '20%'] },
    ])('renders $modelValue on the server and hydrates it', async ({ modelValue, bar, thumbs }) => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const error = vi.spyOn(console, 'error').mockImplementation(() => {})
        const onUpdate = vi.fn()
        const createApp = () =>
            createSSRApp(BSlider, { modelValue, 'onUpdate:modelValue': onUpdate })
        const host = document.createElement('div')
        const expectPositions = () => {
            const { width, left } = host.querySelector<HTMLElement>('.b-slider-fill')!.style
            expect([width, left]).toEqual(bar)
            const wrappers = host.querySelectorAll<HTMLElement>('.b-slider-thumb-wrapper')
            expect(Array.from(wrappers, (el) => el.style.left)).toEqual(thumbs)
        }

        host.innerHTML = await renderToString(createApp())
        expectPositions()

        const app = createApp()
        app.mount(host)
        await nextTick()
        expectPositions()
        expect(onUpdate).not.toHaveBeenCalled()
        expect(warn).not.toHaveBeenCalled()
        expect(error).not.toHaveBeenCalled()
        app.unmount()
        warn.mockRestore()
        error.mockRestore()
    })

    it('manage props correctly', async () => {
        const newType = 'is-info'
        expect(wrapper.vm.newTooltipType).toBe(wrapper.vm.type)
        await wrapper.setProps({ tooltipType: newType })
        expect(wrapper.vm.newTooltipType).toBe(newType)

        const value1 = 3
        const value2 = 5
        const value = [value1, value2]
        const min = 1
        const max = 7
        await wrapper.setProps({ modelValue: value, min, max })
        expect(wrapper.vm.value1).toBe(value1)
        expect(wrapper.vm.value2).toBe(value2)
        expect(wrapper.vm.minValue).toBe(value1)
        expect(wrapper.vm.maxValue).toBe(value2)

        expect(wrapper.vm.tickValues).toEqual([])
        await wrapper.setProps({ ticks: true })
        expect(wrapper.vm.tickValues).toEqual([2, 3, 4, 5, 6])

        expect(wrapper.vm.precision).toBe(0)
        await wrapper.setProps({ step: 0.5 })
        expect(wrapper.vm.precision).toBe(1)
    })

    it('drags correctly', async () => {
        vi.useFakeTimers()

        wrapper.vm.onDragStart()
        expect(wrapper.vm.dragging).toBeTruthy()
        expect(wrapper.emitted().dragstart).toBeTruthy()

        await wrapper.setData({ value1: 50 })
        expect(wrapper.emitted().dragging).toBeTruthy()

        wrapper.vm.onDragEnd()
        expect(wrapper.vm.isTrackClickDisabled).toBeTruthy()
        vi.runOnlyPendingTimers()
        expect(wrapper.vm.isTrackClickDisabled).toBeFalsy()
        expect(wrapper.vm.dragging).toBeFalsy()
        expect(wrapper.emitted().dragend).toBeTruthy()

        await wrapper.setProps({ lazy: true })

        wrapper.vm.onDragStart()
        expect(wrapper.vm.dragging).toBeTruthy()
        expect(wrapper.emitted().dragstart).toBeTruthy()

        wrapper.vm.onDragEnd()
        expect(wrapper.vm.isTrackClickDisabled).toBeTruthy()
        vi.runOnlyPendingTimers()
        expect(wrapper.vm.isTrackClickDisabled).toBeFalsy()
        expect(wrapper.vm.dragging).toBeFalsy()
        expect(wrapper.emitted().dragend).toBeTruthy()
        expect(wrapper.emitted()['update:modelValue']).toBeTruthy()

        vi.useRealTimers()
    })

    it('manage click correctly', async () => {
        const bSlider = wrapper.find('.b-slider')
        ;(wrapper.vm.$refs.button1 as BSliderThumbInstance).setPosition = vi.fn()

        bSlider.trigger('click')
        expect((wrapper.vm.$refs.button1 as BSliderThumbInstance).setPosition).toHaveBeenCalled()
        expect(wrapper.emitted().change).toBeTruthy()

        await wrapper.setProps({ modelValue: [25, 50] })
        ;(wrapper.vm.$refs.button2 as BSliderThumbInstance).setPosition = vi.fn()
        bSlider.trigger('click')
        expect((wrapper.vm.$refs.button1 as BSliderThumbInstance).setPosition).toHaveBeenCalled()
        expect((wrapper.vm.$refs.button2 as BSliderThumbInstance).setPosition).toHaveBeenCalled()
        expect(wrapper.emitted().change).toBeTruthy()
    })

    describe('When biggerSliderFocus is set to true', () => {
        it('has more room around it to click', async () => {
            await wrapper.setProps({ biggerSliderFocus: true })
            const subject = wrapper.find(part('slider', 'biggerFocus'))
            expect(subject.exists()).toBeTruthy()
        })
    })

    it('passes tooltip-always prop to b-slider-thumb component', async () => {
        await wrapper.setProps({ tooltipAlways: true })
        expect(wrapper.findComponent({ ref: 'button1' }).props().tooltipAlways).toBe(true)
        await wrapper.setProps({ modelValue: [25, 50] })
        expect(wrapper.findComponent({ ref: 'button2' }).props().tooltipAlways).toBe(true)
    })

    describe('change event after dragging', () => {
        const drag = async (slider: VueWrapper, from: number, to: number) => {
            const thumb = slider.get('.b-slider-thumb')
            await thumb.trigger('mousedown', { clientX: from })
            document.dispatchEvent(new MouseEvent('mousemove', { clientX: to }))
            await slider.vm.$nextTick()
            document.dispatchEvent(new MouseEvent('mouseup'))
            await slider.vm.$nextTick()
        }
        const mountSlider = async (props: object) => {
            const slider = mount(BSlider, { props })
            vi.spyOn(
                slider.vm.$refs.slider as HTMLElement,
                'getBoundingClientRect',
            ).mockReturnValue({ width: 100, left: 0 } as DOMRect)
            // the thumb gets its value after the first render
            await slider.vm.$nextTick()
            return slider
        }

        it('should not be emitted when the value is the same', async () => {
            const slider = await mountSlider({ modelValue: 10 })
            await drag(slider, 10, 10)
            expect(slider.emitted('change')).toBeUndefined()

            await slider.setProps({ modelValue: 50 })
            await drag(slider, 50, 50)
            expect(slider.emitted('change')).toBeUndefined()
            slider.unmount()
        })

        it('should be emitted when a second finger touches the thumb', async () => {
            const slider = await mountSlider({ modelValue: 10 })
            const thumb = slider.get('.b-slider-thumb')
            await thumb.trigger('mousedown', { clientX: 10 })
            document.dispatchEvent(new MouseEvent('mousemove', { clientX: 50 }))
            await slider.vm.$nextTick()
            await thumb.trigger('mousedown', { clientX: 50 })
            document.dispatchEvent(new MouseEvent('mouseup'))
            expect(slider.emitted('change')).toEqual([[50]])
            slider.unmount()
        })

        const press = async (slider: VueWrapper) => {
            await slider.get('.b-slider-thumb').trigger('mousedown', { clientX: 0 })
            document.dispatchEvent(new MouseEvent('mouseup'))
            await slider.vm.$nextTick()
        }

        it.each([
            { modelValue: 13, lazy: false, expected: 15 },
            { modelValue: 13, lazy: true, expected: 15 },
            { modelValue: [13, 50], lazy: false, expected: [15, 50] },
        ])(
            'should be emitted when a press rounds $modelValue to `step` (lazy: $lazy)',
            async ({ expected, ...props }) => {
                const slider = await mountSlider({ ...props, step: 5 })
                await press(slider)
                expect(slider.emitted('update:modelValue')!.pop()).toEqual([expected])
                expect(slider.emitted('change')).toEqual([[expected]])

                await slider.setProps({ modelValue: expected })
                await press(slider)
                expect(slider.emitted('change')).toHaveLength(1)
                slider.unmount()
            },
        )

        it('should be emitted once when a value that does not fit `step` is dragged', async () => {
            const slider = await mountSlider({ modelValue: 13, step: 5 })
            await drag(slider, 13, 14)
            expect(slider.emitted('change')).toEqual([[15]])
            slider.unmount()
        })

        // 7 steps of 15 are 105
        it('should not be emitted with a value above `max`', async () => {
            const slider = await mountSlider({ modelValue: 100, step: 15 })
            await press(slider)
            expect(slider.emitted()).not.toHaveProperty('update:modelValue')
            expect(slider.emitted()).not.toHaveProperty('change')

            await slider.setProps({ modelValue: 60 })
            await drag(slider, 60, 100)
            expect(slider.emitted('update:modelValue')).toEqual([[100]])
            expect(slider.emitted('change')).toEqual([[100]])
            slider.unmount()
        })

        it.each([false, true])(
            'should be emitted when dragged back to an earlier value (lazy: %s)',
            async (lazy) => {
                const slider = await mountSlider({ modelValue: 50, lazy })
                await drag(slider, 50, 30)
                expect(slider.emitted('change')).toEqual([[30]])

                await slider.setProps({ modelValue: 70 })
                await drag(slider, 70, 30)
                expect(slider.emitted('change')).toEqual([[30], [30]])
                slider.unmount()
            },
        )
    })

    describe('change event of keys and clicks on the track', () => {
        const mountSlider = async (props: object) => {
            const slider = mount(BSlider, { props })
            vi.spyOn(
                slider.vm.$refs.slider as HTMLElement,
                'getBoundingClientRect',
            ).mockReturnValue({ width: 100, left: 0 } as DOMRect)
            await slider.vm.$nextTick()
            return slider
        }
        // 9 is the last step before 10
        const limits = { min: 1, max: 10, step: 4 }

        it.each([
            ['right', 9, 0],
            ['up', 9, 0],
            ['end', 9, 0],
            ['right', [5, 9], 1],
            ['end', [5, 9], 1],
        ])('should not be emitted when %s keeps the value %o', async (key, modelValue, thumb) => {
            const slider = await mountSlider({ ...limits, modelValue })
            await slider.findAll('.b-slider-thumb')[thumb].trigger(`keydown.${key}`)
            expect(slider.emitted('change')).toBeUndefined()
            expect(slider.emitted('update:modelValue')).toBeUndefined()
            slider.unmount()
        })

        it.each([
            ['left', 9, 0, 5],
            ['right', 5, 0, 9],
            ['home', 9, 0, 1],
            ['end', 5, 0, 9],
            ['end', [1, 5], 1, [1, 9]],
            ['left', [1, 9], 1, [1, 5]],
        ])(
            'should be emitted once when %s changes the value %o',
            async (key, modelValue, thumb, expected) => {
                const slider = await mountSlider({ ...limits, modelValue })
                await slider.findAll('.b-slider-thumb')[thumb].trigger(`keydown.${key}`)
                expect(slider.emitted('change')).toEqual([[expected]])
                expect(slider.emitted('update:modelValue')).toEqual([[expected]])
                slider.unmount()
            },
        )

        it.each([
            // next to the track, such as on the label of the last tick
            [100, 110],
            [0, -10],
            [[20, 100], 110],
            [[0, 80], -10],
            // halfway between two steps, which rounds up
            [50, 45],
            [[50, 90], 45],
            [[10, 50], 45],
        ])('should not be emitted when a click keeps the value %o', async (modelValue, clientX) => {
            const slider = await mountSlider({ modelValue, step: 10 })
            await slider.trigger('click', { clientX })
            expect(slider.emitted('change')).toBeUndefined()
            expect(slider.emitted('update:modelValue')).toBeUndefined()
            slider.unmount()
        })

        it.each([
            [50, 70, 70],
            [[20, 80], 30, [30, 80]],
            [[20, 80], 100, [20, 100]],
        ])(
            'should be emitted once when a click changes %o',
            async (modelValue, clientX, expected) => {
                const slider = await mountSlider({ modelValue, step: 10 })
                await slider.trigger('click', { clientX })
                expect(slider.emitted('change')).toEqual([[expected]])
                expect(slider.emitted('update:modelValue')).toEqual([[expected]])
                slider.unmount()
            },
        )
    })

    it.each([
        { step: -1 },
        { step: NaN },
        { max: Infinity },
        { max: 1e12 },
        { min: 1e17, max: 2e17, step: 1 },
    ])('should show no ticks for %o', (props) => {
        const slider = shallowMount(BSlider, { props: { ticks: true, ...props } })
        expect(slider.vm.tickValues).toEqual([])
    })

    it('should end when a step is too small to change the number', () => {
        const slider = shallowMount(BSlider, {
            props: { ticks: true, min: 1e17, max: 1e17 + 64, step: 1 },
        })
        expect(slider.vm.tickValues.length).toBeLessThanOrEqual(64)
    })
})
