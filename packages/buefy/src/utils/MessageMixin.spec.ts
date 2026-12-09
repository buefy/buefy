import { defineComponent } from 'vue'
import { shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import MessageMixin from '@utils/MessageMixin'

const component = defineComponent({
    mixins: [MessageMixin],
    template: '<div class="b-component"></div>',
})

describe('MessageMixin', () => {
    HTMLElement.prototype.insertAdjacentElement = vi.fn()

    let wrapper: VueWrapper<InstanceType<typeof component>>

    beforeEach(() => {
        wrapper = shallowMount(component, {
            attachTo: document.body,
        })
    })

    it('is active', () => {
        expect(wrapper.vm.isActive).toBeTruthy()
    })

    it('should set isActive when active is set', async () => {
        await wrapper.setProps({ modelValue: false })
        expect(wrapper.vm.isActive).toBeFalsy()
    })

    it('should return correct icon depending on type', async () => {
        const expected = {
            'is-info': 'information',
            'is-success': 'check-circle',
            'is-warning': 'alert',
            'is-danger': 'alert-circle',
            other: null,
        }
        for (const [key, value] of Object.entries(expected)) {
            await wrapper.setProps({ type: key })
            expect(wrapper.vm.computedIcon).toEqual(value)
        }
    })

    it('should reset isActive and emit close event on close', async () => {
        wrapper.vm.close()
        await wrapper.vm.$nextTick()
        expect(wrapper.vm.isActive).toBeFalsy()
        expect(wrapper.emitted().close).toBeTruthy()
    })
})

describe('MessageMixin progress timers', () => {
    function mountMessage(props: Record<string, unknown>, $buefy?: object) {
        return shallowMount(component, {
            // the progress interval only starts when the message becomes active
            props: { modelValue: false, ...props },
            global: $buefy ? { mocks: { $buefy } } : {},
        })
    }

    beforeEach(() => {
        vi.useFakeTimers()
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    // Regression for #4399: the interval id was stored in one shared
    // `$buefy.globalNoticeInterval`, so overlapping messages lost track of all but
    // the last interval, and nothing was cleared on unmount
    it('clears every timer on unmount, even when messages overlap', async () => {
        const shared$buefy = {}
        const first = mountMessage({ progressBar: true, duration: 3000 }, shared$buefy)
        const second = mountMessage({ progressBar: true, duration: 3000 }, shared$buefy)
        await first.setProps({ modelValue: true })
        await second.setProps({ modelValue: true })

        first.unmount()
        second.unmount()
        vi.advanceTimersByTime(200)

        expect(vi.getTimerCount()).toBe(0)
    })

    it('clears the auto-close timeout when activated after mount', async () => {
        const message = mountMessage({ autoClose: true, duration: 3000 }, {})
        // mounted() and the isActive watcher both schedule an auto-close timeout
        await message.setProps({ modelValue: true })
        message.unmount()
        vi.advanceTimersByTime(200)

        expect(vi.getTimerCount()).toBe(0)
    })

    it('stops counting down when the duration is not a whole number of seconds', async () => {
        const message = mountMessage({ progressBar: true, duration: 2500 }, {})
        await message.setProps({ modelValue: true })

        vi.advanceTimersByTime(10000)

        expect(vi.getTimerCount()).toBe(0)
        message.unmount()
    })

    it('stops the progress interval when deactivated via v-model', async () => {
        const message = mountMessage({ progressBar: true, duration: 5000 }, {})
        await message.setProps({ modelValue: true })
        await message.setProps({ modelValue: false })
        vi.advanceTimersByTime(200)

        expect(vi.getTimerCount()).toBe(0)
        message.unmount()
    })

    // Regression for #4415: only the isActive watcher started the countdown, so a
    // message open from the start never moved its progress bar
    it('counts down when the message is open at mount', () => {
        const message = mountMessage({ modelValue: true, progressBar: true, duration: 3000 })

        vi.advanceTimersByTime(1000)

        expect(message.vm.remainingTime).toBe(2)
        message.unmount()
    })

    // Regression for #4415: reaching 0 reset remainingTime to the full duration,
    // refilling the bar of a message that was still open
    it('keeps the bar empty after the countdown ends while still open', async () => {
        const message = mountMessage({ progressBar: true, duration: 2000 })
        await message.setProps({ modelValue: true })

        vi.advanceTimersByTime(10000)

        expect(message.vm.remainingTime).toBe(0)
        expect(vi.getTimerCount()).toBe(0)
        message.unmount()
    })

    it('starts from a full bar when reopened', async () => {
        const message = mountMessage({ progressBar: true, duration: 3000 })
        await message.setProps({ modelValue: true })
        vi.advanceTimersByTime(2000)
        await message.setProps({ modelValue: false })
        // reopen before the close reset has run
        await message.setProps({ modelValue: true })

        expect(message.vm.remainingTime).toBe(3)
        vi.advanceTimersByTime(1000)
        expect(message.vm.remainingTime).toBe(2)
        message.unmount()
    })

    it('does not need the global $buefy (e.g. app.use(Message) alone)', async () => {
        const errorHandler = vi.fn()
        const message = shallowMount(component, {
            props: { modelValue: false, progressBar: true, duration: 3000 },
            global: { config: { errorHandler } },
        })
        await message.setProps({ modelValue: true })

        expect(errorHandler).not.toHaveBeenCalled()
        message.unmount()
    })
})
