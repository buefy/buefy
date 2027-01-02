import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import BNotificationNotice from '@components/notification/NotificationNotice.vue'
import { NotificationProgrammatic } from '@components/notification'
import { part } from '../../../test-adapters/parts'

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

    // Regression for #4404: a displaced notice was only removed from the page,
    // and the empty .notices containers stayed behind
    it('closes the notice a queued one replaces, then removes the empty containers', () => {
        const onClose = vi.fn()
        new NotificationProgrammatic().open({ message: 'first', indefinite: true, onClose })
        const parent = document.querySelector('body > .notices.is-top')!

        const second = new NotificationProgrammatic().open({
            message: 'second',
            indefinite: true,
            queue: true,
        })
        expect(parent.childElementCount).toBe(1)
        expect(parent.textContent).toContain('second')
        expect(onClose).toHaveBeenCalledTimes(1)

        second.close()
        vi.advanceTimersByTime(150)
        expect(document.querySelectorAll('body > .notices')).toHaveLength(0)
    })

    // #4117: the notice listens to the inner notification's native click
    it('emits click once when the programmatic notification is clicked', () => {
        const onClick = vi.fn()
        new NotificationProgrammatic().open({ message: 'Hello', indefinite: true, onClick })
        const article = document.querySelector<HTMLElement>(`.notices ${part('notification')}`)!
        article.click()
        expect(onClick).toHaveBeenCalledTimes(1)
    })
})
