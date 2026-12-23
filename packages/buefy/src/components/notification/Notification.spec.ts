import { shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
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

    // #4110 / #4117: the click listener reaches the root element directly,
    // so it fires once and receives the native event
    it('passes a click listener through to the root element', async () => {
        const onClick = vi.fn()
        wrapper = shallowMount(BNotification, {
            attrs: { onClick },
            props: { message: 'Notification' },
            global: { stubs: { transition: false } },
        })
        await wrapper.find('article').trigger('click')
        expect(onClick).toHaveBeenCalledTimes(1)
        expect(onClick.mock.calls[0][0]).toBeInstanceOf(MouseEvent)
    })

    // Under vue/compat, INSTANCE_LISTENERS defaults to true and strips event
    // listeners out of $attrs, so the click listener would be lost
    it('disables INSTANCE_LISTENERS compat so the click listener falls through', () => {
        expect(BNotification.compatConfig).toEqual({ INSTANCE_LISTENERS: false })
    })
})
