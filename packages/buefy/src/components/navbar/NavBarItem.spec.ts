import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent } from 'vue'
import { mount, shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BNavbarItem from '@components/navbar/NavbarItem.vue'
import {} from '../../../test-adapters/parts'

let wrapper: VueWrapper<InstanceType<typeof BNavbarItem>>

const stubBNavBar = defineComponent({
    data() {
        return {
            _isNavBar: true,
        }
    },
    methods: {
        closeMenu: vi.fn(),
    },
    template: `
        <div>
            <slot />
        </div>`,
})

describe('BNavbarItem', () => {
    const tag = 'div'
    beforeEach(() => {
        wrapper = shallowMount(BNavbarItem)
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BNavbarItem')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    // https://github.com/buefy/buefy/issues/4297
    // Under vue/compat, INSTANCE_LISTENERS defaults to true and strips event
    // listeners out of $attrs, silently breaking the v-bind="$attrs" forwarding
    // used to attach @click to the rendered tag.
    it('disables INSTANCE_LISTENERS compat so $attrs listeners still forward', () => {
        expect(BNavbarItem.compatConfig).toEqual({ INSTANCE_LISTENERS: false })
    })

    it('correctly renders the provided tag', async () => {
        await wrapper.setProps({ tag })
        expect(wrapper.find(tag).exists()).toBeTruthy()
    })

    it('emit event from tag and out', async () => {
        const testStub = vi.fn()

        const emitWrap = shallowMount(BNavbarItem, {
            props: {
                onTest_event: testStub,
            },
            slots: {
                default: '<div class="test_inner"/>',
            },
        })

        const inner = emitWrap.find('div.test_inner')
        expect(inner).toBeTruthy()

        await inner.trigger('test_event')
        expect(testStub).toHaveBeenCalled()
    })

    it('close on escape', () => {
        wrapper = mount(stubBNavBar, {
            slots: {
                default: BNavbarItem,
            },
        }).findComponent(BNavbarItem)
        stubBNavBar.methods!.closeMenu.mockClear()
        const event = new KeyboardEvent('keyup', { key: 'Escape' })
        wrapper.vm.keyPress({})
        wrapper.vm.keyPress(event)
        expect(stubBNavBar.methods!.closeMenu).toHaveBeenCalledTimes(1)
        stubBNavBar.methods!.closeMenu.mockClear()
    })

    it('manage click as expected', () => {
        wrapper = mount(stubBNavBar, {
            slots: {
                default: BNavbarItem,
            },
        }).findComponent(BNavbarItem)
        stubBNavBar.methods!.closeMenu.mockClear()
        const event = new MouseEvent('click')
        wrapper.vm.handleClickEvent({
            ...event,
            target: { localName: 'a' },
        })
        expect(stubBNavBar.methods!.closeMenu).toHaveBeenCalledTimes(1)
        stubBNavBar.methods!.closeMenu.mockClear()
    })

    describe('for the keyboard', () => {
        const mountItem = (attrs = {}, tag = 'a') => {
            const onClick = vi.fn()
            const item = mount(BNavbarItem, { props: { tag }, attrs: { onClick, ...attrs } })
            return { item, onClick }
        }

        it.each(['Enter', ' '])('clicks once with "%s"', async (key) => {
            const { item, onClick } = mountItem()

            expect(item.attributes()).toMatchObject({ role: 'button', tabindex: '0' })
            await item.trigger('keydown', { key })
            expect(onClick).toHaveBeenCalledTimes(1)
            expect(onClick.mock.calls[0][0]).toBeInstanceOf(MouseEvent)
        })

        it.each([
            ['a link', { href: '#' }, 'a'],
            ['another tag', {}, 'div'],
            ['an item without a click listener', { onClick: undefined }, 'a'],
        ])('leaves %s alone', async (_name, attrs, tag) => {
            const { item, onClick } = mountItem(attrs, tag)

            expect(item.attributes('role')).toBeUndefined()
            expect(item.attributes('tabindex')).toBeUndefined()
            await item.trigger('keydown', { key: 'Enter' })
            expect(onClick).not.toHaveBeenCalled()
        })

        it('leaves the keys to an app that listens to them', async () => {
            const { item, onClick } = mountItem({ onKeyup: vi.fn() })

            expect(Object.keys(item.attributes())).toEqual(['class'])
            await item.trigger('keydown', { key: 'Enter' })
            expect(onClick).not.toHaveBeenCalled()
        })
    })
})
