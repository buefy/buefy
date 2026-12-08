import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import BNotificationNotice from '@components/notification/NotificationNotice.vue'

describe('BNotificationNotice', () => {
    beforeEach(() => {
        vi.useFakeTimers()
    })

    afterEach(() => {
        vi.useRealTimers()
        document.body.innerHTML = ''
    })

    // #4399: pausing used to clear a shared global interval id, which could belong to
    // a different notice; it now stops only this notice's own progress countdown
    it('pauses its own progress countdown on hover', async () => {
        const wrapper = mount(BNotificationNotice, {
            attachTo: document.body,
            props: { message: 'Hello', duration: 5000, pauseOnHover: true, queue: false },
            attrs: { progressBar: true },
        })
        await vi.advanceTimersByTimeAsync(0)
        const notification = wrapper.findComponent({ ref: 'notification' })
        expect(notification.exists()).toBe(true)
        expect(notification.vm.progressInterval).toBeDefined()

        await notification.trigger('mouseenter')

        expect(notification.vm.progressInterval).toBeUndefined()
        const remaining = notification.vm.remainingTime
        vi.advanceTimersByTime(3000)
        expect(notification.vm.remainingTime).toBe(remaining)
        wrapper.unmount()
    })
})
