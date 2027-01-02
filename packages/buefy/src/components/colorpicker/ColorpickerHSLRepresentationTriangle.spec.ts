import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import { createSSRApp, h, nextTick, render } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Color from '@utils/color'
import BColorpickerHSLRepresentationTriangle from '@components/colorpicker/ColorpickerHSLRepresentationTriangle.vue'

let defaultProps: () => { value: Color }

describe('BColorpickerHSLRepresentationTriangle', () => {
    beforeEach(() => {
        defaultProps = () => ({
            value: Color.parse('#123456'),
        })
    })
    it('render correctly', async () => {
        const wrapper = shallowMount(BColorpickerHSLRepresentationTriangle, {
            props: {
                ...defaultProps(),
            },
        })

        await nextTick()
        expect(wrapper.html()).toMatchSnapshot()
    })

    // #4517
    it('hydrates with its colors, then gets ids of its own', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const error = vi.spyOn(console, 'error').mockImplementation(() => {})
        const createApp = () =>
            createSSRApp(() =>
                [90, 90, 200].map((hue) =>
                    h(BColorpickerHSLRepresentationTriangle, {
                        value: { hue, saturation: 0.5, lightness: 0.5 },
                    }),
                ),
            )
        const host = document.createElement('div')
        const ids = () => Array.from(host.querySelectorAll('[id]'), (el) => el.id)
        const usedIds = () =>
            Array.from(host.innerHTML.matchAll(/url\(#([^)]+)\)/g), ([, id]) => id)

        host.innerHTML = await renderToString(createApp())
        expect(new Set(ids()).size).toBe(9)
        expect(new Set(usedIds())).toEqual(new Set(ids()))

        const app = createApp()
        app.mount(host)
        await nextTick()
        expect(new Set(ids()).size).toBe(9)
        expect(new Set(usedIds())).toEqual(new Set(ids()))
        expect(warn).not.toHaveBeenCalled()
        expect(error).not.toHaveBeenCalled()
        app.unmount()
        warn.mockRestore()
        error.mockRestore()
    })

    // a custom element has no app either
    it('renders without an app', () => {
        const host = document.createElement('div')
        const value = { hue: 90, saturation: 0.5, lightness: 0.5 }
        render(h(BColorpickerHSLRepresentationTriangle, { value }), host)
        expect(host.querySelector('svg')).not.toBeNull()
        render(null, host)
    })

    describe('interaction', () => {
        const mountPicker = (hue = 90, saturation = 0.5, lightness = 0.5) => {
            const wrapper = mount(BColorpickerHSLRepresentationTriangle, {
                props: { value: { hue, saturation, lightness } },
                attachTo: document.body,
            })
            // jsdom has no layout: the picker is 200px wide, its center is at 100, 100
            wrapper.element.getBoundingClientRect = () => new DOMRect(0, 0, 200, 200)
            return wrapper
        }

        let wrapper: ReturnType<typeof mountPicker>

        const pointer = async (type: string, clientX: number, clientY: number) => {
            window.dispatchEvent(new MouseEvent(type, { clientX, clientY, cancelable: true }))
            await wrapper.vm.$nextTick()
        }
        const lastColor = () => wrapper.emitted<Color[]>().input?.slice(-1)[0][0]

        afterEach(() => {
            wrapper.unmount()
            vi.useRealTimers()
        })

        it.each([
            ['ArrowRight', 101],
            ['ArrowUp', 101],
            ['ArrowLeft', 99],
            ['ArrowDown', 99],
            ['Home', 0],
            ['End', 0],
            ['PageUp', 120],
        ])('the %s key moves the hue from 100 to %i', async (key, hue) => {
            wrapper = mountPicker(100)
            const thumb = wrapper.find('.hue-range-thumb')

            await thumb.trigger('keydown', { key })

            expect(thumb.attributes('aria-valuenow')).toBe(`${hue}`)
            expect(lastColor()!.hue).toBe(hue)
        })

        it.each([
            ['ArrowRight', 0.5, 0.49],
            ['ArrowLeft', 0.5, 0.51],
            ['ArrowUp', 0.51, 0.5],
            ['ArrowDown', 0.49, 0.5],
            ['Home', 0.5, 0.75],
            ['End', 0.5, 0.25],
            ['PageUp', 1, 0.5],
            ['PageDown', 0, 0.5],
        ])('the %s key changes saturation and lightness', async (key, saturation, lightness) => {
            wrapper = mountPicker()

            await wrapper.find('.sl-range-thumb').trigger('keydown', { key })

            expect(wrapper.vm.saturation).toBeCloseTo(saturation)
            expect(wrapper.vm.lightness).toBeCloseTo(lightness)
            expect(lastColor()!.toString()).toBe(
                Color.fromHSL(90, wrapper.vm.saturation, wrapper.vm.lightness).toString(),
            )
        })

        it('ignores other keys', async () => {
            wrapper = mountPicker()
            const event = new KeyboardEvent('keydown', { key: 'Tab', cancelable: true })

            wrapper.find('.sl-range-thumb').element.dispatchEvent(event)

            expect(event.defaultPrevented).toBe(false)
            expect(lastColor()).toBeUndefined()
        })

        it('follows the pointer on the hue ring until it is released', async () => {
            wrapper = mountPicker()

            await pointer('mousemove', 200, 100)
            expect(lastColor()).toBeUndefined()

            await wrapper.find('.colorpicker-triangle-hue').trigger('mousedown')
            await pointer('mousemove', 100, 0)
            expect(wrapper.vm.hue).toBe(0)
            await pointer('mousemove', 200, 100)
            expect(wrapper.vm.hue).toBe(90)
            await pointer('mousemove', 100, 200)
            expect(wrapper.vm.hue).toBe(180)
            expect(lastColor()!.hue).toBe(180)

            await pointer('mouseup', 100, 200)
            expect(document.activeElement).toBe(wrapper.find('.hue-range-thumb').element)

            await pointer('mousemove', 100, 0)
            expect(wrapper.vm.hue).toBe(180)
        })

        it('follows a finger', async () => {
            wrapper = mountPicker()

            await wrapper.find('.colorpicker-triangle-hue').trigger('touchstart')
            const move = new Event('touchmove', { cancelable: true })
            Object.assign(move, { touches: [{ clientX: 100, clientY: 200 }] })
            window.dispatchEvent(move)

            expect(wrapper.vm.hue).toBe(180)
            // otherwise the page would scroll
            expect(move.defaultPrevented).toBe(true)
        })

        it('maps the pointer in the triangle to saturation and lightness', async () => {
            // with hue 0 the triangle is not rotated: its tip is at the top
            wrapper = mountPicker(0)

            await wrapper.find('.sl-range-thumb').trigger('mousedown')
            await pointer('mousemove', 100, 20)
            expect(wrapper.vm.saturation).toBe(1)
            expect(wrapper.vm.lightness).toBe(0.5)

            // bottom left is white, bottom right is black
            await pointer('mousemove', 0, 140)
            expect(wrapper.vm.saturation).toBe(0)
            expect(wrapper.vm.lightness).toBe(1)
            await pointer('mousemove', 200, 140)
            expect(wrapper.vm.lightness).toBe(0)

            await pointer('mouseup', 200, 140)
            expect(document.activeElement).toBe(wrapper.find('.sl-range-thumb').element)
        })

        it('focuses the matching thumb on click', async () => {
            wrapper = mountPicker()

            await wrapper.find('.colorpicker-triangle-hue').trigger('click')
            expect(document.activeElement).toBe(wrapper.find('.hue-range-thumb').element)

            await wrapper.find('.sl-range-thumb').trigger('click')
            expect(document.activeElement).toBe(wrapper.find('.sl-range-thumb').element)
        })

        it.each([
            ['gray', 0, 0.5],
            ['white', 1, 1],
            ['black', 1, 0],
        ])('keeps the hue when the new color is %s', async (_, saturation, lightness) => {
            vi.useFakeTimers()
            wrapper = mountPicker()

            await wrapper.setProps({ value: { hue: 0, saturation, lightness } })
            vi.advanceTimersByTime(200)

            expect(wrapper.vm.hue).toBe(90)
            expect(wrapper.vm.lightness).toBe(lightness)
        })

        it('takes over a new value after a short delay', async () => {
            vi.useFakeTimers()
            wrapper = mountPicker()

            await wrapper.setProps({ value: { hue: 200, saturation: 0.2, lightness: 0.6 } })
            expect(wrapper.vm.hue).toBe(90)

            vi.advanceTimersByTime(200)
            expect(wrapper.vm.hue).toBe(200)
            expect(wrapper.vm.saturation).toBe(0.2)
            expect(wrapper.vm.lightness).toBe(0.6)
        })

        it('stops listening when unmounted', async () => {
            wrapper = mountPicker()
            await wrapper.find('.colorpicker-triangle-hue').trigger('mousedown')

            wrapper.unmount()
            window.dispatchEvent(new MouseEvent('mousemove', { clientX: 100, clientY: 200 }))

            expect(wrapper.vm.hue).toBe(90)
        })
    })

    it.each([
        ['ArrowRight', 90, 91],
        ['ArrowLeft', 0, 359],
        ['PageUp', 90, 120],
        ['PageDown', 90, 60],
        ['PageDown', 60, 0],
        ['Home', 90, 0],
    ])('the %s key moves the hue from %i to %i', async (key, from, to) => {
        const wrapper = mount(BColorpickerHSLRepresentationTriangle, {
            props: { value: { hue: from, saturation: 0.5, lightness: 0.5 } },
        })
        const thumb = wrapper.find('.hue-range-thumb')

        await thumb.trigger('keydown', { key })

        expect(thumb.attributes('aria-valuenow')).toBe(`${to}`)
        expect(wrapper.emitted<Color[]>().input[0][0].hue).toBe(to)
    })

    it('never reports a negative hue while dragging', async () => {
        const wrapper = mount(BColorpickerHSLRepresentationTriangle, { props: defaultProps() })
        wrapper.element.getBoundingClientRect = () => new DOMRect(0, 0, 200, 200)

        await wrapper.find('.colorpicker-triangle-hue').trigger('mousedown')
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 20, clientY: 20 }))

        expect(wrapper.vm.hue).toBe(315)
        wrapper.unmount()
    })

    it('exposes hue aria-valuemax of 359 and valid saturation ARIA values for extreme colors', () => {
        for (const hex of ['#010000', '#070000', '#fffefe']) {
            const wrapper = shallowMount(BColorpickerHSLRepresentationTriangle, {
                props: { value: Color.parse(hex) },
            })
            const hueThumb = wrapper.find('.hue-range-thumb')
            const slThumb = wrapper.find('.sl-range-thumb')
            const saturationPercent = Number(slThumb.attributes('aria-valuenow'))

            expect(hueThumb.attributes('aria-valuemax')).toBe('359')
            expect(Number.isFinite(saturationPercent)).toBe(true)
            expect(saturationPercent).toBeGreaterThanOrEqual(0)
            expect(saturationPercent).toBeLessThanOrEqual(100)
            expect(slThumb.attributes('aria-valuetext')).not.toContain('Infinity')
        }
    })
})
