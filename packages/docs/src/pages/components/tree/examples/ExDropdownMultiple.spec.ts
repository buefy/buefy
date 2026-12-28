import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'

import ExDropdownMultiple from './ExDropdownMultiple.vue'

it('works without a value and keeps only cities', async () => {
    const wrapper = mount(ExDropdownMultiple)
    await wrapper.setData({ cities: null })
    expect(wrapper.get('#tree-cities').attributes('aria-label')).toBe('Cities: Choose cities')

    wrapper.vm.onActiveChange(true)
    await wrapper.get('[data-node-key="asia"] input').setValue(true)
    expect(wrapper.vm.cities).toEqual(['tokyo', 'osaka'])
})
