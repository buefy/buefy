import { beforeEach, describe, expect, it, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BClockpickerFace from '@components/clockpicker/ClockpickerFace.vue'

let wrapper: VueWrapper<InstanceType<typeof BClockpickerFace>>
const indicatorSize = 40
const paddingInner = 5
const pickerSize = 500

describe('BClockpickerFace', () => {
    beforeEach(() => {
        wrapper = shallowMount(BClockpickerFace, {
            props: {
                pickerSize,
                min: 0,
                max: 23,
            },
        })
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BClockpickerFace')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('returns countPerRing correctly', async () => {
        const count = wrapper.vm.max! - wrapper.vm.min! + 1
        expect(wrapper.vm.countPerRing).toEqual(count)

        await wrapper.setProps({ double: true })
        expect(wrapper.vm.countPerRing).toEqual(count / 2)
    })

    it('returns radius correctly', () => {
        expect(wrapper.vm.radius).toEqual(pickerSize / 2)
    })

    it('returns outerRadius correctly', () => {
        expect(wrapper.vm.outerRadius).toEqual(pickerSize / 2 - paddingInner - indicatorSize / 2)
    })

    it('returns innerRadius correctly', () => {
        expect(wrapper.vm.innerRadius).toEqual(
            Math.max(
                wrapper.vm.outerRadius * 0.6,
                wrapper.vm.outerRadius - paddingInner - indicatorSize,
            ),
        )
    })

    it('returns degrees correctly', () => {
        expect(wrapper.vm.degrees).toEqual((wrapper.vm.degreesPerUnit * Math.PI) / 180)
    })

    it('set inputValue when value changed', async () => {
        await wrapper.setData({ inputValue: 2 })
        await wrapper.setProps({ value: 2 })
        expect(wrapper.vm.inputValue).toEqual(2)

        await wrapper.setProps({ value: 3 })
        expect(wrapper.vm.inputValue).toEqual(3)
    })

    it('calls disabledValues function when isDisabled is called', async () => {
        await wrapper.setProps({ disabledValues: vi.fn() })
        wrapper.vm.isDisabled(2)
        expect(wrapper.vm.disabledValues).toHaveBeenCalled()
    })

    it('manage onMouseDown', () => {
        const e = {
            preventDefault: vi.fn(),
        }
        wrapper.vm.onDragMove = vi.fn()
        wrapper.vm.onMouseDown(e as unknown as MouseEvent)
        expect(e.preventDefault).toHaveBeenCalled()
        expect(wrapper.vm.isDragging).toBeTruthy()
        expect(wrapper.vm.onDragMove).toHaveBeenCalled()
    })

    it('manage onMouseUp', () => {
        wrapper.vm.onMouseUp()
        expect(wrapper.vm.isDragging).toBeFalsy()
    })

    it('manage onDragMove', async () => {
        const e = {
            preventDefault: vi.fn(),
        }
        await wrapper.setData({ isDragging: true })
        wrapper.vm.update = vi.fn()
        wrapper.vm.onDragMove(e as unknown as MouseEvent)
        expect(e.preventDefault).toHaveBeenCalled()
        expect(wrapper.vm.update).toHaveBeenCalled()
    })

    describe('with the keyboard', () => {
        const hours = (from: number, to: number) =>
            Array.from({ length: to - from + 1 }, (_, i) => ({
                value: from + i,
                label: `${from + i}`,
            }))
        const mountFace = (props: Record<string, unknown> = {}) => {
            const face = shallowMount(BClockpickerFace, {
                props: {
                    pickerSize,
                    min: 0,
                    max: 11,
                    value: 5,
                    faceNumbers: hours(0, 11),
                    ...props,
                },
            })
            const slider = face.find('[role="slider"]')
            const press = async (key: string, options = {}) => {
                await slider.trigger('keydown', { key, ...options })
                await slider.trigger('keyup', { key, ...options })
            }
            return { face, slider, press }
        }
        const minutes = Array.from({ length: 12 }, (_, i) => ({ value: i * 5, label: `${i * 5}` }))
        // 3 to 9 without 6
        const disabledValues = (value: number) => value < 3 || value > 9 || value === 6

        it.each([
            ['ArrowRight', {}, 6],
            ['ArrowUp', {}, 6],
            ['ArrowLeft', {}, 4],
            ['ArrowDown', {}, 4],
            ['PageUp', {}, 8],
            ['PageDown', {}, 2],
            ['Home', {}, 0],
            ['End', {}, 11],
            // skips what can't be selected
            ['ArrowRight', { disabledValues }, 7],
            ['PageUp', { disabledValues, value: 8 }, 9],
            ['PageDown', { disabledValues, value: 4 }, 3],
            ['Home', { disabledValues }, 3],
            ['End', { disabledValues }, 9],
            ['ArrowUp', { disabledValues, value: undefined }, 3],
            // the 12 of the afternoon is the first hour
            ['Home', { faceNumbers: [...hours(13, 23), ...hours(12, 12)], min: 12, value: 15 }, 12],
            // 24 hours in two rings
            ['PageUp', { faceNumbers: hours(0, 23), max: 23, double: true, value: 11 }, 14],
            // minutes
            ['ArrowRight', { faceNumbers: minutes, max: 59, value: 33 }, 35],
            ['ArrowLeft', { faceNumbers: minutes, max: 59, value: 33 }, 30],
            ['PageUp', { faceNumbers: minutes, max: 59, value: 30 }, 45],
        ])('moves with %s and %o to %i', async (key, props, expected) => {
            const { face, press } = mountFace(props)
            await press(key)
            expect(face.emitted('input')).toEqual([[expected]])
            expect(face.emitted('change')).toBeUndefined()
        })

        it.each([
            ['ArrowRight', { value: 11 }],
            ['ArrowLeft', { value: 0 }],
            // a value that became disabled doesn't move the wrong way
            ['ArrowRight', { disabledValues, value: 10 }],
            ['ArrowRight', { disabledValues: () => true }],
            ['ArrowRight', { disabled: true }],
            ['Enter', { disabled: true }],
            ['a', {}],
        ])('does nothing with %s and %o', async (key, props) => {
            const { face, press } = mountFace(props)
            await press(key)
            expect(face.emitted()).not.toHaveProperty('input')
            expect(face.emitted()).not.toHaveProperty('change')
        })

        it('leaves shortcuts to the browser', async () => {
            const { face, press } = mountFace()
            await press('ArrowLeft', { altKey: true })
            expect(face.emitted('input')).toBeUndefined()
        })

        it('confirms with Enter, also the value that the hand shows at first', async () => {
            const { face, press } = mountFace({ value: undefined })
            await press('Enter')
            expect(face.emitted('input')).toEqual([[0]])
            expect(face.emitted('change')).toEqual([[0]])
        })

        it('does not confirm a disabled value, or a key that went down elsewhere', async () => {
            const { face, press } = mountFace({ value: undefined, disabledValues })
            await press('Enter')
            const other = mountFace()
            await other.slider.trigger('keyup', { key: 'Enter' })
            expect(face.emitted('change')).toBeUndefined()
            expect(other.face.emitted('change')).toBeUndefined()
        })

        it('describes the value', async () => {
            const { face, slider } = mountFace({
                disabledValues,
                label: 'Hours',
                valueText: (value: number) => `${value} AM`,
            })
            expect(slider.attributes()).toMatchObject({
                'aria-label': 'Hours',
                'aria-valuemin': '3',
                'aria-valuemax': '9',
                'aria-valuenow': '5',
                'aria-valuetext': '5 AM',
                tabindex: '0',
            })
            await face.setProps({ disabled: true })
            expect(slider.attributes('tabindex')).toBeUndefined()
            expect(slider.attributes('aria-disabled')).toBe('true')
        })
    })
})
