import { mount, shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import BCheckbox from '@components/checkbox/Checkbox.vue'
import { part } from '../../../test-adapters/parts'

let wrapper: VueWrapper<InstanceType<typeof BCheckbox>>

describe('BCheckbox', () => {
    beforeEach(() => {
        wrapper = shallowMount(BCheckbox)
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BCheckbox')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('has an input checkbox', () => {
        expect(wrapper.find('label input[type=checkbox]').exists()).toBeTruthy()
    })

    it('has an id on the input only when `inputId` is set', async () => {
        const input = wrapper.find('input')
        expect(input.attributes('id')).toBeUndefined()

        await wrapper.setProps({ inputId: 'terms' })
        expect(input.attributes('id')).toBe('terms')

        await wrapper.setProps({ inputId: '' })
        expect(input.attributes('id')).toBeUndefined()
    })

    it('emit input event with value when value change', async () => {
        await wrapper.setProps({ modelValue: true })
        expect(wrapper.vm.computedValue).toBeTruthy()
        wrapper.vm.computedValue = false
        const valueEmitted = wrapper.emitted()['update:modelValue'][0]
        expect(valueEmitted).toContainEqual(false)
    })

    it('method focus() gives focus to the input element', async () => {
        ;(wrapper.vm.$refs.input as HTMLElement).focus = vi.fn()
        wrapper.vm.focus()
        await wrapper.vm.$nextTick()
        expect((wrapper.vm.$refs.input as HTMLElement).focus).toHaveBeenCalled()
    })

    it('renders no SVG when unchecked', () => {
        const w = shallowMount(BCheckbox)
        expect(w.find(`${part('checkbox.check')} svg`).exists()).toBe(false)
    })

    it('renders inline SVG checkmark when checked (boolean modelValue)', async () => {
        const w = shallowMount(BCheckbox, {
            props: { modelValue: true },
        })
        const svg = w.find(`${part('checkbox.check')} svg`)
        expect(svg.exists()).toBe(true)
        const path = svg.find('path')
        expect(path.attributes('fill')).toBe('currentColor')
        expect(path.attributes('d')).toBeTruthy()
        // Uses the 1x1 normalized viewBox for the checkmark
        expect(svg.attributes('viewBox')).toBe('0 0 1 1')
    })

    it('renders inline SVG checkmark when checked (array modelValue)', async () => {
        const w = shallowMount(BCheckbox, {
            props: { modelValue: ['a', 'b'], nativeValue: 'a' },
        })
        expect(w.find(`${part('checkbox.check')} svg`).exists()).toBe(true)
    })

    it('renders no SVG when value not in array', () => {
        const w = shallowMount(BCheckbox, {
            props: { modelValue: ['b'], nativeValue: 'a' },
        })
        expect(w.find(`${part('checkbox.check')} svg`).exists()).toBe(false)
    })

    it('renders indeterminate SVG path when indeterminate prop is true', () => {
        const w = shallowMount(BCheckbox, {
            props: { indeterminate: true },
        })
        const svg = w.find(`${part('checkbox.check')} svg`)
        expect(svg.exists()).toBe(true)
        // Indeterminate and checkmark paths are different
        const indeterminatePath = w.vm.checkmarkAlias.path
        expect(indeterminatePath).toContain('0.15') // rect-as-path signature
    })

    it('checkmark uses different path for indeterminate vs checked', () => {
        const checked = shallowMount(BCheckbox, { props: { modelValue: true } })
        const indeterminate = shallowMount(BCheckbox, { props: { indeterminate: true } })
        expect(checked.vm.checkmarkAlias.path).not.toBe(indeterminate.vm.checkmarkAlias.path)
    })

    it('SVG color is controlled via currentColor (not embedded in SVG data)', () => {
        // Regression: previously _checkbox.scss embedded SVG colors as data-URIs;
        // color could not be changed at runtime. Now SVG uses fill="currentColor"
        // so the CSS `color` property on the parent drives the icon color.
        const w = shallowMount(BCheckbox, { props: { modelValue: true } })
        const path = w.find(`${part('checkbox.check')} svg path`)
        expect(path.attributes('fill')).toBe('currentColor')
        // No inline fill color embedded in the path data
        expect(path.attributes('d')).not.toContain('fill:')
    })

    it.each([
        ['an equal object in an array', { modelValue: [{ id: 1 }], nativeValue: { id: 1 } }],
        ['another object in an array', { modelValue: [{ id: 2 }], nativeValue: { id: 1 } }],
        ['a number written as text', { modelValue: ['1'], nativeValue: 1 }],
        [
            'an equal date',
            { modelValue: [new Date(2024, 0, 1)], nativeValue: new Date(2024, 0, 1) },
        ],
        ['an equal true-value', { modelValue: { on: [1] }, trueValue: { on: [1] } }],
        ['a Set', { modelValue: new Set(['a']), nativeValue: 'a' }],
        ['another value', { modelValue: 'b', trueValue: 'a', falseValue: 'b' }],
    ])('shows the checkmark only if the input is checked: %s', (_, props) => {
        const w = shallowMount(BCheckbox, { props: props as object })
        const { checked } = w.get('input').element as HTMLInputElement
        expect(w.find(`${part('checkbox.check')} svg`).exists()).toBe(checked)
    })

    describe('with aria-labelledby', () => {
        const mountWith = (ids: string, text?: string) =>
            mount(BCheckbox, {
                props: { ariaLabelledby: ids },
                slots: text ? { default: text } : undefined,
            })

        it('points to its own text', () => {
            const w = mountWith('terms', 'I agree')
            expect(w.get('input').attributes('aria-labelledby')).toBe('terms')
            expect(w.get(part('checkbox.label')).attributes('id')).toBe('terms')
        })

        // an empty element with that id would hide the one that the app means
        it('leaves the id to another element if it has no text', () => {
            const w = mountWith('terms')
            expect(w.get('input').attributes('aria-labelledby')).toBe('terms')
            expect(w.get(part('checkbox.label')).attributes()).not.toHaveProperty('id')
        })

        it('has no id made of several ids', () => {
            const w = mountWith('title terms', 'I agree')
            expect(w.get('input').attributes('aria-labelledby')).toBe('title terms')
            expect(w.get(part('checkbox.label')).attributes()).not.toHaveProperty('id')
        })
    })
})
