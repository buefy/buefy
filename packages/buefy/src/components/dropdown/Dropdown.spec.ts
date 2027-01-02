import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { enableAutoUnmount, mount, shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import BDropdown from '@components/dropdown/Dropdown.vue'
import { part, stateClass } from '../../../test-adapters/parts'

// the page scroll lock is shared (#4407): a dropdown left open by one test
// would keep holding it in the next
enableAutoUnmount(afterEach)

describe('BDropdown', () => {
    const val1 = 'val1'
    const val2 = 'val2'
    let wrapper: VueWrapper<InstanceType<typeof BDropdown>>

    beforeEach(() => {
        wrapper = shallowMount(BDropdown, {
            slots: {
                trigger: '<button class="trigger">trigger</button>',
            },
        })
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BDropdown')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('manage props validator', () => {
        const position = wrapper.vm.$options.props.position

        expect(position.type).toBe(String)
        expect(position.validator && position.validator('is-top')).toBeFalsy()
        expect(position.validator && position.validator('is-top-left')).toBeTruthy()
        expect(position.validator && position.validator('is-top-right')).toBeTruthy()
        expect(position.validator && position.validator('is-bottom-left')).toBeTruthy()

        const ariaRole = wrapper.vm.$options.props.ariaRole

        expect(ariaRole.validator && ariaRole.validator('menu')).toBeTruthy()
        expect(ariaRole.validator && ariaRole.validator('list')).toBeTruthy()
        expect(ariaRole.validator && ariaRole.validator('dialog')).toBeTruthy()
        expect(ariaRole.validator && ariaRole.validator('listbox')).toBeTruthy()
        expect(ariaRole.validator && ariaRole.validator('invalid')).toBeFalsy()
    })

    it('react accordingly when changing v-model', async () => {
        const value = 'value'
        await wrapper.setProps({ modelValue: value })
        expect(wrapper.vm.selected).toBe(value)
    })

    it('emit activity when it changes', async () => {
        wrapper.vm.updateAppendToBody = vi.fn(() => wrapper.vm.updateAppendToBody)
        await wrapper.setProps({ appendToBody: true })

        await wrapper.setData({ isActive: true })
        expect(wrapper.emitted()['active-change']).toBeTruthy()

        await wrapper.vm.$nextTick()
        expect(wrapper.vm.updateAppendToBody).toHaveBeenCalled()
    })

    it('react accordingly on mouse over', async () => {
        const trigger = wrapper.find({ ref: 'trigger' })
        trigger.trigger('mouseenter')
        expect(wrapper.vm.isHoverable).toBeFalsy()

        await wrapper.setProps({ triggers: ['hover'] })
        trigger.trigger('mouseenter')
        expect(wrapper.vm.isHoverable).toBeTruthy()
    })

    it('react accordingly when new item is selected', async () => {
        wrapper.vm.selectItem(val1)
        expect(wrapper.emitted()['update:modelValue']).toHaveLength(1)
        expect(wrapper.emitted()['update:modelValue'][0]).toEqual([val1])
        expect(wrapper.emitted().change).toHaveLength(1)
        expect(wrapper.emitted().change[0]).toEqual([val1])

        await wrapper.setProps({
            triggers: ['hover'],
            closeOnClick: true,
        })

        wrapper.vm.selectItem(val2)
        expect(wrapper.emitted()['update:modelValue']).toHaveLength(2)
        expect(wrapper.emitted()['update:modelValue'][1]).toEqual([val2])
        expect(wrapper.emitted().change).toHaveLength(2)
        expect(wrapper.emitted().change[1]).toEqual([val2])

        expect(wrapper.vm.isHoverable).toBeFalsy()
    })

    it('react accordingly when same item is selected', async () => {
        // will emit only input event
        await wrapper.setProps({ modelValue: val1 })
        wrapper.vm.selectItem(val1)
        expect(wrapper.emitted()['update:modelValue']).toHaveLength(1)
        expect(wrapper.emitted()['update:modelValue'][0]).toEqual([val1])
        expect(wrapper.emitted().change).toBeUndefined()
    })

    it('react accordingly when an item is selected with multiple prop', async () => {
        await wrapper.setProps({
            multiple: true,
        })
        await wrapper.setData({
            selected: null,
        })

        // no initial value, will return an array with the only selected option
        wrapper.vm.selectItem(val1)
        expect(wrapper.emitted()['update:modelValue']).toHaveLength(1)
        expect(wrapper.emitted()['update:modelValue'][0]).toEqual([[val1]])
        expect(wrapper.emitted().change).toHaveLength(1)
        expect(wrapper.emitted().change[0]).toEqual([[val1]])

        // will return an array with the new value appended
        await wrapper.setProps({ modelValue: [val1] })
        wrapper.vm.selectItem(val2)
        expect(wrapper.emitted()['update:modelValue']).toHaveLength(2)
        expect(wrapper.emitted()['update:modelValue'][1]).toEqual([[val1, val2]])
        expect(wrapper.emitted().change).toHaveLength(2)
        expect(wrapper.emitted().change[1]).toEqual([[val1, val2]])

        // will remove the last selection since it was part of the list
        await wrapper.setProps({ modelValue: [val1, val2] })
        wrapper.vm.selectItem(val2)
        expect(wrapper.emitted()['update:modelValue']).toHaveLength(3)
        expect(wrapper.emitted()['update:modelValue'][2]).toEqual([[val1]])
        expect(wrapper.emitted().change).toHaveLength(3)
        expect(wrapper.emitted().change[2]).toEqual([[val1]])
    })

    it('manage the whitelisted items accordingly', () => {
        let el = wrapper.vm.$refs.dropdownMenu as Element
        expect(wrapper.vm.isInWhiteList(el)).toBeTruthy()

        el = (wrapper.vm.$refs.dropdownMenu as Element).querySelector(part('dropdown.content'))!
        expect(wrapper.vm.isInWhiteList(el)).toBeTruthy()

        el = wrapper.vm.$refs.trigger as Element
        expect(wrapper.vm.isInWhiteList(el)).toBeTruthy()

        el = (wrapper.vm.$refs.trigger as Element).querySelector('.trigger')!
        expect(wrapper.vm.isInWhiteList(el)).toBeTruthy()

        el = document.createElement('div')
        expect(wrapper.vm.isInWhiteList(el)).toBeFalsy()
    })

    // #4534
    it('hides the menu from screen readers only when it is not visible', async () => {
        const wrapper = mount(BDropdown, { props: { triggers: ['hover'] } })
        const menu = wrapper.get<HTMLElement>(part('dropdown.menu'))
        const expectVisible = (visible: boolean) => {
            expect(menu.element.style.display).toBe(visible ? '' : 'none')
            expect(menu.attributes('aria-hidden')).toBe(`${!visible}`)
        }
        expectVisible(false)
        await wrapper.get(part('dropdown.trigger')).trigger('mouseenter')
        expectVisible(true)
        await wrapper.trigger('mouseleave')
        expectVisible(false)
        await wrapper.setProps({ inline: true })
        expectVisible(true)
    })

    it('manage the whitelisted items accordingly without trigger (inline)', async () => {
        const trigger = wrapper.vm.$refs.trigger as Element
        expect(trigger).toBeTruthy()
        const triggerEl = trigger.querySelector('.trigger')
        expect(triggerEl).toBeTruthy()

        await wrapper.setProps({ inline: true })
        expect(wrapper.vm.$refs.trigger).toBeFalsy()

        expect(wrapper.vm.isInWhiteList(trigger)).toBeFalsy()
        expect(wrapper.vm.isInWhiteList(triggerEl)).toBeFalsy()

        const el = document.createElement('div')
        expect(wrapper.vm.isInWhiteList(el)).toBeFalsy()
    })

    it('does not search the page for a click while it is closed', () => {
        const isInWhiteList = vi.spyOn(wrapper.vm, 'isInWhiteList')
        document.body.click()
        expect(isInWhiteList).not.toHaveBeenCalled()
        wrapper.vm.isActive = true
        document.body.click()
        expect(isInWhiteList).toHaveBeenCalledOnce()
        expect(wrapper.vm.isActive).toBe(false)
    })

    it('manage clicking outside accordingly', async () => {
        const el = document.createElement('div')
        const event = new Event('click')
        vi.spyOn(event, 'target', 'get').mockReturnValue(el)

        await wrapper.setData({ isActive: true })
        wrapper.vm.clickedOutside(event)
        expect(wrapper.vm.isActive).toBeFalsy()

        await wrapper.setData({ isActive: true })
        const event2 = new Event('click')
        vi.spyOn(event2, 'target', 'get').mockReturnValue(wrapper.vm.$refs.trigger as Element)
        wrapper.vm.clickedOutside(event2)
        expect(wrapper.vm.isActive).toBeTruthy()

        await wrapper.setProps({ inline: true })
        await wrapper.setData({ isActive: true })
        wrapper.vm.clickedOutside(event)
        expect(wrapper.vm.isActive).toBeTruthy()

        await wrapper.setData({ isActive: true })
        await wrapper.setProps({ canClose: false })
        wrapper.vm.clickedOutside(event)
        expect(wrapper.vm.isActive).toBeTruthy()
    })

    it('closes completely when it becomes disabled', async () => {
        const dropdown = mount(BDropdown, { props: { mobileModal: true } })
        const isLocked = () => document.documentElement.classList.contains('is-clipped-touch')
        dropdown.vm.isActive = true
        await dropdown.vm.$nextTick()
        expect(isLocked()).toBe(true)

        await dropdown.setProps({ disabled: true })
        expect(dropdown.vm.isActive).toBe(false)
        expect(isLocked()).toBe(false)
        expect(dropdown.emitted('active-change')).toEqual([[true], [false]])

        await dropdown.setProps({ disabled: false })
        expect(dropdown.vm.isOpen).toBe(false)
        dropdown.unmount()
    })

    it('does not open after it became disabled', async () => {
        vi.useFakeTimers()
        const dropdown = mount(BDropdown)
        await dropdown.get(part('dropdown.trigger')).trigger('click') // opens later
        await dropdown.setProps({ disabled: true })
        vi.runAllTimers()
        expect(dropdown.vm.isActive).toBe(false)
        dropdown.unmount()
        vi.useRealTimers()
    })

    it('closes a menu that a hover opened when it becomes disabled', async () => {
        const dropdown = mount(BDropdown, { props: { triggers: ['hover'] } })
        await dropdown.get(part('dropdown.trigger')).trigger('mouseenter')
        expect(dropdown.vm.isOpen).toBe(true)
        await dropdown.setProps({ disabled: true })
        await dropdown.setProps({ disabled: false })
        expect(dropdown.vm.isOpen).toBe(false)
        expect(dropdown.emitted('active-change')).toEqual([[true], [false]])
        dropdown.unmount()
    })

    it('closes completely when it becomes inline', async () => {
        const dropdown = mount(BDropdown, { props: { mobileModal: true } })
        const isLocked = () => document.documentElement.classList.contains('is-clipped-touch')
        dropdown.vm.isActive = true
        await dropdown.vm.$nextTick()
        expect(isLocked()).toBe(true)

        await dropdown.setProps({ inline: true })
        expect(isLocked()).toBe(false)
        expect(dropdown.emitted('active-change')).toEqual([[true], [false]])

        await dropdown.setProps({ inline: false })
        expect(dropdown.vm.isOpen).toBe(false)
        expect(isLocked()).toBe(false)
        dropdown.unmount()
    })

    it('does not open after it became inline', async () => {
        vi.useFakeTimers()
        const dropdown = mount(BDropdown)
        await dropdown.get(part('dropdown.trigger')).trigger('click') // opens later
        await dropdown.setProps({ inline: true })
        vi.runAllTimers()
        expect(dropdown.vm.isActive).toBe(false)
        dropdown.unmount()
        vi.useRealTimers()
    })

    it('closes a menu that a hover opened when it becomes inline', async () => {
        const dropdown = mount(BDropdown, { props: { triggers: ['hover'] } })
        await dropdown.get(part('dropdown.trigger')).trigger('mouseenter')
        await dropdown.setProps({ inline: true })
        await dropdown.setProps({ inline: false })
        expect(dropdown.vm.isOpen).toBe(false)
        dropdown.unmount()
    })

    it('locks the page only while it is a modal on phones', async () => {
        const dropdown = mount(BDropdown, { props: { mobileModal: false } })
        const isLocked = () => document.documentElement.classList.contains('is-clipped-touch')
        dropdown.vm.isActive = true
        await dropdown.setProps({ mobileModal: true })
        expect(isLocked()).toBe(true)
        await dropdown.setProps({ mobileModal: false })
        expect(isLocked()).toBe(false)
        dropdown.unmount()
    })

    it('close on escape', async () => {
        await wrapper.setData({ isActive: true })
        const event = new KeyboardEvent('keyup', { key: 'Escape' })
        wrapper.vm.keyPress({})
        wrapper.vm.keyPress(event)
        expect(wrapper.vm.isActive).toBeFalsy()

        await wrapper.setData({ isActive: true })
        await wrapper.setProps({ canClose: ['click'] })
        wrapper.vm.keyPress(event)
        expect(wrapper.vm.isActive).toBeTruthy()
    })

    it('manage toggle function accordingly', async () => {
        await wrapper.setProps({ disabled: true })
        await wrapper.setData({ isActive: true })
        wrapper.vm.toggle()
        expect(wrapper.vm.isActive).toBeTruthy()

        await wrapper.setProps({ disabled: false })
        wrapper.vm.toggle()
        expect(wrapper.vm.isActive).toBeFalsy()

        vi.useFakeTimers()
        vi.spyOn(global, 'setTimeout')
        await wrapper.setData({ isActive: false })
        wrapper.vm.toggle()
        await wrapper.vm.$nextTick()
        expect(setTimeout).toHaveBeenCalled()
        expect(wrapper.vm.isActive).toBeFalsy()
        vi.advanceTimersByTime(1)
        expect(wrapper.vm.isActive).toBeTruthy()
        vi.useRealTimers()
    })

    it('reset events before destroy', () => {
        document.removeEventListener = vi.fn()

        wrapper.unmount()

        expect(document.removeEventListener).toBeCalledWith('click', expect.any(Function))
        expect(document.removeEventListener).toBeCalledWith('keyup', expect.any(Function))
    })

    it('removes is-clipped-touch on unmount while dropdown is open', async () => {
        // Simulate dropdown open in mobile-modal mode (mobileModal defaults to
        // true) so the isActive watcher calls handleScroll(), which adds
        // is-clipped-touch to the html element.  Then destroy the component
        // (e.g. route navigation) without closing it first.  The class must be
        // removed so that scrolling is not permanently locked.
        await wrapper.setData({ isActive: true })
        // The isActive watcher triggers handleScroll() which adds the class.
        expect(document.documentElement.classList.contains('is-clipped-touch')).toBe(true)

        wrapper.unmount()

        expect(document.documentElement.classList.contains('is-clipped-touch')).toBe(false)
    })

    it('unmounts with append-to-body before it was ever mounted', async () => {
        // Rendered and unmounted within one scheduler flush, the dropdown runs
        // beforeUnmount without mounted, so it never created _bodyEl.  Hiding
        // it again while it is being mounted makes that happen.
        const Parent = defineComponent({
            data: () => ({ open: false }),
            render() {
                if (!this.open) return h('div')
                return h('div', [
                    h(
                        BDropdown,
                        {
                            appendToBody: true,
                            onVnodeBeforeMount: () => {
                                this.open = false
                            },
                        },
                        { trigger: () => h('button', 'trigger') },
                    ),
                ])
            },
        })
        const errorHandler = vi.fn()
        const parent = mount(Parent, { global: { config: { errorHandler } } })
        const bodyChildren = document.body.childElementCount

        await parent.setData({ open: true })

        expect(parent.vm.open).toBe(false)
        expect(errorHandler).not.toHaveBeenCalled()
        expect(document.body.childElementCount).toBe(bodyChildren)
        parent.unmount()
    })

    it('removes and forgets its body element on unmount with append-to-body', () => {
        const bodyChildren = document.body.childElementCount
        const dropdown = mount(BDropdown, {
            props: { appendToBody: true },
            slots: { trigger: '<button>trigger</button>' },
        })
        const bodyEl = dropdown.vm.$data._bodyEl
        expect(bodyEl).toBeDefined()
        expect(document.body.contains(bodyEl!)).toBe(true)

        dropdown.unmount()

        expect(document.body.contains(bodyEl!)).toBe(false)
        expect(dropdown.vm.$data._bodyEl).toBeUndefined()
        expect(document.body.childElementCount).toBe(bodyChildren)
    })
})

describe('BDropdown toggle()', () => {
    const wait = () => new Promise((resolve) => setTimeout(resolve, 5))

    it('stays open if something else opens it in the meantime', async () => {
        const { vm } = shallowMount(BDropdown)
        vm.toggle()
        vm.isActive = true
        await wait()
        expect(vm.isActive).toBe(true)
    })

    it('does not open after it is unmounted', async () => {
        const wrapper = shallowMount(BDropdown)
        wrapper.vm.toggle()
        wrapper.vm.toggle()
        wrapper.unmount()
        await wait()
        expect(wrapper.vm.isActive).toBe(false)
    })
})

describe('BDropdown is-clipped-touch', () => {
    afterEach(() => {
        document.documentElement.className = ''
    })

    // Regression for #4403: unmounting a closed dropdown removed the
    // is-clipped-touch lock that another, still open dropdown had applied
    it('keeps is-clipped-touch when a closed dropdown unmounts under an open one', async () => {
        const open = shallowMount(BDropdown)
        await open.setData({ isActive: true })
        expect(document.documentElement.classList.contains('is-clipped-touch')).toBe(true)

        shallowMount(BDropdown).unmount()
        expect(document.documentElement.classList.contains('is-clipped-touch')).toBe(true)

        open.unmount()
        expect(document.documentElement.classList.contains('is-clipped-touch')).toBe(false)
    })

    // Regression for #4407: closing one of two open dropdowns unlocked the page
    // under the other
    it('keeps is-clipped-touch until the last open dropdown closes', async () => {
        const first = shallowMount(BDropdown)
        const second = shallowMount(BDropdown)
        await first.setData({ isActive: true })
        await second.setData({ isActive: true })

        await second.setData({ isActive: false })
        expect(document.documentElement.classList.contains('is-clipped-touch')).toBe(true)

        await first.setData({ isActive: false })
        expect(document.documentElement.classList.contains('is-clipped-touch')).toBe(false)
        first.unmount()
        second.unmount()
    })
})

describe('BDropdown automatic position (#3037)', () => {
    let wrapper: VueWrapper<InstanceType<typeof BDropdown>>
    let resizeMenu: () => void

    /** Places a 40px trigger `top` pixels from the top of a 600px window. */
    async function open(top: number, menuHeight: number, props = {}) {
        wrapper = mount(BDropdown, { attachTo: document.body, props })
        const { trigger, dropdownMenu } = wrapper.vm.$refs as Record<string, HTMLElement>
        vi.spyOn(trigger, 'getBoundingClientRect').mockImplementation(
            () => ({ top, bottom: top + 40, left: 0 }) as DOMRect,
        )
        vi.spyOn(dropdownMenu, 'offsetHeight', 'get').mockImplementation(() => menuHeight)
        vi.spyOn(dropdownMenu, 'clientHeight', 'get').mockImplementation(() => menuHeight)
        wrapper.vm.isActive = true
        await nextTick()
        await nextTick()
        return {
            classes: () => wrapper.classes(),
            menuTop: () => dropdownMenu.style.top,
            setMenuHeight: (value: number) => (menuHeight = value),
            setTop: (value: number) => (top = value),
        }
    }

    beforeEach(() => {
        vi.stubGlobal('innerHeight', 600)
        vi.stubGlobal(
            'ResizeObserver',
            class {
                constructor(callback: () => void) {
                    resizeMenu = callback
                }
                observe() {}
                disconnect() {
                    resizeMenu = () => {}
                }
            },
        )
    })

    afterEach(() => {
        wrapper.unmount()
        vi.unstubAllGlobals()
        vi.restoreAllMocks()
    })

    it.each([
        ['down when it fits below', 100, 300, 'bottom'],
        ['up when it only fits above', 500, 300, 'top'],
        ['up when it fits nowhere but there is more room above', 400, 1000, 'top'],
        ['down when it fits nowhere and there is more room below', 200, 1000, 'bottom'],
    ])('opens %s', async (_, top, height, side) => {
        const right = await open(top, height, { position: 'is-auto-right' })
        expect(right.classes()).toContain(stateClass('dropdown', `position:${side}-right`))
        wrapper.unmount()
        const left = await open(top, height, { position: 'is-auto-left' })
        expect(left.classes()).toContain(stateClass('dropdown', `position:${side}-left`))
        expect(left.classes()).not.toContain(stateClass('dropdown', 'position:auto-left'))
    })

    it.each([undefined, 'bottom-left', 'top-right'])('leaves %s alone', async (side) => {
        const { classes } = await open(500, 300, { position: side && `is-${side}` })
        const sides = classes().filter((name) => /^(is-|position:)(top|bottom)/.test(name))
        expect(sides).toEqual(side ? [stateClass('dropdown', `position:${side}`)] : [])
    })

    it('places a menu appended to the body on the chosen side', async () => {
        const props = { position: 'is-auto-right', appendToBody: true }
        expect((await open(500, 300, props)).menuTop()).toBe('200px')
        wrapper.unmount()
        expect((await open(100, 300, props)).menuTop()).not.toBe('-200px')
    })

    it('keeps its side but stays attached when its content grows', async () => {
        const menu = await open(500, 300, { position: 'is-auto-right', appendToBody: true })
        menu.setMenuHeight(340)
        resizeMenu()
        await nextTick()
        expect(menu.menuTop()).toBe('160px')
        expect(menu.classes()).toContain(stateClass('dropdown', 'position:top-right'))
    })

    it('chooses again when the window is resized, but only while open', async () => {
        const menu = await open(100, 300, { position: 'is-auto-right' })
        menu.setTop(500)
        window.dispatchEvent(new Event('resize'))
        await nextTick()
        expect(menu.classes()).toContain(stateClass('dropdown', 'position:top-right'))

        wrapper.vm.isActive = false
        await nextTick()
        menu.setTop(100)
        window.dispatchEvent(new Event('resize'))
        await nextTick()
        expect(menu.classes()).toContain(stateClass('dropdown', 'position:top-right'))
    })

    it('stops listening when it is unmounted while open', async () => {
        await open(100, 300, { position: 'is-auto-right' })
        const remove = vi.spyOn(window, 'removeEventListener')
        wrapper.unmount()
        expect(remove).toHaveBeenCalledWith('resize', expect.any(Function))
    })

    it('is only modal as a dialog', async () => {
        const wrapper = shallowMount(BDropdown, { props: { ariaRole: 'dialog' } })
        const content = wrapper.get(part('dropdown.content'))
        expect(content.attributes('aria-modal')).toBe('true')
        await wrapper.setProps({ ariaRole: 'menu' })
        expect(content.attributes('aria-modal')).toBeUndefined()
        await wrapper.setProps({ ariaRole: 'dialog', inline: true })
        expect(content.attributes('aria-modal')).toBeUndefined()
    })
})
