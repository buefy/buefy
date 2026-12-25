import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BSidebar from '@components/sidebar/Sidebar.vue'

let wrapper: VueWrapper<InstanceType<typeof BSidebar>>

describe('BSidebar', () => {
    beforeEach(() => {
        wrapper = shallowMount(BSidebar, {
            slots: {
                default: '<div class="content"></div>',
            },
        })
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BSidebar')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    describe('open', () => {
        beforeEach(() => {
            wrapper.setProps({ modelValue: true })
        })

        it('is called', () => {
            expect(wrapper.vm).toBeTruthy()
            expect(wrapper.vm.$options.name).toBe('BSidebar')
        })

        it('render correctly', () => {
            expect(wrapper.html()).toMatchSnapshot()
        })

        it('changes isOpen when open prop is modified', async () => {
            await wrapper.setProps({ modelValue: false })
            expect(wrapper.vm.isOpen).toBeFalsy()
            expect(wrapper.vm.transitionName).toBe('slide-prev')
            await wrapper.setProps({ modelValue: true })
            expect(wrapper.vm.isOpen).toBeTruthy()
            expect(wrapper.vm.transitionName).toBe('slide-next')
        })

        it('close on cancel', async () => {
            await wrapper.setProps({ canCancel: true })
            wrapper.vm.isOpen = true
            wrapper.vm.close = vi.fn(() => wrapper.vm.close)
            wrapper.vm.cancel('outside')

            await wrapper.setProps({ canCancel: false })
            wrapper.vm.cancel('outside')

            expect(wrapper.vm.close).toHaveBeenCalledTimes(1)
        })

        it('close on escape', async () => {
            await wrapper.setProps({ modelValue: true })
            wrapper.vm.cancel = vi.fn(() => wrapper.vm.cancel)
            const event = new KeyboardEvent('keyup', { key: 'Escape' })
            wrapper.vm.keyPress({})
            wrapper.vm.keyPress(event)

            await wrapper.setProps({ position: 'static' })
            wrapper.vm.keyPress(event)

            expect(wrapper.vm.cancel).toHaveBeenCalledTimes(1)
        })

        it('emit events on close', () => {
            wrapper.vm.close()
            expect(wrapper.emitted().close).toBeTruthy()
            expect(wrapper.emitted()['update:modelValue']).toBeTruthy()
        })
    })

    const component = document.createElement('div')
    describe('with a container', () => {
        beforeEach(() => {
            component.appendChild = vi.fn()
            wrapper = shallowMount(BSidebar, {
                props: {
                    container: component,
                },
                attachTo: document.body,
            })
        })

        it('Is called', () => {
            expect(wrapper.vm).toBeTruthy()
            expect(wrapper.vm.$options.name).toBe('BSidebar')
        })
    })

    it('reset events before destroy', () => {
        document.removeEventListener = vi.fn()

        wrapper.unmount()

        expect(document.removeEventListener).toBeCalledWith('click', expect.any(Function))
        expect(document.removeEventListener).toBeCalledWith('keyup', expect.any(Function))
    })
})

// Regression for #4404: leaving or re-entering the sidebar dropped the pending
// expand timer without clearing it
describe('BSidebar hover delay', () => {
    beforeEach(() => {
        vi.useFakeTimers()
    })
    afterEach(() => {
        vi.useRealTimers()
    })

    it('clears the expand timer when the pointer leaves', () => {
        const sidebar = shallowMount(BSidebar, { props: { delay: 500 } })

        sidebar.vm.onHover()
        sidebar.vm.onHoverLeave()
        expect(vi.getTimerCount()).toBe(0)
        sidebar.unmount()
    })

    it('restarts the expand timer when the pointer re-enters', () => {
        const sidebar = shallowMount(BSidebar, { props: { delay: 500 } })

        sidebar.vm.onHover()
        vi.advanceTimersByTime(300)
        sidebar.vm.onHover()
        expect(vi.getTimerCount()).toBe(1)
        vi.advanceTimersByTime(300)
        expect(sidebar.vm.isDelayOver).toBe(false)
        vi.advanceTimersByTime(200)
        expect(sidebar.vm.isDelayOver).toBe(true)
        sidebar.unmount()
    })
})

describe('BSidebar scroll lock', () => {
    afterEach(() => {
        document.documentElement.className = ''
    })

    // Regression for #4403: unmounting a closed overlay sidebar removed a scroll
    // lock it never applied
    it('keeps is-clipped when a closed overlay sidebar unmounts under an open one', () => {
        const open = shallowMount(BSidebar, {
            props: { modelValue: true, overlay: true, scroll: 'clip' },
        })
        expect(document.documentElement.classList.contains('is-clipped')).toBe(true)

        shallowMount(BSidebar, {
            props: { modelValue: false, overlay: true, scroll: 'clip' },
        }).unmount()
        expect(document.documentElement.classList.contains('is-clipped')).toBe(true)

        open.unmount()
        expect(document.documentElement.classList.contains('is-clipped')).toBe(false)
    })

    it('closes with a click outside when it is open from the start', async () => {
        vi.useFakeTimers()
        const wrapper = mount(BSidebar, { props: { modelValue: true } })
        // the click that rendered the sidebar arrives at the document afterwards
        document.body.click()
        expect(wrapper.emitted('close')).toBeUndefined()
        vi.runAllTimers()
        document.body.click()
        expect(wrapper.emitted('close')).toHaveLength(1)
        wrapper.unmount()
        vi.useRealTimers()
    })
})
