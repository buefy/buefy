import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, provide } from 'vue'
import type { Component, VNodeChild } from 'vue'
import { isUnmounting, markUnmounting } from '@utils/unmountGuard'
import BCarousel from '@components/carousel/Carousel.vue'
import BCarouselItem from '@components/carousel/CarouselItem.vue'
import BColorpickerAlphaSlider from '@components/colorpicker/ColorpickerAlphaSlider.vue'
import BColorpickerHSLRepresentationSquare from '@components/colorpicker/ColorpickerHSLRepresentationSquare.vue'
import BColorpickerHSLRepresentationTriangle from '@components/colorpicker/ColorpickerHSLRepresentationTriangle.vue'
import BImage from '@components/image/Image.vue'
import BMenu from '@components/menu/Menu.vue'
import BMenuItem from '@components/menu/MenuItem.vue'
import BNavbarItem from '@components/navbar/NavbarItem.vue'
import BStepItem from '@components/steps/StepItem.vue'
import BSteps from '@components/steps/Steps.vue'
import BTabItem from '@components/tabs/TabItem.vue'
import BTabs from '@components/tabs/Tabs.vue'
import BTooltip from '@components/tooltip/Tooltip.vue'
import BTree from '@components/tree/Tree.vue'
import BTreeNode from '@components/tree/TreeNode.vue'
import Color from '@utils/color'

describe('unmountGuard', () => {
    it('marks an instance as unmounting', () => {
        const vm = {}
        expect(isUnmounting(vm)).toBe(false)
        markUnmounting(vm)
        expect(isUnmounting(vm)).toBe(true)
        expect(isUnmounting({})).toBe(false)
    })
})

/*
 * Renders `child()` and unmounts it again within one scheduler flush: the
 * child's onVnodeBeforeMount hides it while it is being mounted. Vue 3.4 then
 * runs the child's beforeUnmount() before its mounted() (#4402).
 */
function renderAndHideInSameFlush(
    child: (hide: { onVnodeBeforeMount: () => void }) => VNodeChild,
    wrap: (content: VNodeChild) => VNodeChild = (content) => h('div', [content]),
) {
    const Parent = defineComponent({
        data: () => ({ open: false }),
        render() {
            const hide = {
                onVnodeBeforeMount: () => {
                    this.open = false
                },
            }
            return wrap(this.open ? child(hide) : null)
        },
    })
    const errorHandler = vi.fn()
    const parent = mount(Parent, { attachTo: document.body, global: { config: { errorHandler } } })
    return { parent, errorHandler }
}

// tracks what is actually attached: removing a listener that isn't attached is a no-op
function trackListeners(target: Window | Document) {
    const attached = new Set<string>()
    const ids = new Map<unknown, number>()
    const key = (type: string, listener: unknown) => {
        if (!ids.has(listener)) ids.set(listener, ids.size)
        return `${type}#${ids.get(listener)}`
    }
    // jsdom's window is not a plain EventTarget, so keep the bound originals
    type Listen = (...args: Parameters<EventTarget['addEventListener']>) => void
    const add = target.addEventListener.bind(target) as Listen
    const remove = target.removeEventListener.bind(target) as Listen
    vi.spyOn(target, 'addEventListener').mockImplementation(((...args) => {
        attached.add(key(args[0], args[1]))
        add(...args)
    }) as Listen)
    vi.spyOn(target, 'removeEventListener').mockImplementation(((...args) => {
        attached.delete(key(args[0], args[1]))
        remove(...args)
    }) as Listen)
    return attached
}

describe('unmounted in the same flush that rendered it (#4402)', () => {
    let windowListeners: Set<string>
    let documentListeners: Set<string>
    let bodyChildren: number

    beforeEach(() => {
        bodyChildren = document.body.childElementCount
        windowListeners = trackListeners(window)
        documentListeners = trackListeners(document)
    })

    afterEach(() => {
        vi.restoreAllMocks()
        vi.useRealTimers()
    })

    const color = Color.parse('#7957d5')
    const leafCases: Array<[string, Component, Record<string, unknown>]> = [
        ['BTooltip with append-to-body', BTooltip, { label: 'tip', appendToBody: true }],
        ['BImage', BImage, { src: 'image.png' }],
        ['BNavbarItem', BNavbarItem, {}],
        ['BColorpickerAlphaSlider', BColorpickerAlphaSlider, { value: 1, color }],
        [
            'BColorpickerHSLRepresentationSquare',
            BColorpickerHSLRepresentationSquare,
            { value: color },
        ],
        [
            'BColorpickerHSLRepresentationTriangle',
            BColorpickerHSLRepresentationTriangle,
            { value: color },
        ],
    ]

    it.each(leafCases)('%s leaves no listeners or body elements behind', async (_, comp, props) => {
        const { parent, errorHandler } = renderAndHideInSameFlush((hide) =>
            h(comp, { ...props, ...hide }),
        )

        await parent.setData({ open: true })

        expect(parent.vm.open).toBe(false)
        expect(errorHandler).not.toHaveBeenCalled()
        expect([...windowListeners]).toEqual([])
        expect([...documentListeners]).toEqual([])
        parent.unmount()
        expect(document.body.childElementCount).toBe(bodyChildren)
    })

    it('BCarousel with autoplay leaves no timer behind', async () => {
        vi.useFakeTimers()
        const { parent, errorHandler } = renderAndHideInSameFlush((hide) =>
            h(BCarousel, { autoplay: true, ...hide }, () => [h(BCarouselItem), h(BCarouselItem)]),
        )

        await parent.setData({ open: true })

        expect(parent.vm.open).toBe(false)
        expect(errorHandler).not.toHaveBeenCalled()
        expect(vi.getTimerCount()).toBe(0)
        parent.unmount()
    })

    const childCases: Array<[string, Component, Component]> = [
        ['BTabItem', BTabs, BTabItem],
        ['BStepItem', BSteps, BStepItem],
    ]

    it.each(childCases)(
        "%s doesn't stay registered with its parent",
        async (_, Container, Item) => {
            const { parent } = renderAndHideInSameFlush(
                (hide) => h(Item, { label: 'item', ...hide }),
                (content) => h(Container, { ref: 'container' }, () => content),
            )

            await parent.setData({ open: true })

            expect(parent.vm.open).toBe(false)
            const container = parent.vm.$refs.container as { childItems: unknown[] }
            expect(container.childItems).toEqual([])
            parent.unmount()
        },
    )

    it("BMenuItem doesn't stay registered with its menu", async () => {
        const { parent } = renderAndHideInSameFlush(
            (hide) => h(BMenuItem, { label: 'item', ...hide }),
            (content) => h(BMenu, { ref: 'menu' }, () => content),
        )

        await parent.setData({ open: true })

        expect(parent.vm.open).toBe(false)
        const menu = parent.vm.$refs.menu as { menuItems: unknown[] }
        expect(menu.menuItems).toEqual([])
        parent.unmount()
    })

    it("BTreeNode doesn't stay registered with its tree", async () => {
        // a real (empty) tree, provided to a node rendered outside of it
        const tree = mount(BTree, { props: { data: [] } })
        const TreeProvider = defineComponent({
            setup(_, { slots }) {
                provide('BTree', tree.vm)
                return () => slots.default?.()
            },
        })
        const { parent } = renderAndHideInSameFlush(
            (hide) =>
                h(BTreeNode, {
                    data: { id: 'a', label: 'a' },
                    depth: 1,
                    setsize: 1,
                    posinset: 1,
                    ...hide,
                }),
            (content) => h(TreeProvider, null, () => content),
        )

        await parent.setData({ open: true })

        expect(parent.vm.open).toBe(false)
        expect(tree.vm.nodeDataMap).toEqual({})
        parent.unmount()
        tree.unmount()
    })
})
