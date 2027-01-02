import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BModal from '@components/modal/Modal.vue'
import BNavbar from '@components/navbar/Navbar.vue'
import BNavbarItem from '@components/navbar/NavbarItem.vue'
import { part, stateClass } from '../../../test-adapters/parts'

describe('BNavbar', () => {
    let wrapper: VueWrapper<InstanceType<typeof BNavbar>>
    beforeEach(() => {
        wrapper = mount(BNavbar)
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BNavbar')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('should have a nav tag', () => {
        expect(wrapper.find('nav').exists()).toBeTruthy()
    })

    it('should emmit the sync event when the burger menu was clicked', async () => {
        const anchorTag = wrapper.find(part('navbar.burger'))
        await anchorTag.trigger('click')
        const valueEmitted = wrapper.emitted()['update:modelValue'][0]
        expect(valueEmitted).toContainEqual(true)
        expect(wrapper.vm.isOpened).toBe(true)
    })

    it('toggles the burger once with Space', async () => {
        const burger = wrapper.find(part('navbar.burger'))
        await burger.trigger('keydown', { key: ' ' })
        await burger.trigger('keyup', { key: ' ' })
        expect(wrapper.emitted('update:modelValue')).toEqual([[true]])
        expect(burger.attributes('aria-expanded')).toBe('true')
    })

    it('should have the is-active class when we set the active prop manually', async () => {
        const navBar = mount(BNavbar)
        await navBar.setProps({ modelValue: true })
        const menuContainer = navBar.find(part('navbar.menu'))
        expect(menuContainer.classes(stateClass('navbar.menu', 'open'))).toBe(true)
    })

    it('should wrap the slots into a wrapper when we set the wrapperClass prop', () => {
        const navBar = mount(BNavbar, {
            props: {
                wrapperClass: 'container',
            },
        })

        expect(navBar.find('.container').exists()).toBe(true)
    })

    it('manage closing the menu as expected', async () => {
        wrapper.vm.emitUpdateParentEvent = vi.fn()

        await wrapper.setProps({
            modelValue: true,
            closeOnClick: false,
        })
        wrapper.vm.closeMenu()

        await wrapper.setProps({
            modelValue: true,
            closeOnClick: true,
        })
        wrapper.vm.closeMenu()

        expect(wrapper.vm.internalIsActive).toBeFalsy()
        expect(wrapper.vm.emitUpdateParentEvent).toHaveBeenCalledTimes(1)
    })

    it('set body classes as expected', async () => {
        wrapper.vm.setBodyClass = vi.fn(() => wrapper.vm.setBodyClass)

        await wrapper.setProps({ fixedTop: true })
        expect(wrapper.vm.setBodyClass).toHaveBeenCalled()

        await wrapper.setProps({ fixedTop: false, fixedBottom: true })
        expect(wrapper.vm.setBodyClass).toHaveBeenCalled()
    })
})

describe('BNavbar body classes', () => {
    const bodyClasses = () => Array.from(document.body.classList)

    afterEach(() => {
        document.body.className = ''
    })

    // Regression for #4403: a spaced fixed navbar adds two body classes but only
    // one was removed on unmount
    it.each([
        { side: 'fixedTop', classes: ['has-navbar-fixed-top', 'has-spaced-navbar-fixed-top'] },
        {
            side: 'fixedBottom',
            classes: ['has-navbar-fixed-bottom', 'has-spaced-navbar-fixed-bottom'],
        },
    ])('removes every body class of a spaced $side navbar on unmount', ({ side, classes }) => {
        const wrapper = mount(BNavbar, { props: { [side]: true, spaced: true } })
        expect(bodyClasses()).toEqual(expect.arrayContaining(classes))

        wrapper.unmount()
        expect(bodyClasses()).toEqual([])
    })

    it('reacts to fixed-bottom changing after mount', async () => {
        const wrapper = mount(BNavbar)
        await wrapper.setProps({ fixedBottom: true })
        expect(bodyClasses()).toContain('has-navbar-fixed-bottom')

        await wrapper.setProps({ fixedBottom: false })
        expect(bodyClasses()).not.toContain('has-navbar-fixed-bottom')
        wrapper.unmount()
    })

    it('reacts to spaced changing after mount', async () => {
        const wrapper = mount(BNavbar, { props: { fixedTop: true } })
        await wrapper.setProps({ spaced: true })
        expect(bodyClasses()).toContain('has-spaced-navbar-fixed-top')

        await wrapper.setProps({ spaced: false })
        expect(bodyClasses()).not.toContain('has-spaced-navbar-fixed-top')
        wrapper.unmount()
    })
})

describe('BNavbar invalid fixed-top + fixed-bottom', () => {
    afterEach(() => {
        document.body.className = ''
    })

    it('removes the classes of both sides on unmount', async () => {
        const wrapper = mount(BNavbar, {
            props: { fixedBottom: true, spaced: true },
            global: { config: { errorHandler: () => {} } },
        })
        // setting both is invalid and throws in the watcher, but unmount must
        // still clean up every class that was added
        await wrapper.setProps({ fixedTop: true })
        wrapper.unmount()
        expect(Array.from(document.body.classList)).toEqual([])
    })
})

// jsdom has no layout, so the menu counts as hidden. The rest is in test-browser/navbar-escape.spec.ts
describe('BNavbar focus with Escape', () => {
    const Page = {
        components: { BNavbar, BNavbarItem },
        props: { open: { type: Boolean, default: true }, closeOnClick: { default: true } },
        template: `<div><b-navbar :model-value="open" :close-on-click="closeOnClick"><template #start>
            <b-navbar-item class="a" href="#">A</b-navbar-item>
            <b-navbar-item class="b" href="#">B</b-navbar-item>
        </template></b-navbar><button class="outside" /></div>`,
    }

    it.each([
        ['goes to the burger', {}, '.b', part('navbar.burger')],
        ['stays outside of the menu', {}, '.outside', '.outside'],
        ['stays if the menu was not open', { open: false }, '.b', '.b'],
        ['stays without close-on-click', { closeOnClick: false }, '.b', '.b'],
    ])('%s', async (_, props, from, to) => {
        const wrapper = mount(Page, { props, attachTo: document.body })
        wrapper.find<HTMLElement>(from).element.focus()
        await wrapper.find(from).trigger('keyup', { key: 'Escape' })
        await flushPromises()
        expect(document.activeElement).toBe(wrapper.find(to).element)
        wrapper.unmount()
    })
})

describe('BNavbar with Escape and a modal', () => {
    const pressEscape = async () => {
        document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape' }))
        await flushPromises()
    }
    const mountPage = (template: string, data: object) =>
        mount(
            { components: { BModal, BNavbar, BNavbarItem }, template, data: () => data },
            { attachTo: document.body },
        )
    // jsdom has no sizes, and a menu only folds where the burger is visible
    beforeEach(() => {
        vi.spyOn(document.defaultView!.HTMLElement.prototype, 'getClientRects').mockImplementation(
            function (this: HTMLElement) {
                const isBurger = this.matches(part('navbar.burger'))
                return (isBurger ? [new DOMRect(0, 0, 1, 1)] : []) as unknown as DOMRectList
            },
        )
    })
    afterEach(() => vi.restoreAllMocks())
    const item = '<b-navbar-item href="#">A</b-navbar-item>'
    const navbar = (slot: string) =>
        `<b-navbar v-model="open"><template #start>${slot}</template></b-navbar>`

    it('folds only when the modal is closed', async () => {
        const wrapper = mountPage(`<div><b-modal v-model="show" />${navbar(item + item)}</div>`, {
            show: true,
            open: true,
        })
        await pressEscape()
        expect(wrapper.vm.$data).toEqual({ show: false, open: true })
        await pressEscape()
        expect(wrapper.vm.$data).toEqual({ show: false, open: false })
        expect(wrapper.findComponent(BNavbar).emitted('update:modelValue')).toEqual([[false]])
        wrapper.unmount()
    })

    it.each([
        ['folds first', item, [true, false]],
        ['does not keep the modal open without an item', '<a href="#">A</a>', [false, true]],
    ])('in a modal %s', async (_, slot, [show, open]) => {
        const wrapper = mountPage(`<b-modal v-model="show">${navbar(slot)}</b-modal>`, {
            show: true,
            open: true,
        })
        await flushPromises()
        await pressEscape()
        expect(wrapper.vm.$data).toEqual({ show, open })
        wrapper.unmount()
    })
})
