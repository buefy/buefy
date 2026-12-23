import { shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BMessage from '@components/message/Message.vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'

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
