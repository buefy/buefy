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
})
