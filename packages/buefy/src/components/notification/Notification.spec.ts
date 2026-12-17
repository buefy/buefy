import { shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import BNotification from '@components/notification/Notification.vue'

let wrapper: VueWrapper<InstanceType<typeof BNotification>>

describe('BNotification', () => {
    beforeEach(() => {
        wrapper = shallowMount(BNotification)
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BNotification')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    // #4059: a light variant such as `is-danger is-light` lost its icon
    it.each([
        ['is-danger', 'alert-circle'],
        ['is-danger is-light', 'alert-circle'],
        ['is-success is-light', 'check-circle'],
        ['is-primary is-light', null],
    ])('picks the icon for type %s', (type, icon) => {
        wrapper = shallowMount(BNotification, { props: { type, hasIcon: true } })
        expect(wrapper.vm.computedIcon).toBe(icon)
    })
})
