import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineCustomElement, h } from 'vue'
import { flushPromises, mount, shallowMount } from '@vue/test-utils'
import type { DOMWrapper, VueWrapper } from '@vue/test-utils'
import BCarouselList from '@components/carousel/CarouselList.vue'
import { part, stateClass } from '../../../test-adapters/parts'

let wrapper: VueWrapper<InstanceType<typeof BCarouselList>>
const data = [
    {
        title: 'Slide 1',
        image: 'https://picsum.photos/id/0/1230/500',
    },
    {
        title: 'Slide 2',
        image: 'https://picsum.photos/id/1/1230/500',
    },
    {
        title: 'Slide 3',
        image: 'https://picsum.photos/id/2/1230/500',
    },
    {
        title: 'Slide 4',
        image: 'https://picsum.photos/id/3/1230/500',
    },
    {
        title: 'Slide 5',
        image: 'https://picsum.photos/id/4/1230/500',
    },
    {
        title: 'Slide 6',
        image: 'https://picsum.photos/id/5/1230/500',
    },
    {
        title: 'Slide 7',
        image: 'https://picsum.photos/id/6/1230/500',
    },
    {
        title: 'Slide 8',
        image: 'https://picsum.photos/id/7/1230/500',
    },
]

describe('BCarouselList', () => {
    beforeEach(() => {
        wrapper = shallowMount(BCarouselList, {
            props: {
                data,
            },
        })
    })

    it('names its arrows', () => {
        const arrows = mount(BCarouselList, { props: { data } }).findAll(
            `${part('carousel-list.arrows')} > [role="button"]`,
        )
        expect(arrows.map((arrow) => arrow.attributes('aria-label'))).toEqual([
            'Previous slide',
            'Next slide',
        ])
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BCarouselList')
    })

    it('moves with the keyboard and keeps the focus on an arrow', async () => {
        const list = mount(BCarouselList, {
            props: {
                data: data.slice(0, 3),
                itemsToShow: 2,
                ariaPreviousLabel: 'Previous',
                ariaNextLabel: 'Next',
            },
            attachTo: document.body,
        })
        const previous = list.get('[role="button"][aria-label="Previous"]')
        const next = list.get<HTMLElement>('[role="button"][aria-label="Next"]')
        next.element.focus()

        await next.trigger('keydown', { key: 'Enter' })
        await flushPromises()
        expect(list.vm.scrollIndex).toBe(1)
        expect(document.activeElement).toBe(previous.element)

        await previous.trigger('keydown', { key: ' ' })
        await flushPromises()
        expect(list.vm.scrollIndex).toBe(0)
        expect(document.activeElement).toBe(next.element)
        list.unmount()
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('uses breakpoints', async () => {
        await wrapper.setProps({
            itemsToShow: 4,
            itemsToList: 1,
            breakpoints: {
                768: {
                    hasGrayscale: false,
                    itemsToShow: 6,
                    itemsToList: 2,
                },
                960: {
                    hasGrayscale: true,
                    itemsToShow: 8,
                },
            },
        })

        expect(wrapper.vm.settings.itemsToShow).toBe(8)

        global.innerWidth = 960
        global.dispatchEvent(new Event('resize'))
        await wrapper.vm.$nextTick()

        expect(wrapper.vm.settings.itemsToShow).toBe(8)

        global.innerWidth = 959
        global.dispatchEvent(new Event('resize'))
        await wrapper.vm.$nextTick()

        expect(wrapper.vm.settings.itemsToShow).toBe(6)

        global.innerWidth = 767
        global.dispatchEvent(new Event('resize'))
        await wrapper.vm.$nextTick()
        expect(wrapper.vm.settings.itemsToShow).toBe(4)
        expect(wrapper.vm.settings.itemsToList).toBe(1)
    })

    it("doesn't show empty slots", async () => {
        await wrapper.setProps({
            itemsToShow: 4,
            modelValue: 8,
        })

        expect(wrapper.vm.scrollIndex).toBe(4)
        expect(wrapper.vm.hasNext).toBe(false)
    })

    it('repeats', async () => {
        await wrapper.setProps({
            itemsToShow: 4,
            itemsToList: 1,
            repeat: true,
            modelValue: 0,
        })

        expect(wrapper.vm.scrollIndex).toBe(0)
        wrapper.vm.next()
        wrapper.vm.next()
        wrapper.vm.next()
        wrapper.vm.next()
        await wrapper.vm.$nextTick()
        expect(wrapper.vm.scrollIndex).toBe(4)

        wrapper.vm.next()
        expect(wrapper.vm.scrollIndex).toBe(0)

        wrapper.vm.prev()
        expect(wrapper.vm.scrollIndex).toBe(4)
    })

    it('removes events listener when removed', () => {
        const map: Record<string, EventListenerOrEventListenerObject> = {}
        vi.spyOn(window, 'removeEventListener').mockImplementation((event, cb) => {
            map[event] = cb
        })
        wrapper.find(part('carousel-list')).trigger('mousedown')
        wrapper.unmount()

        expect(map.resize).toBe(wrapper.vm.resized)
        expect(map.mousemove).toBe(wrapper.vm.dragMove)
        expect(map.mouseup).toBe(wrapper.vm.dragEnd)
        vi.mocked(window.removeEventListener).mockRestore()
    })

    // Regression for #4400: the slide's mouseup/touchend (checkAsIndicator) reset
    // the drag state before the window event reached dragEnd, which then returned
    // early without removing its listeners
    it.each([
        {
            input: 'mouse',
            start: ['mousedown', { button: 0 }],
            end: ['mouseup', { button: 0 }],
        },
        {
            input: 'touch',
            start: ['touchstart', { touches: [{ clientX: 0 }] }],
            end: ['touchend', { changedTouches: [{ clientX: 0 }] }],
        },
    ] as const)(
        'removes window drag listeners after an indicator $input',
        async ({ start, end }) => {
            // track what is actually attached: like the browser, removing a listener
            // that isn't attached is a no-op
            const tracked = ['mousemove', 'mouseup', 'touchmove', 'touchend']
            const attached = new Set<string>()
            const ids = new Map<unknown, number>()
            const key = (type: string, listener: unknown) => {
                if (!ids.has(listener)) ids.set(listener, ids.size)
                return `${type}#${ids.get(listener)}`
            }
            const add = window.addEventListener.bind(window)
            const remove = window.removeEventListener.bind(window)
            const addSpy = vi
                .spyOn(window, 'addEventListener')
                .mockImplementation((type, listener, ...rest) => {
                    if (tracked.includes(type)) attached.add(key(type, listener))
                    return add(type, listener, ...rest)
                })
            const removeSpy = vi
                .spyOn(window, 'removeEventListener')
                .mockImplementation((type, listener, ...rest) => {
                    attached.delete(key(type, listener))
                    return remove(type, listener, ...rest)
                })

            try {
                for (let i = 0; i < 5; i++) {
                    const indicator = shallowMount(BCarouselList, {
                        attachTo: document.body,
                        props: { data, asIndicator: true },
                    })
                    await indicator.find(part('carousel-list')).trigger(start[0], start[1])
                    // bubbles from the slide to window, like a real click
                    await indicator.find(part('carousel-list.slide')).trigger(end[0], end[1])
                    indicator.unmount()
                }

                expect([...attached]).toEqual([])
            } finally {
                addSpy.mockRestore()
                removeSpy.mockRestore()
            }
        },
    )

    it('drags correctly', async () => {
        wrapper.vm.$el.getBoundingClientRect = vi.fn(() => ({
            width: 400,
        }))
        await wrapper.setData({ windowWidth: 400 })
        await wrapper.setProps({
            itemsToShow: 4,
        })
        await wrapper.setData({ delta: 0 })
        expect(wrapper.vm.itemWidth).toBe(100)

        await wrapper.vm.$nextTick()
        expect(wrapper.vm.translation).toBe(-0)

        await wrapper.setData({ delta: -600 })
        expect(wrapper.vm.translation).toBe(-0)

        await wrapper.setData({ delta: 2000 })
        expect(wrapper.vm.translation).toBe(-400)

        await wrapper.setProps({
            modelValue: 4,
        })
        expect(wrapper.vm.translation).toBe(-400)
        await wrapper.setData({ delta: -300 })
        expect(wrapper.vm.translation).toBe(-100)
    })
})

// Regressions for #4414
describe('BCarouselList press handling', () => {
    function windowEvent(type: string, props: Record<string, unknown> = {}) {
        window.dispatchEvent(Object.assign(new Event(type), props))
    }

    it.each([true, false])(
        'switches on a short as-indicator click (has-drag: %s)',
        async (hasDrag) => {
            const list = shallowMount(BCarouselList, {
                props: { data, asIndicator: true, hasDrag },
            })
            await list.find(part('carousel-list')).trigger('mousedown', { button: 0, clientX: 200 })
            await list.findAll(part('carousel-list.slide'))[2].trigger('mouseup', { clientX: 204 })

            expect(list.emitted('switch')).toEqual([[2]])
            list.unmount()
        },
    )

    describe('as-indicator with the keyboard', () => {
        const mountList = (props = {}, slots = {}) =>
            mount(BCarouselList, { props: { data, asIndicator: true, ...props }, slots })

        it.each(['Enter', ' '])('chooses a slide with "%s"', async (key) => {
            const list = mountList()
            const slide = list.findAll(part('carousel-list.slide'))[2]
            expect(slide.attributes()).toMatchObject({ role: 'button', tabindex: '0' })
            expect(slide.attributes('aria-current')).toBeUndefined()
            await slide.trigger('keydown', { key })
            await slide.trigger('keydown', { key, repeat: true })
            expect(list.emitted('switch')).toEqual([[2]])
            expect(slide.attributes('aria-current')).toBe('true')
        })

        it('chooses with a bare click, but not with one of a control in the slot', async () => {
            const list = mountList({}, { item: () => [h('b', 'Text'), h('button', 'More')] })
            const slide = list.findAll(part('carousel-list.slide'))[2]
            await slide.trigger('click')
            await slide.find('b').trigger('click')
            expect(list.emitted('switch')).toEqual([[2], [2]])
            await slide.find('button').trigger('click')
            // the mouse has chosen already
            await slide.trigger('click', { detail: 1 })
            expect(list.emitted('switch')).toHaveLength(2)

            await list.setProps({ asIndicator: false })
            await slide.trigger('click')
            expect(list.emitted('switch')).toHaveLength(2)
        })

        it.each([
            ['mousedown', { button: 0, clientX: 5 }, 'mouseup', { clientX: 5 }],
            [
                'touchstart',
                { touches: [{ clientX: 5 }] },
                'touchend',
                { changedTouches: [{ clientX: 5 }] },
            ],
        ])('chooses once when a bare click follows %s', async (down, start, up, end) => {
            const list = mountList()
            const slide = list.findAll(part('carousel-list.slide'))[2]
            await slide.trigger(down, start)
            await slide.trigger(up, end)
            await slide.trigger('click')
            expect(list.emitted('switch')).toEqual([[2]])
        })

        it('names the slides', () => {
            const names = (list: ReturnType<typeof mountList>) =>
                list
                    .findAll(part('carousel-list.slide'))
                    .map((slide) => slide.attributes('aria-label'))
            const items = [{ image: '/a.png', alt: 'Harbor' }, { image: '/b.png' }]
            expect(names(mountList({ data: items }))).toEqual(['Harbor', '2'])
            const item = ({ list }: { list: { alt?: string } }) => h('p', list.alt)
            expect(names(mountList({ data: items }, { item }))).toEqual([undefined, undefined])
        })

        it('leaves the keys to a control in the slot', async () => {
            const list = mountList({}, { item: () => h('input') })
            const event = new KeyboardEvent('keydown', {
                key: ' ',
                bubbles: true,
                cancelable: true,
            })
            list.find('input').element.dispatchEvent(event)
            expect(event.defaultPrevented).toBe(false)
            expect(list.emitted('switch')).toBeUndefined()
        })

        it('shows a slide that gets the focus', async () => {
            const list = mountList()
            const slides = list.findAll(part('carousel-list.slide'))
            await slides[3].trigger('focusin')
            expect(list.vm.scrollIndex).toBe(0)
            await slides[5].trigger('focusin')
            expect(list.vm.scrollIndex).toBe(2)
            await slides[1].trigger('focusin')
            expect(list.vm.scrollIndex).toBe(1)
            expect(list.emitted('switch')).toBeUndefined()
        })

        it('does nothing without as-indicator', async () => {
            const list = mountList({ asIndicator: false })
            const slide = list.find(part('carousel-list.slide'))
            expect(slide.attributes('role')).toBeUndefined()
            expect(slide.attributes('tabindex')).toBeUndefined()
            await slide.trigger('keydown', { key: 'Enter' })
            expect(list.emitted('switch')).toBeUndefined()
        })
    })

    it('ignores an as-indicator long press', async () => {
        const now = vi.spyOn(Date, 'now').mockReturnValue(1000)
        try {
            const list = shallowMount(BCarouselList, { props: { data, asIndicator: true } })
            await list.find(part('carousel-list')).trigger('mousedown', { button: 0, clientX: 200 })
            now.mockReturnValue(4000)
            await list.findAll(part('carousel-list.slide'))[2].trigger('mouseup', { clientX: 200 })

            expect(list.emitted('switch')).toBeUndefined()
            list.unmount()
        } finally {
            now.mockRestore()
        }
    })

    it('resets the hold time after a drag', async () => {
        const list = shallowMount(BCarouselList, { props: { data } })
        await list.find(part('carousel-list')).trigger('mousedown', { button: 0, clientX: 200 })
        windowEvent('mouseup')

        expect(list.vm.hold).toBe(0)
        list.unmount()
    })

    // The styles use this class to stop the browser from panning the page sideways
    // during a touch drag, which holds back most touchmove events
    it('marks the list as draggable only while dragging is enabled', async () => {
        const list = shallowMount(BCarouselList, { props: { data } })
        expect(list.classes()).toContain(stateClass('carousel-list', 'draggable'))

        await list.setProps({ hasDrag: false })
        expect(list.classes()).not.toContain(stateClass('carousel-list', 'draggable'))
        list.unmount()
    })

    it('ends a touch drag on touchcancel', async () => {
        const list = shallowMount(BCarouselList, { props: { data } })
        await list
            .find(part('carousel-list'))
            .trigger('touchstart', { touches: [{ clientX: 200 }] })
        windowEvent('touchcancel', { touches: [], changedTouches: [{ clientX: 200 }] })

        expect(list.vm.dragging).toBe(false)
        list.unmount()
    })

    it('keeps dragging while another finger is still down', async () => {
        const list = shallowMount(BCarouselList, { props: { data } })
        await list
            .find(part('carousel-list'))
            .trigger('touchstart', { touches: [{ clientX: 200 }] })
        windowEvent('touchend', {
            touches: [{ clientX: 200 }],
            changedTouches: [{ clientX: 300 }],
        })
        expect(list.vm.dragging).toBe(true)

        windowEvent('touchend', { touches: [], changedTouches: [{ clientX: 200 }] })
        expect(list.vm.dragging).toBe(false)
        list.unmount()
    })
})

// Regression for #4122: releasing the mouse after a drag also clicked the item
// under the pointer
describe('BCarouselList click after a drag', () => {
    function mountWithLink(props: Record<string, unknown> = {}) {
        const onClick = vi.fn()
        const list = shallowMount(BCarouselList, {
            attachTo: document.body,
            props: { data, ...props },
            slots: { item: () => h('a', { class: 'link', href: '#item', onClick }) },
        })
        // Vue ignores events from the millisecond in which it added the listener
        const mounted = Date.now()
        while (Date.now() === mounted);
        return { list, link: list.find('.link'), onClick }
    }

    // the events a browser fires for a press at 200 that visits each x position
    function press(link: DOMWrapper<Element>, ...path: number[]) {
        const fire = (type: string, clientX: number) => {
            const event = new MouseEvent(type, {
                bubbles: true,
                cancelable: true,
                detail: 1,
                clientX,
            })
            link.element.dispatchEvent(event)
            return event
        }
        fire('mousedown', 200)
        path.forEach((x) => fire('mousemove', x))
        const end = path[path.length - 1] ?? 200
        fire('mouseup', end)
        return fire('click', end)
    }

    it.each([
        ['a drag', [150, 100]],
        ['a drag back to where it started', [100, 200]],
    ])('does not click an item after %s', (_name, path) => {
        const { list, link, onClick } = mountWithLink()
        const click = press(link, ...path)

        expect(onClick).not.toHaveBeenCalled()
        expect(click.defaultPrevented).toBe(true)
        list.unmount()
    })

    it.each([
        ['without moving', []],
        ['that barely moved', [205]],
    ])('clicks an item on a press %s', (_name, path) => {
        const { list, link, onClick } = mountWithLink()
        const click = press(link, ...path)

        expect(onClick).toHaveBeenCalledTimes(1)
        expect(click.defaultPrevented).toBe(false)
        list.unmount()
    })

    it('does not switch as-indicator after a drag back to where it started', () => {
        const { list, link } = mountWithLink({ asIndicator: true })
        press(link, 100, 200)

        expect(list.emitted('switch')).toBeUndefined()
        list.unmount()
    })

    it('clicks an item when dragging is disabled', () => {
        const { list, link, onClick } = mountWithLink({ hasDrag: false })
        press(link, 100)

        expect(onClick).toHaveBeenCalledTimes(1)
        list.unmount()
    })

    it('clicks an item on the next press after a drag', () => {
        const { list, link, onClick } = mountWithLink()
        press(link, 100)
        press(link)

        expect(onClick).toHaveBeenCalledTimes(1)
        list.unmount()
    })

    it('keeps keyboard clicks after a drag released outside', () => {
        const { list, link, onClick } = mountWithLink()
        link.element.dispatchEvent(
            new MouseEvent('mousedown', { bubbles: true, cancelable: true, clientX: 200 }),
        )
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 100 }))
        window.dispatchEvent(new MouseEvent('mouseup', { clientX: 100 }))
        // Enter on a focused link fires a click whose detail is 0
        ;(link.element as HTMLElement).click()

        expect(onClick).toHaveBeenCalledTimes(1)
        list.unmount()
    })

    it.each([0, 1, 3])('should stay at the start with %i items to repeat', async (length) => {
        const list = shallowMount(BCarouselList, {
            props: { data: data.slice(0, length), itemsToShow: 4, repeat: true },
        })
        list.vm.next()
        expect(list.vm.scrollIndex).toBe(0)
        list.vm.prev()
        expect(list.vm.scrollIndex).toBe(0)
    })

    it.each([true, false])(
        'should emit `updated:scroll` when it scrolls (as-indicator: %s)',
        async (asIndicator) => {
            const list = shallowMount(BCarouselList, {
                props: { data: data.slice(0, 4), itemsToShow: 2, asIndicator },
            })
            list.vm.next()
            list.vm.next()
            // already at the end
            list.vm.next()
            expect(list.emitted('updated:scroll')).toEqual([[1], [2]])
        },
    )

    describe('keys of an item', () => {
        const mountItem = (item: object) =>
            mount(BCarouselList, { props: { data: [item] } }).find('figure')

        it.each([
            ['innerHTML', '<img class="injected">'],
            ['.innerHTML', '<img class="injected">'],
            ['onclick', 'alert(1)'],
            ['^onclick', 'alert(1)'],
            ['onVnodeMounted', 'alert(1)'],
            ['x\ronclick', 'alert(1)'],
            ['data-x\ronclick', 'alert(1)'],
        ])('should not set %j', (key, value) => {
            const figure = mountItem({ image: 'a.png', [key]: value })
            expect(figure.find('.injected').exists()).toBe(false)
            expect(Object.keys(figure.attributes())).toEqual(['class', 'image'])
            expect(figure.find('img').attributes('src')).toBe('a.png')
        })

        it('should not set them on the slot of a custom element', () => {
            const name = 'test-carousel-list'
            customElements.define(name, defineCustomElement(BCarouselList))
            const element = document.createElement(name) as HTMLElement & { data: object[] }
            element.data = [{ image: 'a.png', innerHTML: '<img class="injected">' }]
            document.body.append(element)
            expect(element.shadowRoot!.querySelectorAll('figure')).toHaveLength(1)
            expect(element.shadowRoot!.querySelector('.injected')).toBeNull()
            element.remove()
        })

        it('should set props of BImage, common attributes and listeners', async () => {
            const onLoad = vi.fn()
            const figure = mountItem({
                image: 'a.png',
                alt: 'A',
                ratio: '16by9',
                'custom-class': 'own',
                title: 'Title',
                'data-id': 1,
                draggable: 'true',
                onLoad: [onLoad],
            })
            expect(figure.classes()).toContain(stateClass('image', 'ratio:16by9'))
            expect(figure.attributes()).toMatchObject({ title: 'Title', 'data-id': '1' })
            const image = figure.find('img')
            expect(image.attributes('alt')).toBe('A')
            expect(image.classes()).toContain('own')
            await image.trigger('load')
            expect(onLoad).toHaveBeenCalledOnce()
        })
    })
})
