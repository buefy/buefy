import { mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import type { Component } from 'vue'

import BStepItem from '../components/steps/StepItem.vue'
import BSteps from '../components/steps/Steps.vue'
import BTabItem from '../components/tabs/TabItem.vue'
import BTabs from '../components/tabs/Tabs.vue'
import { part } from '../../test-adapters/parts'

type Model = string | number | null | undefined

describe.each([
    ['BTabs', BTabs as Component, BTabItem as Component, 'tabs.item'],
    ['BSteps', BSteps as Component, BStepItem as Component, 'steps.item'],
] as const)('%s', (_, Parent, Item, button) => {
    let wrapper: VueWrapper

    interface TestItem {
        label: string
        value?: string
        order?: number
    }

    async function render(items: TestItem[], model: Model, attrs = '') {
        const emitted: Model[] = []
        wrapper = mount(
            {
                components: { Parent, Item },
                data: () => ({ items, model }),
                methods: {
                    update(this: { model: Model }, value: Model) {
                        emitted.push(value)
                        this.model = value
                    },
                },
                template: `
                    <Parent :model-value="model" ${attrs} @update:model-value="update">
                        <Item v-for="i in items" :key="i.label" v-bind="i" clickable>
                            <p class="panel">{{ i.label }}</p>
                        </Item>
                    </Parent>`,
            },
            { attachTo: document.body },
        )
        // the items are registered after the first render
        await nextTick()
        return emitted
    }

    const labels = () => wrapper.findAll(part(button)).map((el) => el.text())
    const active = () => wrapper.find(part(button, 'selected')).text()
    const panel = () =>
        wrapper
            .findAll('.panel')
            .filter((el) => el.element.parentElement!.style.display !== 'none')
            .map((el) => el.text())
    const click = async (index: number) => {
        await wrapper.findAll(`${part(button)} > a`)[index].trigger('click')
        await nextTick()
    }

    const [a, b, c] = ['A', 'B', 'C'].map((label) => ({ label }))

    afterEach(() => wrapper.unmount())

    // Without a `value`, Vue's internal id was emitted and read back as an index
    it.each([undefined, null])('opens the clicked item when v-model is %s', async (model) => {
        const emitted = await render([a, b, c], model)
        for (const [index, label] of [
            [1, 'B'],
            [2, 'C'],
            [0, 'A'],
        ] as const) {
            await click(index)
            expect(active()).toBe(label)
            expect(panel()).toEqual([label])
        }
        expect(emitted).toEqual([1, 2, 0])
    })

    it('opens the clicked item when only some have a value', async () => {
        const emitted = await render([a, { label: 'B', value: 'b' }, c], 'b')
        await click(2)
        expect(active()).toBe('C')
        await click(1)
        expect(active()).toBe('B')
        // a number in v-model stays a number
        expect(emitted).toEqual([2, 1])
    })

    it.each([
        [0, 'A'],
        [1, 'B'],
        // the last one, as with an index that is too high from the start
        [9, 'C'],
    ])('opens item %i when the items arrive later', async (model, label) => {
        const emitted = await render([], model)
        await wrapper.setData({ items: [a, b, c] })
        await nextTick()
        expect(active()).toBe(label)
        expect(panel()).toEqual([label])
        expect(emitted).toEqual(model === 9 ? [2] : [])
    })

    it('opens the item that v-model was set to before the items arrive', async () => {
        await render([], 0)
        await wrapper.setData({ model: 2 })
        await wrapper.setData({ items: [a, b, c] })
        await nextTick()
        expect(active()).toBe('C')
        expect(panel()).toEqual(['C'])
    })

    it('keeps the index when all items are replaced', async () => {
        const emitted = await render([a, b], 1)
        await wrapper.setData({ items: [] })
        await wrapper.setData({ items: [c, { label: 'D' }] })
        await nextTick()
        expect(active()).toBe('D')
        expect(panel()).toEqual(['D'])
        expect(emitted).toEqual([])
    })

    it('still emits the value of an item that has one', async () => {
        const emitted = await render(
            [
                { label: 'A', value: 'a' },
                { label: 'B', value: 'b' },
            ],
            undefined,
        )
        await click(1)
        expect(active()).toBe('B')
        expect(emitted).toEqual(['b'])
    })

    it.each(['', 'destroy-on-hide'])('follows the order of a v-for (%s)', async (attrs) => {
        await render([a, b, c], 0, attrs)
        await wrapper.setData({ items: [c, a, b] })
        await nextTick()
        expect(labels()).toEqual(['C', 'A', 'B'])
        // the open item stays open
        expect(active()).toBe('A')
        expect(panel()).toEqual(['A'])

        await click(2)
        expect(active()).toBe('B')
        expect(panel()).toEqual(['B'])
    })

    it('adds and reorders items in the same update', async () => {
        await render([a, b], 0)
        await wrapper.setData({ items: [c, b, a] })
        await nextTick()
        expect(labels()).toEqual(['C', 'B', 'A'])
        expect(active()).toBe('A')
    })

    it('prefers `order` to the place in a v-for', async () => {
        const [first, second] = [
            { label: 'A', order: 0 },
            { label: 'B', order: 1 },
        ]
        await render([first, second], 0)
        await wrapper.setData({ items: [second, first] })
        await nextTick()
        expect(labels()).toEqual(['A', 'B'])
    })
})

describe('BTabs keyboard navigation', () => {
    it('follows the new order after a reorder', async () => {
        const wrapper = mount(
            {
                components: { BTabs, BTabItem },
                data: () => ({ items: ['A', 'B', 'C'] }),
                template:
                    '<BTabs :model-value="0"><BTabItem v-for="i in items" :key="i" :label="i" /></BTabs>',
            },
            { attachTo: document.body },
        )
        await nextTick()
        await wrapper.setData({ items: ['C', 'A', 'B'] })
        await nextTick()
        wrapper.find<HTMLElement>('[role="tab"]').element.focus()
        const order = [document.activeElement!.textContent]
        for (let i = 0; i < 3; i++) {
            const event = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })
            document.activeElement!.dispatchEvent(event)
            await nextTick()
            order.push(document.activeElement!.textContent)
        }
        expect(order).toEqual(['C', 'A', 'B', 'C'])
        wrapper.unmount()
    })
})
