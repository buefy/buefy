import { mount, RouterLinkStub } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import Example from './Example.vue'
import SectionTitle from './SectionTitle.vue'

const global = { stubs: { RouterLink: RouterLinkStub } }

describe('SectionTitle', () => {
    it('is a heading with a link to itself, whose name is only the title', () => {
        const wrapper = mount(SectionTitle, {
            global,
            props: { id: 'sort-rows', level: 3 },
            slots: { default: 'Sort rows' },
        })
        const link = wrapper.getComponent(RouterLinkStub)

        expect(wrapper.element.tagName).toBe('H3')
        expect(wrapper.attributes('id')).toBe('sort-rows')
        expect(link.props('to')).toBe('#sort-rows')
        expect(link.attributes('aria-label')).toBe('Link to')
        expect(link.attributes('aria-labelledby')).toBe(`${link.attributes('id')} sort-rows-title`)
        expect(wrapper.get(`[id="${wrapper.attributes('aria-labelledby')}"]`).text()).toBe(
            'Sort rows',
        )
    })
})

describe('Example', () => {
    it('has a heading with the id that links use', () => {
        const wrapper = mount(Example, { global, props: { title: 'Sort & filter: rows' } })
        expect(wrapper.get('h2').attributes('id')).toBe('sort-filter-rows')
    })

    it('has no empty heading without a title', () => {
        const wrapper = mount(Example, { global })
        expect(wrapper.find('h1, h2, h3, h4, h5, h6, [id=""]').exists()).toBe(false)
    })
})
