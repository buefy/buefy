import { mount } from '@vue/test-utils'
import type { Component } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { BCheckbox, BCheckboxButton, BRadio, BRadioButton, BSwitch } from '../index'

describe.each([
    ['BCheckbox', BCheckbox],
    ['BCheckboxButton', BCheckboxButton],
    ['BRadio', BRadio],
    ['BRadioButton', BRadioButton],
    ['BSwitch', BSwitch],
] as [string, Component][])('aria-label on %s', (_, base) => {
    const attrs = { class: 'mine', style: 'color: red;', 'data-test': '1' }

    it('names the input, and all others stay on the root', async () => {
        const onClick = vi.fn()
        const wrapper = mount(base, { attrs: { ...attrs, 'aria-label': 'A', onClick } })
        const input = wrapper.find('input')
        const plain = mount(base, { attrs }).attributes()
        for (const name of ['A', 'B', undefined, 'C']) {
            await wrapper.setProps({ 'aria-label': name } as object)
            expect(input.attributes('aria-label')).toBe(name)
            expect(wrapper.attributes()).toEqual(plain)
            onClick.mockClear()
            wrapper.element.dispatchEvent(new Event('click'))
            expect(onClick).toHaveBeenCalledTimes(1)
        }
    })

    it('goes along with `id-on-input`', () => {
        const wrapper = mount(base, {
            props: { idOnInput: true } as object,
            attrs: { ...attrs, id: 'a', 'aria-label': 'A' },
        })
        expect(wrapper.find('input').attributes()).toMatchObject({ id: 'a', 'aria-label': 'A' })
        expect(wrapper.attributes('id')).toBeUndefined()
        expect(wrapper.attributes('aria-label')).toBeUndefined()
        expect(wrapper.classes()).toContain('mine')
    })

    it.each([
        ['extends', { extends: base }],
        ['mixins', { mixins: [base] }],
    ])('stays on a component with its own template: %s', (_how, own) => {
        const Own = {
            ...own,
            template: `<p class="own"><input ref="input" :title="$attrs['aria-label']" /></p>`,
        } as Component
        const wrapper = mount(Own, { attrs: { ...attrs, 'aria-label': 'A' } })
        expect(wrapper.attributes()).toEqual({ ...attrs, class: 'own mine', 'aria-label': 'A' })
        expect(wrapper.find('input').attributes('title')).toBe('A')
    })

    it('names the input of a component that extends it without a template', () => {
        const wrapper = mount({ extends: base } as Component, { attrs: { 'aria-label': 'A' } })
        expect(wrapper.attributes('aria-label')).toBeUndefined()
        expect(wrapper.find('input').attributes('aria-label')).toBe('A')
    })

    it.each([true, false])('does not move with an own `inheritAttrs: %s`', (inheritAttrs) => {
        const Own = { extends: base, inheritAttrs } as Component
        const wrapper = mount(Own, { attrs: { 'aria-label': 'A' } })
        expect(wrapper.attributes('aria-label')).toBe(inheritAttrs ? 'A' : undefined)
        expect(wrapper.find('input').attributes('aria-label')).toBeUndefined()
    })
})
