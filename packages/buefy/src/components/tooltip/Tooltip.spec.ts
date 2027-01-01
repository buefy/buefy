import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MockInstance } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BTooltip from '@components/tooltip/Tooltip.vue'

let wrapper: VueWrapper<InstanceType<typeof BTooltip>>

describe('BTooltip', () => {
    let spyOnOnHover: MockInstance
    let spyOnOnContextMenu: MockInstance
    let spyOnOnFocus: MockInstance
    let spyOnOpen: MockInstance
    let spyOnUpdateAppendToBody: MockInstance

    beforeEach(() => {
        // spies on methods before mounting the component
        // because wrapper.vm does not allow spies
        spyOnOnHover = vi.spyOn(BTooltip.methods!, 'onHover')
        spyOnOnContextMenu = vi.spyOn(BTooltip.methods!, 'onContextMenu')
        spyOnOnFocus = vi.spyOn(BTooltip.methods!, 'onFocus')
        spyOnOpen = vi.spyOn(BTooltip.methods!, 'open')
        spyOnUpdateAppendToBody = vi.spyOn(BTooltip.methods!, 'updateAppendToBody')
        wrapper = shallowMount(BTooltip)
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BTooltip')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('tests isActive watch', async () => {
        await wrapper.setProps({ appendToBody: true })
        spyOnUpdateAppendToBody.mockClear()
        await wrapper.setData({ isActive: true })
        expect(spyOnUpdateAppendToBody).toHaveBeenCalled()
        expect(wrapper.emitted().open).toBeTruthy()
    })

    it('tests onHover method', async () => {
        await wrapper.setProps({ triggers: ['hover'] })
        wrapper.vm.onHover()
        expect(spyOnOnHover).toHaveBeenCalled()
        expect(spyOnOpen).toHaveBeenCalled()
    })

    it('tests onContextMenu method', async () => {
        await wrapper.setProps({ triggers: ['contextmenu'] })
        wrapper.vm.onContextMenu({ preventDefault: vi.fn() })
        expect(spyOnOnContextMenu).toHaveBeenCalled()
        expect(spyOnOpen).toHaveBeenCalled()
    })

    it('tests onFocus method', async () => {
        await wrapper.setProps({ triggers: ['focus'] })
        wrapper.vm.onFocus()
        expect(spyOnOnFocus).toHaveBeenCalled()
        expect(spyOnOpen).toHaveBeenCalled()
    })

    it('handles appendToBody prop changes', async () => {
        const bodyWrapper = mount(BTooltip, {
            props: { label: 'Tooltip text', appendToBody: false },
            slots: { default: '<button>Trigger</button>' },
            attachTo: document.body,
        })
        expect(bodyWrapper.vm.$data._bodyEl).toBeUndefined()

        await bodyWrapper.setProps({ appendToBody: true })
        expect(bodyWrapper.vm.$data._bodyEl).toBeDefined()

        bodyWrapper.unmount()
    })

    it('handles appendToBody switching back and forth', async () => {
        const bodyWrapper = mount(BTooltip, {
            props: { label: 'Tooltip text', appendToBody: false, triggers: ['hover'] },
            slots: { default: '<button>Trigger</button>' },
            attachTo: document.body,
        })
        await bodyWrapper.setProps({ appendToBody: true })
        expect(bodyWrapper.vm.$data._bodyEl).toBeDefined()

        // Opening the tooltip after appendToBody was toggled on used to throw
        // "undefined is not an object (evaluating 'this.$data._bodyEl.children')"
        expect(() => bodyWrapper.vm.onHover()).not.toThrow()
        await bodyWrapper.vm.$nextTick()
        expect(bodyWrapper.vm.isActive).toBe(true)

        await bodyWrapper.setProps({ appendToBody: false })
        expect(bodyWrapper.vm.$data._bodyEl).toBeUndefined()

        bodyWrapper.unmount()
    })
})

describe('BTooltip timers (#4404)', () => {
    it('replaces a pending delayed open', () => {
        vi.useFakeTimers()
        try {
            const tooltip = shallowMount(BTooltip, { props: { label: 'tip', delay: 500 } })
            tooltip.vm.open()
            tooltip.vm.open()

            expect(vi.getTimerCount()).toBe(1)
            tooltip.unmount()
        } finally {
            vi.useRealTimers()
        }
    })

    it('does not open after being unmounted right after a click', async () => {
        vi.useFakeTimers()
        try {
            const errorHandler = vi.fn()
            const tooltip = shallowMount(BTooltip, {
                props: { label: 'tip', position: 'is-auto', triggers: ['click'] },
                global: { config: { errorHandler } },
            })
            tooltip.vm.onClick()
            tooltip.unmount()
            await Promise.resolve()
            await Promise.resolve()

            expect(vi.getTimerCount()).toBe(0)
            vi.runAllTimers()
            expect(errorHandler).not.toHaveBeenCalled()
        } finally {
            vi.useRealTimers()
        }
    })
})

// Regressions for #3972: tooltips appended to the body kept the place their trigger
// had before a container was scrolled, and those out of view made the page taller
describe('BTooltip appended to the body in a scrolling container', () => {
    let notify: (isIntersecting: boolean) => void
    const observe = vi.fn()
    const disconnect = vi.fn()
    let top = 100
    let container: HTMLElement
    let wrapper: VueWrapper<InstanceType<typeof BTooltip>>

    const mountTooltip = (props: Record<string, unknown> = {}) => {
        wrapper = shallowMount(BTooltip, {
            attachTo: container,
            props: { label: 'Tip', appendToBody: true, always: true, ...props },
        })
        const trigger = wrapper.find('.tooltip-trigger').element
        trigger.getBoundingClientRect = () => ({ top, left: 20 }) as DOMRect
        wrapper.vm.updateAppendToBody()
        return wrapper.vm.$data._bodyEl!
    }

    beforeEach(() => {
        top = 100
        vi.stubGlobal(
            'IntersectionObserver',
            class {
                constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
                    notify = (isIntersecting) => callback([{ isIntersecting }])
                }
                observe = observe
                disconnect = disconnect
            },
        )
        container = document.createElement('div')
        document.body.appendChild(container)
    })

    afterEach(() => {
        wrapper.unmount()
        container.remove()
        vi.unstubAllGlobals()
        vi.clearAllMocks()
    })

    it('is hidden while its trigger is scrolled out of view', () => {
        const bodyEl = mountTooltip()
        expect(observe).toHaveBeenCalledWith(wrapper.find('.tooltip-trigger').element)

        notify(false)
        expect(bodyEl.style.display).toBe('none')

        top = 60
        notify(true)
        expect(bodyEl.style.display).toBe('')
        expect(bodyEl.style.top).toBe('60px')
    })

    it('follows its trigger when the container scrolls', () => {
        const bodyEl = mountTooltip()
        expect(bodyEl.style.top).toBe('100px')

        top = 40
        container.dispatchEvent(new Event('scroll'))
        expect(bodyEl.style.top).toBe('40px')
    })

    it('ignores scrolling elsewhere, and while it is closed', async () => {
        const bodyEl = mountTooltip()
        const other = document.body.appendChild(document.createElement('div'))
        top = 40
        other.dispatchEvent(new Event('scroll'))
        other.remove()
        expect(bodyEl.style.top).toBe('100px')

        await wrapper.setProps({ always: false })
        expect(bodyEl.style.top).toBe('40px')
        expect(bodyEl.style.zIndex).toBe('-1')
        top = 20
        container.dispatchEvent(new Event('scroll'))
        expect(bodyEl.style.top).toBe('40px')
    })

    it('stops observing when append-to-body is turned off', async () => {
        const remove = vi.spyOn(window, 'removeEventListener')
        mountTooltip()
        await wrapper.setProps({ appendToBody: false })

        expect(disconnect).toHaveBeenCalledTimes(1)
        expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function), true)
        remove.mockRestore()
    })
})

describe('BTooltip closing', () => {
    beforeEach(() => {
        vi.useFakeTimers()
    })
    afterEach(() => {
        vi.useRealTimers()
    })

    const mountTooltip = (props: object) =>
        shallowMount(BTooltip, { props: { label: 'tip', ...props } })

    it('closes immediately when closeDelay is explicitly zero', async () => {
        const wrapper = mountTooltip({ closeDelay: 0 })
        const trigger = wrapper.get('.tooltip-trigger')
        await trigger.trigger('mouseenter')
        expect(wrapper.vm.isActive).toBe(true)
        await trigger.trigger('mouseleave')
        expect(wrapper.vm.isActive).toBe(false)
        wrapper.unmount()
    })

    it('allows the pointer to cross the gap to the text and back', async () => {
        const wrapper = mountTooltip({})
        const trigger = wrapper.get('.tooltip-trigger')
        const content = wrapper.get('.tooltip-content')
        await trigger.trigger('mouseenter')
        await trigger.trigger('mouseleave')
        vi.advanceTimersByTime(50)
        await content.trigger('mouseenter')
        vi.runAllTimers()
        expect(wrapper.vm.isActive).toBe(true)
        await content.trigger('mouseleave')
        await trigger.trigger('mouseenter')
        vi.runAllTimers()
        expect(wrapper.vm.isActive).toBe(true)
        await trigger.trigger('mouseleave')
        vi.runAllTimers()
        expect(wrapper.vm.isActive).toBe(false)
        wrapper.unmount()
    })

    it('stays open when the pointer comes back before the close delay ends', async () => {
        const wrapper = mountTooltip({ closeDelay: 100 })
        const trigger = wrapper.get('.tooltip-trigger')
        await trigger.trigger('mouseenter')
        await trigger.trigger('mouseleave')
        vi.advanceTimersByTime(50)
        await trigger.trigger('mouseenter')
        vi.advanceTimersByTime(1000)
        expect(wrapper.vm.isActive).toBe(true)
        await trigger.trigger('mouseleave')
        vi.advanceTimersByTime(100)
        expect(wrapper.vm.isActive).toBe(false)
    })

    it.each([0, 100])(
        'does not open when the pointer leaves, without auto-close and a close delay of %i',
        async (closeDelay) => {
            const wrapper = mountTooltip({ autoClose: false, triggers: ['click'], closeDelay })
            const trigger = wrapper.get('.tooltip-trigger')
            await trigger.trigger('mouseenter')
            await trigger.trigger('mouseleave')
            vi.runAllTimers()
            await wrapper.vm.$nextTick()
            expect(wrapper.emitted('open')).toBeUndefined()
            await trigger.trigger('click')
            vi.runAllTimers()
            await trigger.trigger('mouseleave')
            vi.runAllTimers()
            expect(wrapper.vm.isActive).toBe(true)
        },
    )

    it.each(['mouseenter', 'focus'])(
        'stays open on %s before the close delay ends, when a click opened it',
        async (event) => {
            const wrapper = mountTooltip({ triggers: ['click'], closeDelay: 100 })
            const trigger = wrapper.get('.tooltip-trigger')
            await trigger.trigger(event)
            vi.runAllTimers()
            expect(wrapper.vm.isActive).toBe(false)
            await trigger.trigger('click')
            vi.runAllTimers()
            await trigger.trigger('mouseleave')
            await trigger.trigger(event)
            vi.runAllTimers()
            expect(wrapper.vm.isActive).toBe(true)
        },
    )

    it.each([true, false, ['escape']])(
        'does not open after the pointer left within the delay (auto-close: %s)',
        async (autoClose) => {
            const wrapper = mountTooltip({ autoClose, delay: 100 })
            const trigger = wrapper.get('.tooltip-trigger')
            await trigger.trigger('mouseenter')
            await trigger.trigger('mouseleave')
            vi.runAllTimers()
            expect(wrapper.vm.isActive).toBe(false)
        },
    )
})
