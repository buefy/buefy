import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { defineComponent } from 'vue'
import { mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BTabs from '@components/tabs/Tabs.vue'
import BTabItem from '@components/tabs/TabItem.vue'
import { part } from '../../../test-adapters/parts'

let wrapper: VueWrapper<InstanceType<typeof BTabs>>

describe('BTabs', () => {
    beforeEach(() => {
        wrapper = mount(BTabs, {
            props: {
                modelValue: 'tab1',
            },
            slots: {
                default: `
                    <BTabItem value="tab1"></BTabItem>
                    <BTabItem value="tab2" :visible="false"></BTabItem>`,
            },
            global: {
                components: { BTabItem },
            },
        })
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BTabs')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    // the tabs switch panels, so the wrapping `nav` must not count as navigation
    it('exposes a tab list without a navigation landmark around it', () => {
        expect(wrapper.find('nav:not([role="presentation"])').exists()).toBe(false)
        expect(wrapper.find(`${part('tabs.nav')} > [role="tablist"]`).exists()).toBe(true)
    })

    it('manage main classes accordingly', async () => {
        await wrapper.setProps({
            expanded: true,
            vertical: true,
            position: 'is-centered',
        })
        expect(wrapper.vm.mainClasses['is-fullwidth']).toBeTruthy()
        expect(wrapper.vm.mainClasses['is-vertical']).toBeTruthy()
        expect(wrapper.vm.mainClasses['is-centered']).toBeTruthy()
    })

    it('emit input event with value when active tab is modified', async () => {
        const idx = 'tab2'
        await wrapper.setData({ activeId: idx })

        const valueEmitted = wrapper.emitted<(string | number | undefined)[]>()['update:modelValue']

        expect(valueEmitted).toBeTruthy()
        expect(valueEmitted[0][0]).toBe(idx)
    })

    it('emit input event with value when childClick is called', async () => {
        const val = 'tab2'

        wrapper.vm.childClick(wrapper.vm.items[1])
        wrapper.vm.childClick(wrapper.vm.items[1])

        await wrapper.vm.$nextTick() // Wait until $emits have been handled

        const valueEmitted = wrapper.emitted<(string | number | undefined)[]>()['update:modelValue']
        expect(valueEmitted[0][0]).toBe(val)
        // Will be called only once even if we clicked multiple times
        expect(valueEmitted.length).toBe(1)
    })

    it('updates the tab when the value is changed', async () => {
        await wrapper.setProps({ modelValue: 'tab2' })

        expect(wrapper.vm.activeId).toBe('tab2')

        await wrapper.setProps({ modelValue: 0 })

        expect(wrapper.vm.activeId).toBe('tab1')
    })

    it('finds the children in descendants', () => {
        const testCmp = {
            template: `
                <div>
                    <BTabItem></BTabItem>
                    <BTabItem></BTabItem>
                </div>`,
            components: { BTabItem },
        }

        wrapper = mount({
            template: `
        <BTabs>
            <test-cmp/>
            <test-cmp/>
            <test-cmp/>
        </BTabs>`,
            components: {
                BTabs,
                testCmp,
            },
        }).findComponent(BTabs)

        expect(wrapper.vm.items.length).toBe(6)
        expect(wrapper.vm.items.map((i) => i.index)).toEqual([0, 1, 2, 3, 4, 5])
    })

    it("doesn't show a tab if value is null", async () => {
        await wrapper.setProps({ modelValue: null })

        expect(wrapper.vm.activeId).toBeNull()
        expect(wrapper.vm.activeItem).toBe(null)
    })

    it('still renders if there is no item', () => {
        wrapper = mount({
            template: '<BTabs model-value="tab1"></BTabs>',
            components: {
                BTabs,
            },
        }).findComponent(BTabs)
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('preserves DOM order when a tab is inserted via splice (v-for)', async () => {
        const WrapperComp = defineComponent({
            components: { BTabs, BTabItem },
            data() {
                return { tabs: ['tab0', 'tab2'] }
            },
            template: `
                <BTabs>
                    <BTabItem v-for="t in tabs" :key="t" :value="t" />
                </BTabs>`,
        })

        const root = mount(WrapperComp)
        const tabsVm = root.findComponent(BTabs).vm

        expect(tabsVm.items.map((i) => i.uniqueValue)).toEqual(['tab0', 'tab2'])

        // Splice tab1 into position 1 — should appear between tab0 and tab2
        await root.setData({ tabs: ['tab0', 'tab1', 'tab2'] })

        expect(tabsVm.items.map((i) => i.uniqueValue)).toEqual(['tab0', 'tab1', 'tab2'])
    })

    describe('keyboard', () => {
        let root: VueWrapper

        const mountTabs = async (attrs = '') => {
            root = mount(
                {
                    components: { BTabs, BTabItem },
                    template: `
                        <BTabs model-value="one" ${attrs}>
                            <BTabItem value="one" label="One" />
                            <BTabItem value="hidden" label="Hidden" :visible="false" />
                            <BTabItem value="two" label="Two" icon="home" />
                            <BTabItem value="three"><template #header>Three</template></BTabItem>
                        </BTabs>`,
                },
                { attachTo: document.body },
            )
            // the tabs are registered after the first render
            await root.vm.$nextTick()
            root.find<HTMLElement>('[role="tab"]').element.focus()
        }

        const press = async (key: string) => {
            const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
            document.activeElement!.dispatchEvent(event)
            await root.vm.$nextTick()
            return event
        }
        const focused = () => document.activeElement!.textContent!.trim()

        afterEach(() => root.unmount())

        it.each([
            ['', 'ArrowRight', 'ArrowLeft'],
            ['vertical', 'ArrowDown', 'ArrowUp'],
        ])('moves the focus with the arrow keys (%s)', async (attrs, next, previous) => {
            await mountTabs(attrs)

            const order = [focused()]
            for (const key of [next, next, next, previous, previous]) {
                expect((await press(key)).defaultPrevented).toBe(true)
                order.push(focused())
            }

            // skips the hidden tab and wraps around at both ends
            expect(order).toEqual(['One', 'Two', 'Three', 'One', 'Three', 'Two'])
        })

        it('leaves the arrow keys of the other direction to the page', async () => {
            await mountTabs()

            expect((await press('ArrowDown')).defaultPrevented).toBe(false)
            expect(focused()).toBe('One')
        })

        it.each(['Enter', ' '])('opens the focused tab with "%s"', async (key) => {
            await mountTabs()

            await press('ArrowRight')
            // moving the focus alone doesn't open the tab
            expect(root.find('[aria-selected="true"]').text()).toBe('One')

            await press(key)
            expect(root.find('[aria-selected="true"]').text()).toBe('Two')
        })
    })
})
