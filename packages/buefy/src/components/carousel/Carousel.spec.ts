import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { defineComponent } from 'vue'
import BCarousel from '@components/carousel/Carousel.vue'
import BCarouselItem from '@components/carousel/CarouselItem.vue'
import InjectedChildMixin, { Sorted } from '../../utils/InjectedChildMixin'
import { part } from '../../../test-adapters/parts'

type BCarouselInstance = InstanceType<typeof BCarousel>

let wrapper: VueWrapper<BCarouselInstance>

const mockCarouselItems = defineComponent({
    name: 'BCarouselItem',
    mixins: [InjectedChildMixin<typeof Sorted, BCarouselInstance>('carousel', Sorted)],
    computed: {
        isActive() {
            return this.parent.activeChild === this.index
        },
    },
    template: '<div></div>',
})

describe('BCarousel', () => {
    beforeEach(() => {
        wrapper = shallowMount(BCarousel, {
            props: {
                autoplay: false,
                repeat: false,
            },
            slots: {
                default: ['<b-carousel-item/>', '<b-carousel-item/>'],
            },
            global: {
                stubs: { 'b-carousel-item': mockCarouselItems },
            },
        })
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    it('names its arrows', () => {
        const arrows = mount(BCarousel).findAll(`${part('carousel.arrows')} > [role="button"]`)
        expect(arrows.map((arrow) => arrow.attributes('aria-label'))).toEqual([
            'Previous slide',
            'Next slide',
        ])
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BCarousel')
    })

    describe('with the keyboard', () => {
        const mountCarousel = (props = {}, slots = {}) =>
            mount(BCarousel, {
                props: {
                    autoplay: false,
                    repeat: false,
                    ariaPreviousLabel: 'Previous',
                    ariaNextLabel: 'Next',
                    ...props,
                },
                slots: { default: '<BCarouselItem /><BCarouselItem /><BCarouselItem />', ...slots },
                global: { components: { BCarouselItem } },
                attachTo: document.body,
            })

        it.each(['Enter', ' '])('moves with the arrows and the key "%s"', async (key) => {
            const carousel = mountCarousel()
            const previous = carousel.get('[role="button"][aria-label="Previous"]')
            const next = carousel.get('[role="button"][aria-label="Next"]')
            expect(next.attributes('tabindex')).toBe('0')

            await next.trigger('keydown', { key })
            expect(carousel.vm.activeChild).toBe(1)
            await next.trigger('keydown', { key, repeat: true })
            expect(carousel.vm.activeChild).toBe(1)
            await previous.trigger('keydown', { key })
            expect(carousel.vm.activeChild).toBe(0)
            carousel.unmount()
        })

        it('focuses the other arrow when the used one disappears', async () => {
            const carousel = mountCarousel()
            const previous = carousel.get('[aria-label="Previous"]')
            const next = carousel.get<HTMLElement>('[aria-label="Next"]')
            next.element.focus()

            await next.trigger('keydown', { key: 'Enter' })
            expect(document.activeElement).toBe(next.element)
            await next.trigger('keydown', { key: 'Enter' })
            await flushPromises()
            expect(document.activeElement).toBe(previous.element)
            carousel.unmount()
        })

        it('focuses the other arrow when v-model hides the focused one', async () => {
            const carousel = mountCarousel()
            carousel.get<HTMLElement>('[aria-label="Next"]').element.focus()
            const previous = carousel.get<HTMLElement>('[aria-label="Previous"]').element
            const focus = vi.spyOn(previous, 'focus')
            await carousel.setProps({ modelValue: 2 })
            await flushPromises()
            expect(document.activeElement).toBe(previous)
            // must not scroll back to the carousel
            expect(focus).toHaveBeenCalledWith({ preventScroll: true })
            carousel.unmount()
        })

        it('leaves the focus alone when no arrow has it', async () => {
            const carousel = mountCarousel()
            await carousel.setProps({ modelValue: 2 })
            await flushPromises()
            expect(document.activeElement).toBe(document.body)
            carousel.unmount()
        })

        it.each(['click', 'hover'] as const)(
            'moves with the indicators when indicator-mode is %s',
            async (indicatorMode) => {
                const carousel = mountCarousel({ indicatorMode })
                await carousel.vm.$nextTick()
                const indicators = carousel.findAll(part('carousel.indicator'))
                const current = () => indicators.map((item) => item.attributes('aria-current'))
                expect(indicators.map((item) => item.attributes('aria-label'))).toEqual([
                    '1',
                    '2',
                    '3',
                ])
                expect(current()).toEqual(['true', undefined, undefined])

                await indicators[2].trigger('keydown', { key: 'Enter' })
                expect(carousel.vm.activeChild).toBe(2)
                expect(current()).toEqual([undefined, undefined, 'true'])
                carousel.unmount()
            },
        )

        it('keeps the names of custom indicators', async () => {
            const carousel = mountCarousel({}, { indicators: '<img alt="A boat">' })
            await carousel.vm.$nextTick()
            expect(
                carousel.get(part('carousel.indicator')).attributes('aria-label'),
            ).toBeUndefined()
            carousel.unmount()
        })
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('reacts when value changes', async () => {
        let value = 1
        await wrapper.setProps({ modelValue: value })
        expect(wrapper.vm.activeChild).toBe(value)

        value = 3
        await wrapper.setProps({ modelValue: value })
        expect(wrapper.vm.activeChild).toBe(1)

        value = 0
        await wrapper.setProps({ modelValue: value })
        expect(wrapper.vm.activeChild).toBe(value)
    })

    it('reacts when autoplay changes', async () => {
        wrapper.vm.startTimer = vi.fn(wrapper.vm.startTimer)
        wrapper.vm.pauseTimer = vi.fn(wrapper.vm.pauseTimer)
        wrapper.vm.next = vi.fn(wrapper.vm.next)

        let autoplay = true
        await wrapper.setProps({ autoplay })

        expect(wrapper.vm.autoplay).toBe(autoplay)
        expect(wrapper.vm.startTimer).toHaveBeenCalled()

        autoplay = false
        await wrapper.setProps({ autoplay })

        expect(wrapper.vm.autoplay).toBe(autoplay)
        expect(wrapper.vm.pauseTimer).toHaveBeenCalled()
    })

    it('returns item classes accordingly', async () => {
        const indicatorBackground = true
        const indicatorCustom = true
        const indicatorInside = true
        const indicatorCustomSize = 'is-small'
        const indicatorPosition = 'is-bottom'
        await wrapper.setProps({
            indicatorBackground,
            indicatorCustom,
            indicatorInside,
            indicatorCustomSize,
            indicatorPosition,
        })
        expect(wrapper.vm.indicatorClasses).toEqual([
            {
                'has-background': indicatorBackground,
                'has-custom': indicatorCustom,
                'is-inside': indicatorInside,
            },
            indicatorCustom && indicatorCustomSize,
            indicatorInside && indicatorPosition,
        ])
    })

    it('manage next and previous accordingly', async () => {
        wrapper.vm.startTimer = vi.fn(() => wrapper.vm.startTimer)
        wrapper.vm.pauseTimer = vi.fn(() => wrapper.vm.pauseTimer)

        const first = 0
        const last = 1
        let repeat = false
        await wrapper.setProps({ modelValue: last, repeat })

        wrapper.vm.prev()
        expect(wrapper.vm.activeChild).toBe(first)
        wrapper.vm.prev()
        expect(wrapper.vm.activeChild).toBe(first) // Wont go below 0 without repeat prop
        repeat = true
        await wrapper.setProps({ repeat })
        wrapper.vm.prev()
        expect(wrapper.vm.activeChild).toBe(last) // Will be set to the last value using repeat
        expect(wrapper.vm.startTimer).toHaveBeenCalled()

        wrapper.vm.next()
        expect(wrapper.vm.activeChild).toBe(first) // Navigate to the first value with repeat
        wrapper.vm.next()
        expect(wrapper.vm.activeChild).toBe(last)
        repeat = false
        await wrapper.setProps({ repeat })
        wrapper.vm.next()
        expect(wrapper.vm.activeChild).toBe(last) // Wont go above last when not using repeat
    })

    it('manage interaction with indicators', async () => {
        const indicator = wrapper.find(part('carousel.indicator'))

        const first = 0
        const last = 1
        await wrapper.setProps({ modelValue: last })

        await indicator.trigger('mouseover') // no change since indicatorMode is 'click'
        expect(wrapper.vm.activeChild).toBe(last)

        await indicator.trigger('click')
        expect(wrapper.vm.activeChild).toBe(first)
    })

    it('autoplays', async () => {
        vi.useFakeTimers()
        await wrapper.setProps({ autoplay: true, pauseHover: false, repeat: false })

        expect(wrapper.vm.activeChild).toBe(0)

        vi.runOnlyPendingTimers()
        await wrapper.vm.$nextTick()
        expect(wrapper.vm.activeChild).toBe(1)

        vi.runOnlyPendingTimers()
        await wrapper.vm.$nextTick()
        expect(wrapper.vm.activeChild).toBe(1)

        await wrapper.setProps({ repeat: true })

        await wrapper.vm.$nextTick()
        vi.runOnlyPendingTimers()
        await wrapper.vm.$nextTick()
        expect(wrapper.vm.activeChild).toBe(0)
    })

    describe('with the focus of the keyboard', () => {
        const mountPlaying = (props = {}) =>
            mount(
                defineComponent({
                    components: { BCarousel, BCarouselItem },
                    setup: () => ({ props }),
                    template: `<BCarousel v-bind="props" :interval="1000">
                        <BCarouselItem>One</BCarouselItem>
                        <BCarouselItem>Two</BCarouselItem>
                        <BCarouselItem>Three</BCarouselItem>
                    </BCarousel>`,
                }),
                { attachTo: document.body },
            )

        beforeEach(() => {
            vi.useFakeTimers()
        })
        afterEach(() => {
            vi.useRealTimers()
        })

        it('pauses until the focus leaves', async () => {
            const root = mountPlaying()
            const { vm } = root.findComponent(BCarousel)
            const next = root.find<HTMLElement>(part('carousel.arrow', 'direction:next'))
            next.element.focus()
            vi.advanceTimersByTime(5000)
            expect(vm.activeChild).toBe(0)

            // using an arrow doesn't start it again
            await next.trigger('keydown', { key: 'Enter' })
            root.find<HTMLElement>(part('carousel.indicator')).element.focus()
            vi.advanceTimersByTime(5000)
            expect(vm.activeChild).toBe(1)
            expect(vm.isPause).toBe(true)
            ;(document.activeElement as HTMLElement).blur()
            vi.advanceTimersByTime(1000)
            expect(vm.activeChild).toBe(2)
            root.unmount()
        })

        it('goes on without pause-hover', () => {
            const root = mountPlaying({ pauseHover: false })
            root.find<HTMLElement>(part('carousel.arrow', 'direction:next')).element.focus()
            vi.advanceTimersByTime(1000)
            expect(root.findComponent(BCarousel).vm.activeChild).toBe(1)
            root.unmount()
        })

        // browsers fire it when they remove the element with the focus
        it('does not start again when it is unmounted', () => {
            const root = mountPlaying()
            const { vm } = root.findComponent(BCarousel)
            const { element } = root.find(part('carousel'))
            root.find<HTMLElement>(part('carousel.arrow', 'direction:next')).element.focus()
            root.unmount()
            element.dispatchEvent(new FocusEvent('focusout'))
            expect(vm.timer).toBeUndefined()
        })
    })

    it('pauses on hover', async () => {
        vi.useFakeTimers()
        await wrapper.setProps({ autoplay: true, pauseHover: true, repeat: true })

        vi.runOnlyPendingTimers()
        await wrapper.vm.$nextTick()

        expect(wrapper.vm.activeChild).toBe(1)

        vi.runOnlyPendingTimers()
        await wrapper.vm.$nextTick()

        expect(wrapper.vm.activeChild).toBe(0)

        await wrapper.find(part('carousel')).trigger('mouseenter')

        vi.runOnlyPendingTimers()
        await wrapper.vm.$nextTick()

        expect(wrapper.vm.activeChild).toBe(0)

        await wrapper.find(part('carousel')).trigger('mouseleave')
        expect(wrapper.vm.activeChild).toBe(0)

        vi.runOnlyPendingTimers()
        await wrapper.vm.$nextTick()

        expect(wrapper.vm.activeChild).toBe(1)
    })

    // browsers send a `mouseenter` for a tap, but the `mouseleave` only comes with a tap elsewhere
    it.each([
        ['stays paused after a click with the mouse', 'mouse', 1],
        ['plays on after a tap', 'touch', 0],
    ])('%s', async (_, pointerType, expected) => {
        vi.useFakeTimers()
        await wrapper.setProps({ autoplay: true, pauseHover: true, repeat: true })
        const carousel = wrapper.find(part('carousel'))
        await carousel.trigger('pointerenter', { pointerType })
        if (pointerType === 'touch') await carousel.trigger('pointerleave', { pointerType })
        await carousel.trigger('mouseenter')
        await wrapper.findAll(part('carousel.indicator'))[1].trigger('click')
        expect(wrapper.vm.activeChild).toBe(1)

        vi.runOnlyPendingTimers()
        expect(wrapper.vm.activeChild).toBe(expected)
    })

    it('drags correctly on mobile', async () => {
        const first = 0
        const last = 1
        await wrapper.setProps({ modelValue: first })
        wrapper.vm.startTimer = vi.fn(() => wrapper.vm.startTimer)
        wrapper.vm.pauseTimer = vi.fn(() => wrapper.vm.pauseTimer)

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const event: any = {
            target: {
                draggable: true,
            },
            touches: true,
            changedTouches: [
                {
                    pageX: 50,
                },
            ],
        } // predents to be a TouchEvent

        // Dragging enough to go to next slide
        await wrapper.vm.$nextTick()
        wrapper.vm.dragStart(event)
        expect(wrapper.vm.pauseTimer).toHaveBeenCalled()
        await wrapper.vm.$nextTick()
        event.changedTouches[0].pageX = 0
        wrapper.vm.dragEnd(event)
        expect(wrapper.vm.activeChild).toBe(last)

        // Dragging enough to go to previous slide
        await wrapper.vm.$nextTick()
        wrapper.vm.dragStart(event)
        expect(wrapper.vm.pauseTimer).toHaveBeenCalled()
        await wrapper.vm.$nextTick()
        event.changedTouches[0].pageX = 50
        wrapper.vm.dragEnd(event)
        expect(wrapper.vm.activeChild).toBe(first)
        expect(wrapper.vm.startTimer).toHaveBeenCalled()
    })

    it('drags correctly on desktop', async () => {
        const first = 0
        const last = 1
        await wrapper.setProps({ modelValue: first })

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const event: any = {
            target: {
                draggable: true,
                click: vi.fn(),
            },
            pageX: 50,
            preventDefault: vi.fn(),
        } // pretends to be a MouseEvent

        // Dragging enough to go to next slide
        await wrapper.vm.$nextTick()
        wrapper.vm.dragStart(event)
        expect(event.preventDefault).toHaveBeenCalled()
        await wrapper.vm.$nextTick()
        event.pageX = 0
        wrapper.vm.dragEnd(event)
        expect(wrapper.vm.activeChild).toBe(last)

        // Dragging enough to go to previous slide
        await wrapper.vm.$nextTick()
        wrapper.vm.dragStart(event)
        expect(event.preventDefault).toHaveBeenCalled()
        await wrapper.vm.$nextTick()
        event.pageX = 50
        wrapper.vm.dragEnd(event)
        expect(wrapper.vm.activeChild).toBe(first)

        // Considering a tiny slide for a click: the browser sends its
        // own click after mouseup, so dragEnd must not synthesize one
        // or emit on the item, or the item listener fires three times
        // (#4671). Only the carousel's own click is emitted.
        await wrapper.vm.$nextTick()
        wrapper.vm.dragStart(event)
        expect(event.preventDefault).toHaveBeenCalled()
        await wrapper.vm.$nextTick()
        event.pageX = 55
        wrapper.vm.dragEnd(event)
        expect(wrapper.vm.activeChild).toBe(first)
        expect(event.target.click).not.toHaveBeenCalled()
        expect(wrapper.emitted().click).toHaveLength(1)
    })

    it('sends exactly one click for a tiny touch slide', async () => {
        await wrapper.setProps({ modelValue: 0 })

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const event: any = {
            target: {
                draggable: true,
                click: vi.fn(),
            },
            touches: true,
            changedTouches: [{ pageX: 50 }],
            preventDefault: vi.fn(),
        } // pretends to be a TouchEvent

        wrapper.vm.dragStart(event)
        event.changedTouches[0].pageX = 55
        wrapper.vm.dragEnd(event)

        expect(wrapper.vm.activeChild).toBe(0)
        // the compatibility click is suppressed and replaced by one
        // synthesized click that bubbles to the item (#4671)
        expect(event.preventDefault).toHaveBeenCalled()
        expect(event.target.click).toHaveBeenCalledTimes(1)
        expect(wrapper.emitted().click).toHaveLength(1)
    })

    it('destroys correctly', async () => {
        await wrapper.setProps({ autoplay: true })
        await wrapper.vm.$nextTick()
        expect(wrapper.vm.timer).toBeTruthy()
        wrapper.unmount()
        expect(wrapper.vm.timer).toBeFalsy()
    })

    it('reset timer before destroy', () => {
        wrapper.vm.pauseTimer = vi.fn(() => wrapper.vm.pauseTimer)

        wrapper.unmount()

        expect(wrapper.vm.pauseTimer).toHaveBeenCalled()
    })

    it('preserves DOM order when an item is inserted via splice (v-for)', async () => {
        const WrapperComp = defineComponent({
            components: { BCarousel, BCarouselItem },
            data() {
                return { slides: ['slide0', 'slide2'] }
            },
            template: `
                <BCarousel :autoplay="false">
                    <BCarouselItem v-for="s in slides" :key="s" :value="s" />
                </BCarousel>`,
        })

        const root = mount(WrapperComp)
        const carouselVm = root.findComponent(BCarousel).vm

        expect(carouselVm.sortedItems.map((i) => i.uniqueValue)).toEqual(['slide0', 'slide2'])

        await root.setData({ slides: ['slide0', 'slide1', 'slide2'] })

        expect(carouselVm.sortedItems.map((i) => i.uniqueValue)).toEqual([
            'slide0',
            'slide1',
            'slide2',
        ])
    })

    describe('without items', () => {
        const mountWithItems = (items: number[], value = 0, repeat = true) =>
            mount(
                defineComponent({
                    components: { BCarousel, BCarouselItem },
                    data: () => ({ items, value, repeat }),
                    template: `
                        <BCarousel v-model="value" :interval="1000" :repeat="repeat">
                            <BCarouselItem v-for="item in items" :key="item">{{ item }}</BCarouselItem>
                        </BCarousel>`,
                }),
            )

        it('should show the first item when items arrive after the interval', async () => {
            vi.useFakeTimers()
            const root = mountWithItems([])
            vi.advanceTimersByTime(3000)
            await root.vm.$nextTick()
            expect(root.vm.value).toBe(0)

            await root.setData({ items: [1, 2] })
            expect(root.findComponent(BCarousel).vm.activeChild).toBe(0)
            vi.advanceTimersByTime(1000)
            await root.vm.$nextTick()
            expect(root.vm.value).toBe(1)
        })

        it('should play items that arrive after the interval without repeat', async () => {
            vi.useFakeTimers()
            const root = mountWithItems([], 0, false)
            vi.advanceTimersByTime(3000)
            await root.setData({ items: [1, 2] })

            vi.advanceTimersByTime(1000)
            await root.vm.$nextTick()
            expect(root.vm.value).toBe(1)

            // stops at the last item
            vi.advanceTimersByTime(3000)
            expect(root.vm.value).toBe(1)
            expect(root.findComponent(BCarousel).vm.isPause).toBe(true)
        })

        it('should keep working when all items are replaced', async () => {
            const root = mountWithItems([1, 2, 3], 2)
            const { vm } = root.findComponent(BCarousel)
            await root.setData({ items: [] })
            expect(root.vm.value).toBe(2)

            await root.setData({ items: [4, 5] })
            await root.vm.$nextTick()
            expect(vm.activeChild).toBe(1)
            expect(root.vm.value).toBe(1)
        })

        it('should follow v-model', async () => {
            const root = mountWithItems([])
            await root.setData({ value: 1 })
            await root.setData({ items: [1, 2] })
            expect(root.vm.value).toBe(1)
            expect(root.findComponent(BCarousel).vm.activeChild).toBe(1)
        })
    })
})
