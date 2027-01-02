import { shallowMount, mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import BButton from '@components/button/Button.vue'
import config, { setOptions } from '@utils/config'
import { part, stateClass } from '../../../test-adapters/parts'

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
        wrapper.find(part('button')).trigger('click')
        expect(click).toHaveBeenCalledTimes(1)
    })

    it('should show icon', () => {
        wrapper = mount(BButton, {
            props: {
                iconLeft: 'plus',
            },
        })
        expect(wrapper.find(part('icon')).exists()).toBe(true)
    })

    it('should be medium', async () => {
        await wrapper.setProps({
            size: 'is-medium',
        })
        expect(wrapper.classes()).toContain(stateClass('button', 'size:medium'))
    })

    it('should be small + icon', () => {
        wrapper = mount(BButton, {
            propsData: {
                size: 'is-small',
                iconLeft: 'plus',
            },
        })
        expect(wrapper.classes()).toContain(stateClass('button', 'size:small'))
        expect(wrapper.find(part('icon')).exists()).toBe(true)
    })

    it('should be large + icon', () => {
        wrapper = mount(BButton, {
            propsData: {
                size: 'is-large',
                iconLeft: 'plus',
            },
        })
        expect(wrapper.classes()).toContain(stateClass('button', 'size:large'))
        expect(wrapper.find(part('icon')).exists()).toBe(true)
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
        expect(wrapper.classes()).toContain(stateClass('button', 'rounded'))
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

    describe('while loading', () => {
        it('ignores clicks until it is done', async () => {
            const click = vi.fn()
            wrapper = mount(BButton, { props: { loading: true, onClick: click } })
            await wrapper.trigger('click')
            expect(click).not.toHaveBeenCalled()

            await wrapper.setProps({ loading: false })
            await wrapper.trigger('click')
            expect(click).toHaveBeenCalledTimes(1)
        })

        it('does not follow the link of a custom tag', () => {
            wrapper = mount(BButton, {
                props: { loading: true, tag: 'a' },
                attrs: { href: '#somewhere' },
            })
            const event = new MouseEvent('click', { bubbles: true, cancelable: true })
            wrapper.element.dispatchEvent(event)
            expect(event.defaultPrevented).toBe(true)
        })

        it('runs a click right after it was created, also with a stopped clock', async () => {
            vi.useFakeTimers()
            onTestFinished(() => void vi.useRealTimers())
            const click = vi.fn()
            wrapper = mount(BButton, { props: { onClick: click } })
            await wrapper.trigger('click')
            expect(click).toHaveBeenCalledTimes(1)
        })

        it('ignores listeners for the capture phase too', async () => {
            const click = vi.fn()
            wrapper = mount(BButton, {
                attrs: { onClickCapture: click },
                props: { loading: true },
            })
            await wrapper.trigger('click')
            expect(click).not.toHaveBeenCalled()

            await wrapper.setProps({ loading: false })
            await wrapper.trigger('click')
            expect(click).toHaveBeenCalledTimes(1)
        })

        it('runs a listener with .once only once, also after it was loading', async () => {
            const click = vi.fn()
            wrapper = mount(BButton, { attrs: { onClickOnce: click } })
            await wrapper.trigger('click')
            await wrapper.setProps({ loading: true })
            await wrapper.setProps({ loading: false })
            await wrapper.trigger('click')
            expect(click).toHaveBeenCalledTimes(1)
        })

        it('keeps the other events of a custom tag', async () => {
            const clickIcon = vi.fn()
            const Tag = { emits: ['click-icon'], template: '<i @focus="$emit(\'click-icon\')" />' }
            wrapper = mount(BButton, {
                props: { loading: true, tag: Tag },
                attrs: { onClickIcon: clickIcon },
            })
            await wrapper.trigger('focus')
            expect(clickIcon).toHaveBeenCalledTimes(1)
        })

        it('still lets the elements around it have the click, as with the mouse', async () => {
            const around = vi.fn()
            const parent = mount({
                components: { BButton },
                template: '<div @click="around"><b-button loading>Menu</b-button></div>',
                methods: { around },
            })
            await parent.find('button').trigger('click')
            expect(around).toHaveBeenCalledTimes(1)
        })

        it('cancels the click before a custom tag component handles it', async () => {
            const navigate = vi.fn()
            const Link = {
                methods: {
                    go: (event: Event) => {
                        if (!event.defaultPrevented) navigate()
                    },
                },
                template: '<a href="#somewhere" @click="go"><slot /></a>',
            }
            wrapper = mount(BButton, { props: { loading: true, tag: Link } })
            await wrapper.trigger('click')
            expect(navigate).not.toHaveBeenCalled()
        })

        it('says that it is busy and stays focusable', async () => {
            wrapper = mount(BButton, { props: { loading: true } })
            expect(wrapper.attributes('aria-busy')).toBe('true')
            expect(wrapper.attributes('aria-disabled')).toBe('true')
            expect(wrapper.attributes('disabled')).toBeUndefined()

            await wrapper.setProps({ loading: false })
            expect(wrapper.attributes('aria-busy')).toBeUndefined()
            expect(wrapper.attributes('aria-disabled')).toBeUndefined()
        })

        it("keeps the app's own ARIA attributes when it is not loading", () => {
            wrapper = mount(BButton, { attrs: { 'aria-disabled': 'true', 'aria-busy': 'true' } })
            expect(wrapper.attributes('aria-disabled')).toBe('true')
            expect(wrapper.attributes('aria-busy')).toBe('true')
        })
    })
})
