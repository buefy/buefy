import { describe, expect, it } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import Color from '@utils/color'
import BColorpickerAlphaSlider from '@components/colorpicker/ColorpickerAlphaSlider.vue'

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
        const thumb = wrapper.find('.alpha-range-thumb')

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
})
