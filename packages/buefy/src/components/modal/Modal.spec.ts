import { transformVNodeArgs } from 'vue'
import { enableAutoUnmount, mount, shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BModal, ModalProgrammatic } from '@components/modal'
import { BSidebar } from '@components/sidebar'
import config, { setOptions } from '@utils/config'
import type { ModalCancellableOption } from '@utils/config'
import { part, stateClass } from '../../../test-adapters/parts'

let wrapper: VueWrapper<InstanceType<typeof BModal>>

// the page scroll lock is shared (#4407): a modal left open by one test would
// keep holding it in the next
enableAutoUnmount(afterEach)

describe('BModal', () => {
    beforeEach(() => {
        wrapper = shallowMount(BModal, {
            props: {
                modelValue: true,
            },
            global: {
                stubs: {
                    // intentionally stubs transition component
                    // to avoid potentially flaky snapshots
                    transition: true,
                },
            },
        })
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BModal')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('manage props validator', () => {
        const ariaRole = wrapper.vm.$options.props.ariaRole
        const ariaLabel = wrapper.vm.$options.props.ariaLabel

        expect(ariaRole.type).toBe(String)
        expect(ariaRole.validator && ariaRole.validator('d')).toBeFalsy()
        expect(ariaRole.validator && ariaRole.validator('dialog')).toBeTruthy()
        expect(ariaRole.validator && ariaRole.validator('alertdialog')).toBeTruthy()
        expect(ariaLabel.type).toBe(String)
        expect(ariaLabel.validator && ariaLabel.validator('')).toBeFalsy()
        expect(ariaLabel.validator && ariaLabel.validator('d')).toBeTruthy()
    })

    it('manage default config props values', () => {
        setOptions(
            Object.assign(config, {
                defaultModalScroll: 'keep',
            }),
        )
        wrapper = shallowMount(BModal)

        expect(wrapper.vm.scroll).toEqual(config.defaultModalScroll)
    })

    it('sets isActive when active (modelValue) prop is changed', async () => {
        await wrapper.setProps({ modelValue: false })
        expect(wrapper.vm.isActive).toBeFalsy()
    })

    it('manage cancel options', async () => {
        await wrapper.setProps({ canCancel: true })
        expect(wrapper.vm.cancelOptions).toEqual(config.defaultModalCanCancel)

        await wrapper.setProps({ canCancel: false })
        expect(wrapper.vm.cancelOptions).toEqual([])

        const options: ModalCancellableOption[] = ['escape']
        await wrapper.setProps({ canCancel: options })
        expect(wrapper.vm.cancelOptions).toEqual(options)

        wrapper.vm.close = vi.fn(() => wrapper.vm.close)
        // @ts-expect-error leave this for backward compatibility test
        wrapper.vm.cancel()
        expect(wrapper.vm.close).not.toHaveBeenCalled()
        wrapper.vm.cancel('escape')
        expect(wrapper.vm.close).toHaveBeenCalledTimes(1)
    })

    it('close on escape', async () => {
        await wrapper.setProps({ canCancel: true })
        await wrapper.setProps({ modelValue: true })
        wrapper.vm.cancel = vi.fn(() => wrapper.vm.cancel)
        const event = new KeyboardEvent('keyup', { key: 'Escape' })
        // @ts-expect-error leave this for backward compatibility test
        wrapper.vm.keyPress({})
        expect(wrapper.vm.cancel).not.toHaveBeenCalled()
        wrapper.vm.keyPress(event)
        expect(wrapper.vm.cancel).toHaveBeenCalledTimes(1)
    })

    it('emit events on close but stay active', () => {
        wrapper.vm.close()
        expect(wrapper.emitted().close).toBeTruthy()
        expect(wrapper.emitted()['update:modelValue']).toBeTruthy()
        expect(wrapper.vm.isActive).toBeTruthy()
    })

    it('should be deactivated on close if programmatic', async () => {
        await wrapper.setProps({ programmatic: true })
        wrapper.vm.close()
        expect(wrapper.vm.isActive).toBeFalsy()
    })

    describe('programmatically opened', () => {
        beforeEach(() => {
            // resets stubs introduced by @vue/test-utils
            // otherwise, every BModal becomes a stub
            transformVNodeArgs()
        })

        it('should be able to be manually closed', async () => {
            const modal = new ModalProgrammatic().open({
                content: 'content',
            })
            await modal.$nextTick() // makes sure DOM is updated
            expect(document.querySelector(part('modal'))).toBeTruthy()
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const modalProxy = (modal.$data as any).modalVNode?.component?.proxy
            const modalVm = modalProxy as InstanceType<typeof BModal>
            modal.close()
            // JSDOM has no CSS transitions; manually trigger the after-leave hook
            modalVm.afterLeave()
            await modal.$nextTick()
            expect(document.querySelector(part('modal'))).toBeFalsy()
        })
    })

    describe('container', () => {
        let modal: ReturnType<ModalProgrammatic['open']> | undefined
        const open = async (container?: string) => {
            modal = new ModalProgrammatic().open({ content: 'content', container })
            await modal.$nextTick()
            return document.querySelector(part('modal'))!
        }

        beforeEach(() => {
            transformVNodeArgs()
            document.body.innerHTML = '<main id="main"></main>'
        })

        afterEach(() => {
            modal?.$.appContext.app.unmount()
            modal = undefined
            document.body.innerHTML = ''
            setOptions({ ...config, defaultContainerElement: null })
        })

        it('is where a modal opened from code goes', async () => {
            const el = await open('#main')
            expect(el.parentElement!.id).toBe('main')
            expect(el.classList).toContain(stateClass('modal', 'inContainer'))
            modal!.$.appContext.app.unmount()
            expect(document.querySelector('#main')!.childNodes).toHaveLength(0)
        })

        it.each([undefined, '', '#missing', 'body'])('covers the page with %o', async (value) => {
            const el = await open(value)
            expect(el.parentElement).toBe(document.body)
            expect(el.classList).not.toContain(stateClass('modal', 'inContainer'))
        })

        it('does not follow defaultContainerElement', async () => {
            setOptions({ ...config, defaultContainerElement: '#main' })
            const el = await open()
            expect(el.parentElement).toBe(document.body)
            expect(el.classList).not.toContain(stateClass('modal', 'inContainer'))
        })

        it('does not hold up Escape if it can not be canceled', async () => {
            const below = mount(BModal, { props: { modelValue: true } })
            modal = new ModalProgrammatic().open({ container: '#main', canCancel: false })
            await modal.$nextTick()
            document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape' }))
            expect(below.emitted('close')).toHaveLength(1)
            below.unmount()
        })

        it.each(['modal', 'b-sidebar'])(
            'holds up Escape if its container is in a %s',
            async (overlay) => {
                const below = mount(BModal, { props: { modelValue: true } })
                document.querySelector('#main')!.classList.add(overlay)
                modal = new ModalProgrammatic().open({ container: '#main', canCancel: false })
                await modal.$nextTick()
                document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape' }))
                expect(below.emitted('close')).toBeUndefined()
                below.unmount()
            },
        )

        it('does not move a modal in a template', () => {
            const wrapper = shallowMount(BModal, {
                props: { modelValue: true, container: '#main' },
                attachTo: document.body,
            })
            expect(document.querySelector(`#main ${part('modal')}`)).toBeNull()
            expect(wrapper.find('.has-custom-container').exists()).toBe(false)
            wrapper.unmount()
        })
    })

    it('emit event on transition after-enter hook.', () => {
        wrapper.vm.afterEnter()
        expect(wrapper.emitted()['after-enter']).toBeTruthy()
    })

    it('emit event on transition after-leave hook.', async () => {
        await wrapper.setProps({ modelValue: false })
        wrapper.vm.afterLeave()
        expect(wrapper.emitted()['after-leave']).toBeTruthy()
    })

    // #4274: the root has v-if and v-show, so closing runs two leaves. The
    // second ends early when the modal reopens; JSDOM has no transitions, so
    // the hooks are called by hand in the order a browser runs them.
    describe('reopened while its leave transition runs', () => {
        beforeEach(() => {
            // an explicit scroll mode: an earlier test changes the default
            wrapper = shallowMount(BModal, {
                props: { modelValue: true, scroll: 'clip' },
                global: { stubs: { transition: true } },
            })
        })

        it('stays open and keeps the page scroll lock', async () => {
            await wrapper.setProps({ modelValue: false })
            wrapper.vm.afterLeave() // v-show leave ends
            await wrapper.setProps({ modelValue: true })
            wrapper.vm.afterLeave() // the v-if leave is finished by the reopen
            await wrapper.vm.$nextTick()

            expect(wrapper.vm.isActive).toBe(true)
            expect(wrapper.vm.destroyed).toBe(false)
            expect(wrapper.find(part('modal')).exists()).toBe(true)
            expect(document.documentElement.classList.contains('is-clipped')).toBe(true)

            await wrapper.setProps({ modelValue: false })
            expect(document.documentElement.classList.contains('is-clipped')).toBe(false)
        })

        it('emits after-leave once per close', async () => {
            await wrapper.setProps({ modelValue: false })
            wrapper.vm.afterLeave()
            wrapper.vm.afterLeave()
            expect(wrapper.emitted('after-leave')).toHaveLength(1)
        })

        it('is destroyed after closing again', async () => {
            await wrapper.setProps({ modelValue: false })
            wrapper.vm.afterLeave()
            await wrapper.setProps({ modelValue: true })
            wrapper.vm.afterLeave()
            await wrapper.setProps({ modelValue: false })
            wrapper.vm.afterLeave()
            await wrapper.vm.$nextTick()

            expect(wrapper.vm.destroyed).toBe(true)
            expect(wrapper.find(part('modal')).exists()).toBe(false)
            expect(wrapper.emitted('after-leave')).toHaveLength(2)
        })
    })

    it('should not be rendered on mounted if active and renderOnMounted are false', () => {
        const wrapper = shallowMount(BModal, {
            props: {
                modelValue: false,
                renderOnMounted: false,
            },
            global: {
                stubs: {
                    transition: false,
                },
            },
        })
        expect(wrapper.find(`${part('modal')}.is-active`).exists()).toBeFalsy()
    })

    it('should be rendered on mounted if active is false but renderOnMounted is true', () => {
        const wrapper = shallowMount(BModal, {
            props: {
                modelValue: false,
                renderOnMounted: true,
            },
            global: {
                stubs: {
                    transition: false,
                },
            },
        })
        expect(wrapper.find(part('modal')).exists()).toBe(true)
    })

    it('has the class that makes a modal visible', () => {
        const wrapper = shallowMount(BModal, {
            props: { modelValue: false, renderOnMounted: true },
            global: { stubs: { transition: false } },
        })
        expect(wrapper.find(`${part('modal')}.is-active`).exists()).toBe(true)
    })
})

describe('BModal scroll lock', () => {
    // reset before as well: the 'BModal' tests above leave an open modal's
    // is-clipped on <html>, which would make the first assertions vacuous
    const resetPageClasses = () => {
        document.documentElement.className = ''
        document.body.className = ''
        document.body.style.top = ''
    }
    beforeEach(resetPageClasses)
    afterEach(resetPageClasses)

    // Regression for #4403: unmounting a closed modal removed the scroll lock that
    // another, still open modal had applied
    it('keeps is-clipped when a closed modal unmounts under an open one', () => {
        const open = shallowMount(BModal, { props: { modelValue: true, scroll: 'clip' } })
        expect(document.documentElement.classList.contains('is-clipped')).toBe(true)

        shallowMount(BModal, { props: { modelValue: false, scroll: 'clip' } }).unmount()
        expect(document.documentElement.classList.contains('is-clipped')).toBe(true)

        open.unmount()
        expect(document.documentElement.classList.contains('is-clipped')).toBe(false)
    })

    // Regression for #4407: closing the top one of two open modals un-clipped
    // the page under the other
    it('keeps is-clipped until the last open modal closes', async () => {
        const bottom = shallowMount(BModal, { props: { modelValue: true, scroll: 'clip' } })
        const top = shallowMount(BModal, { props: { modelValue: true, scroll: 'clip' } })

        await top.setProps({ modelValue: false })
        expect(document.documentElement.classList.contains('is-clipped')).toBe(true)

        await bottom.setProps({ modelValue: false })
        expect(document.documentElement.classList.contains('is-clipped')).toBe(false)
    })

    it('keeps is-noscroll until the last open modal closes (scroll: keep)', async () => {
        const bottom = shallowMount(BModal, { props: { modelValue: true, scroll: 'keep' } })
        const top = shallowMount(BModal, { props: { modelValue: true, scroll: 'keep' } })

        await top.setProps({ modelValue: false })
        expect(document.body.classList.contains('is-noscroll')).toBe(true)

        await bottom.setProps({ modelValue: false })
        expect(document.body.classList.contains('is-noscroll')).toBe(false)
        expect(document.body.style.top).toBe('')
    })

    it('keeps is-clipped while a sidebar is still open', async () => {
        const sidebar = shallowMount(BSidebar, {
            props: { modelValue: true, overlay: true, scroll: 'clip' },
        })
        const modal = shallowMount(BModal, { props: { modelValue: true, scroll: 'clip' } })

        await modal.setProps({ modelValue: false })
        expect(document.documentElement.classList.contains('is-clipped')).toBe(true)

        await sidebar.setProps({ modelValue: false })
        expect(document.documentElement.classList.contains('is-clipped')).toBe(false)
    })

    it('keeps is-noscroll when a closed modal unmounts under an open one (scroll: keep)', () => {
        const open = shallowMount(BModal, { props: { modelValue: true, scroll: 'keep' } })
        expect(document.body.classList.contains('is-noscroll')).toBe(true)
        const top = document.body.style.top

        shallowMount(BModal, { props: { modelValue: false, scroll: 'keep' } }).unmount()
        expect(document.body.classList.contains('is-noscroll')).toBe(true)
        expect(document.body.style.top).toBe(top)

        open.unmount()
        expect(document.body.classList.contains('is-noscroll')).toBe(false)
        expect(document.body.style.top).toBe('')
    })

    it('follows a changed width', async () => {
        const modal = shallowMount(BModal, { props: { modelValue: true, width: 100 } })
        const content = modal.get('.animation-content')
        expect((content.element as HTMLElement).style.maxWidth).toBe('100px')
        await modal.setProps({ width: '50%' })
        expect((content.element as HTMLElement).style.maxWidth).toBe('50%')
    })
})
