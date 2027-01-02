import { mount, shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BMessage from '@components/message/Message.vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { part } from '../../../test-adapters/parts'

let wrapper: VueWrapper<InstanceType<typeof BMessage>>

describe('BMessage', () => {
    beforeEach(() => {
        wrapper = shallowMount(BMessage)
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BMessage')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('custom header contains html element', () => {
        wrapper = shallowMount(BMessage, {
            slots: {
                header: 'Custom header with <a>link</a>',
            },
        })
        expect(wrapper.find('a').exists()).toBeTruthy()
    })

    describe('message prop', () => {
        const getBody = (props: object, slots = {}) =>
            shallowMount(BMessage, { props: { title: 'Title', ...props }, slots }).find(
                part('message.body'),
            )

        it('shows the text without a slot', () => {
            expect(getBody({ message: 'Hello' }).text()).toBe('Hello')
        })

        it('shows HTML as text', () => {
            const body = getBody({ message: '<b>Hello</b>' })
            expect(body.text()).toBe('<b>Hello</b>')
            expect(body.find('b').exists()).toBe(false)
        })

        it('shows the icon next to it', () => {
            const body = getBody({ message: 'Hello', type: 'is-info', hasIcon: true })
            expect(body.find(part('message.icon-column')).exists()).toBe(true)
        })

        it('gives way to the default slot', () => {
            expect(getBody({ message: 'Hello' }, { default: 'Slot' }).text()).toBe('Slot')
        })

        it('is shown while the slot is empty', async () => {
            const wrapper = mount({
                components: { BMessage },
                data: () => ({ hasSlot: false }),
                template: '<b-message message="Hello"><b v-if="hasSlot">Slot</b></b-message>',
            })
            expect(wrapper.find(part('message.body')).text()).toBe('Hello')
            await wrapper.setData({ hasSlot: true })
            expect(wrapper.find(part('message.body')).text()).toBe('Slot')
        })

        it('has no body without a text and a slot', () => {
            expect(getBody({}).exists()).toBe(false)
            expect(getBody({ message: '' }).exists()).toBe(false)
        })
    })

    // #4110: `click` was declared in `emits` but never emitted, so a `@click`
    // listener never reached the root element
    it('passes a click listener through to the root element', async () => {
        const onClick = vi.fn()
        wrapper = shallowMount(BMessage, {
            attrs: { onClick },
            slots: { default: 'Message' },
            global: { stubs: { transition: false } },
        })
        await wrapper.find('article').trigger('click')
        expect(onClick).toHaveBeenCalledTimes(1)
        expect(onClick.mock.calls[0][0]).toBeInstanceOf(MouseEvent)
    })

    // Under vue/compat, INSTANCE_LISTENERS defaults to true and strips event
    // listeners out of $attrs, so the click listener would be lost
    it('disables INSTANCE_LISTENERS compat so the click listener falls through', () => {
        expect(BMessage.compatConfig).toEqual({ INSTANCE_LISTENERS: false })
    })
})
