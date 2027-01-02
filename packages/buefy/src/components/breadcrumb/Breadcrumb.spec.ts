import { beforeEach, describe, expect, it } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BBreadcrumb from '@components/breadcrumb/Breadcrumb.vue'
import { stateClass } from '../../../test-adapters/parts'

describe('BBreadcrumb', () => {
    let wrapper: VueWrapper<InstanceType<typeof BBreadcrumb>>

    beforeEach(() => {
        wrapper = shallowMount(BBreadcrumb)
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BBreadcrumb')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('should set align to right', () => {
        wrapper = mount(BBreadcrumb, {
            props: {
                align: 'is-right',
            },
        })

        expect(wrapper.classes()).toContain(stateClass('breadcrumb', 'position:right'))
    })

    it('should set separator to arrow', () => {
        wrapper = mount(BBreadcrumb, {
            props: {
                separator: 'has-arrow-separator',
            },
        })

        expect(wrapper.classes()).toContain(stateClass('breadcrumb', 'separator:arrow'))
    })

    it('should set size to large', () => {
        wrapper = mount(BBreadcrumb, {
            props: {
                size: 'is-large',
            },
        })

        expect(wrapper.classes()).toContain(stateClass('breadcrumb', 'size:large'))
    })

    it('computes breadcrumbClasses correctly', () => {
        wrapper = mount(BBreadcrumb, {
            props: {
                align: 'is-left',
                separator: 'has-dot-separator',
                size: 'is-medium',
            },
        })

        expect(wrapper.classes()).toContain(stateClass('breadcrumb', 'position:left'))
        expect(wrapper.classes()).toContain(stateClass('breadcrumb', 'separator:dot'))
        expect(wrapper.classes()).toContain(stateClass('breadcrumb', 'size:medium'))
    })
})
