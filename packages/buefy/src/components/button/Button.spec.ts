import { shallowMount, mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import BButton from '@components/button/Button.vue'
import config, { setOptions } from '@utils/config'

let wrapper: VueWrapper<InstanceType<typeof BButton>>

describe('BButton', () => {
    beforeEach(() => {
        wrapper = shallowMount(BButton)
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BButton')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('emit a click event', () => {
        const click = vi.fn()
        wrapper = shallowMount(BButton, {
            props: {
                onClick: click,
            },
        })
        wrapper.find('.button').trigger('click')
        expect(click).toHaveBeenCalledTimes(1)
    })

    it('should show icon', () => {
        wrapper = mount(BButton, {
            props: {
                iconLeft: 'plus',
            },
        })
        expect(wrapper.find('.icon').exists()).toBe(true)
    })

    it('should be medium', async () => {
        await wrapper.setProps({
            size: 'is-medium',
        })
        expect(wrapper.classes()).toContain('is-medium')
    })

    it('should be small + icon', () => {
        wrapper = mount(BButton, {
            propsData: {
                size: 'is-small',
                iconLeft: 'plus',
            },
        })
        expect(wrapper.classes()).toContain('is-small')
        expect(wrapper.find('.icon').exists()).toBe(true)
    })

    it('should be large + icon', () => {
        wrapper = mount(BButton, {
            propsData: {
                size: 'is-large',
                iconLeft: 'plus',
            },
        })
        expect(wrapper.classes()).toContain('is-large')
        expect(wrapper.find('.icon').exists()).toBe(true)
    })

    it('should be rounded when default config set to true', async () => {
        setOptions(
            Object.assign(config, {
                defaultButtonRounded: true,
            }),
        )
        await wrapper.setProps({
            rounded: config.defaultButtonRounded,
        })
        expect(wrapper.classes()).toContain('is-rounded')
    })

    it('should set tag to "button" if disabled', async () => {
        await wrapper.setProps({
            tag: 'a',
        })
        expect(wrapper.vm.computedTag).toBe('a')

        wrapper = shallowMount(BButton, {
            attrs: {
                disabled: true,
            },
        })
        expect(wrapper.vm.computedTag).toBe('button')
    })

    it.each([null, false])('keeps the custom tag when disabled is %s', (disabled) => {
        wrapper = shallowMount(BButton, {
            props: { tag: 'a' },
            attrs: { disabled, href: '/somewhere' },
        })
        expect(wrapper.vm.computedTag).toBe('a')
        expect(wrapper.element.tagName).toBe('A')
        expect(wrapper.attributes('disabled')).toBeUndefined()
        expect(wrapper.attributes('href')).toBe('/somewhere')
    })

    it('does not pass disabled false to a custom tag component', () => {
        const Link = { name: 'MyLink', template: '<a><slot /></a>' }
        wrapper = mount(BButton, {
            props: { tag: Link },
            attrs: { disabled: false },
        })
        expect(wrapper.element.tagName).toBe('A')
        expect(wrapper.attributes('disabled')).toBeUndefined()
    })

    it('follows disabled changing from null to true and back', async () => {
        wrapper = shallowMount(BButton, {
            props: { tag: 'a' },
            attrs: { disabled: null },
        })
        expect(wrapper.element.tagName).toBe('A')
        await wrapper.setProps({ disabled: true } as never)
        expect(wrapper.element.tagName).toBe('BUTTON')
        expect((wrapper.element as HTMLButtonElement).disabled).toBe(true)
        await wrapper.setProps({ disabled: false } as never)
        expect(wrapper.element.tagName).toBe('A')
        expect(wrapper.attributes('disabled')).toBeUndefined()
    })

    it('keeps disabled false working on a native button', () => {
        wrapper = shallowMount(BButton, { attrs: { disabled: false } })
        expect(wrapper.element.tagName).toBe('BUTTON')
        expect((wrapper.element as HTMLButtonElement).disabled).toBe(false)
    })

    it('should set type attribute', async () => {
        await wrapper.setProps({
            nativeType: 'submit',
        })
        expect((wrapper.element as HTMLButtonElement).type).toBe('submit')
    })

    it("shouldn't set type attribute unless the tag is button", async () => {
        await wrapper.setProps({
            tag: 'a',
        })
        expect((wrapper.element as HTMLButtonElement).type).toBeFalsy()
    })

    it('should set type attribute if the tag is input', async () => {
        await wrapper.setProps({
            tag: 'input',
            nativeType: 'submit',
        })
        expect((wrapper.element as HTMLButtonElement).type).toBe('submit')
    })
})
