import { beforeEach, describe, expect, it } from 'vitest'

import { mount, shallowMount, type VueWrapper } from '@vue/test-utils'
import BTag from '@components/tag/Tag.vue'
import { part, stateClass } from '../../../test-adapters/parts'

let wrapper: VueWrapper<InstanceType<typeof BTag>>

describe('BTag', () => {
    beforeEach(() => {
        wrapper = shallowMount(BTag)
    })

    it('is called', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BTag')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('emit close event when closing if not disabled', async () => {
        await wrapper.setProps({ disabled: false })

        wrapper.vm.close(new Event('test'))

        await wrapper.setProps({ disabled: true })
        wrapper.vm.close(new Event('test'))

        expect(wrapper.emitted().close).toHaveLength(1)
    })

    it('applies closeType as a class on the close button', async () => {
        await wrapper.setProps({ closable: true, closeType: 'is-danger' })

        expect(wrapper.find(part('tag.close')).classes()).toContain(
            stateClass('tag.close', 'closeType:danger'),
        )
    })

    describe.each([true, false])('closable, attached: %s', (attached) => {
        const mountTag = (props: object = {}) =>
            mount(BTag, {
                props: { closable: true, attached, ariaCloseLabel: 'Remove', ...props },
                slots: { default: 'Label' },
            })

        it('emits close on click and with the delete key', async () => {
            const tag = mountTag()
            const button = tag.find('[role="button"]')
            expect(button.attributes('aria-label')).toBe('Remove')

            await button.trigger('click')
            await button.trigger('keyup', { key: 'Delete' })

            expect(tag.emitted().close).toHaveLength(2)
            expect(tag.emitted().click).toBeUndefined()
        })

        it.each(['Enter', ' '])('emits close with the key "%s"', async (key) => {
            const tag = mountTag()
            const button = tag.find('[role="button"]').element
            const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
            button.dispatchEvent(event)

            expect(tag.emitted().close).toEqual([[event]])
            // Space would scroll the page
            expect(event.defaultPrevented).toBe(true)

            // a held key must not close the next tag, which can get the focus
            await tag.vm.$nextTick()
            button.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, repeat: true }))
            expect(tag.emitted().close).toHaveLength(1)
        })

        it('emits click for the label', async () => {
            const tag = mountTag()

            await tag
                .findAll('span')
                .find((s) => s.element.innerHTML === 'Label')!
                .trigger('click')

            expect(tag.emitted().click).toHaveLength(1)
            expect(tag.emitted().close).toBeUndefined()
        })

        it('emits nothing when disabled', async () => {
            const tag = mountTag({ disabled: true })

            for (const element of tag.findAll('span, a')) await element.trigger('click')

            expect(tag.emitted().click).toBeUndefined()
            expect(tag.emitted().close).toBeUndefined()
        })

        it('can be taken out of the tab order', () => {
            expect(mountTag().find('a').attributes('tabindex')).toBe('0')
            expect(mountTag({ tabstop: false }).find('a').attributes('tabindex')).toBeUndefined()
        })
    })

    it('shows the icon and, when attached, the close icon', () => {
        const tag = mount(BTag, {
            props: {
                attached: true,
                closable: true,
                rounded: true,
                icon: 'account',
                closeIcon: 'close-circle',
            },
        })

        expect(tag.find(`span${part('tag')} .mdi-account`).exists()).toBe(true)
        expect(tag.find(`${part('tag.close')} .mdi-close-circle`).exists()).toBe(true)
        expect(tag.find(part('tag', 'rounded')).exists()).toBe(true)
        expect(tag.find(part('tag.close', 'rounded')).exists()).toBe(true)
        expect(tag.find('a').classes()).toContain(stateClass('tag.close', 'hasCloseIcon'))
        expect(tag.find('a').classes()).not.toContain('is-delete')
    })
})
