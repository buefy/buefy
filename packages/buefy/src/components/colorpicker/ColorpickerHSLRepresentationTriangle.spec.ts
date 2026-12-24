import { beforeEach, describe, expect, it } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import Color from '@utils/color'
import BColorpickerHSLRepresentationTriangle from '@components/colorpicker/ColorpickerHSLRepresentationTriangle.vue'

let defaultProps: () => { value: Color }

describe('BColorpickerHSLRepresentationTriangle', () => {
    beforeEach(() => {
        defaultProps = () => ({
            value: Color.parse('#123456'),
        })
    })
    it('render correctly', () => {
        const wrapper = shallowMount(BColorpickerHSLRepresentationTriangle, {
            props: {
                ...defaultProps(),
            },
        })

        expect(wrapper.html()).toMatchSnapshot()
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
})
