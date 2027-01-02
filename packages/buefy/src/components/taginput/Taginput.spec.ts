import { shallowMount, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick, reactive } from 'vue'
import BTaginput from '@components/taginput/Taginput.vue'
import BTag from '@components/tag/Tag.vue'
import { part } from '../../../test-adapters/parts'

describe('BTaginput', () => {
    it('is called', () => {
        const wrapper = shallowMount(BTaginput)
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BTaginput')
    })

    it('render correctly', () => {
        const wrapper = shallowMount(BTaginput)
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('no display counter when hasCounter property set for false', async () => {
        const wrapper = shallowMount(BTaginput, {
            props: { maxlength: 100 },
        })
        expect(wrapper.find(part('taginput.counter')).exists()).toBeTruthy()

        await wrapper.setProps({ hasCounter: false })
        expect(wrapper.find(part('taginput.counter')).exists()).toBeFalsy()
    })

    it('should send close-type prop to BTag component properly', () => {
        const value = ['Test Value']
        const closeType = 'is-danger'
        const wrapper = shallowMount(BTaginput, {
            props: { modelValue: value, closeType },
        })
        const Tag = wrapper.findComponent(BTag)
        expect(Tag.attributes('closetype')).toBe(closeType)
    })

    it('should listen Autocomplete events', async () => {
        let firedHeader = false
        let firedFooter = false
        const wrapper = mount(BTaginput, {
            props: {
                autocomplete: true,
                iconRight: 'close-circle',
                iconRightClickable: true,
                selectableHeader: true,
                selectableFooter: true,
                data: ['Frank', 'Eddy', 'Howard'],
                onIconRightClick: () => {
                    wrapper.vm.tags = []
                },
                onSelectHeader: () => {
                    firedHeader = true
                },
                onSelectFooter: () => {
                    firedFooter = true
                },
            },
            slots: {
                header: '<h1>SLOT HEADER</h1>',
                footer: '<h1>SLOT FOOTER</h1>',
            },
        })

        const $input = wrapper.find('input')
        const $iconRight = wrapper.find(part('input.icon', 'side:right'))
        const $dropdownItemHeader = wrapper.find(part('autocomplete.header'))
        const $dropdownItemFooter = wrapper.find(part('autocomplete.footer'))

        $input.trigger('focus')
        $input.setValue('Frank')
        await wrapper.vm.$nextTick()

        $input.trigger('keydown', { key: 'Down' })
        $input.trigger('keydown', { key: 'Down' })
        $input.trigger('keydown', { key: 'Enter' })
        await wrapper.vm.$nextTick()

        expect(wrapper.vm.tags).toHaveLength(1)

        $iconRight.trigger('click')
        await wrapper.vm.$nextTick()

        $dropdownItemHeader.trigger('click')
        $dropdownItemFooter.trigger('click')

        expect(wrapper.vm.tags).toHaveLength(0)
        expect(firedHeader).toBeTruthy()
        expect(firedFooter).toBeTruthy()
    })

    it('adds a tag once when Tab confirms it and then blurs the input (#4378)', async () => {
        const wrapper = mount(BTaginput, {
            props: { allowDuplicates: true },
            attachTo: document.body,
        })
        const input = wrapper.find('input')
        await input.setValue('Auckland')
        // In a browser, Tab fires keydown and then moves the focus (blur)
        await input.trigger('keydown', { key: 'Tab' })
        await input.trigger('blur')

        expect(wrapper.vm.tags).toEqual(['Auckland'])
        expect(wrapper.emitted('add')).toEqual([['Auckland']])
        wrapper.unmount()
    })

    // #4097: with autocomplete and allow-new, a confirm key added both the
    // typed text and the hovered option
    describe('with autocomplete and allow-new', () => {
        const mountTaginput = (props = {}) =>
            mount(BTaginput, {
                props: {
                    data: ['Andrew', 'Anna'],
                    autocomplete: true,
                    allowNew: true,
                    ...props,
                },
                attachTo: document.body,
            })

        it.each(['Enter', 'Tab', ','])(
            'adds only the hovered option when %s confirms it',
            async (key) => {
                const wrapper = mountTaginput()
                const input = wrapper.find('input')
                await input.trigger('focus')
                await input.setValue('An')
                await input.trigger('keydown', { key: 'ArrowDown' })
                await input.trigger('keydown', { key })

                expect(wrapper.vm.tags).toEqual(['Andrew'])
                expect(wrapper.emitted('add')).toEqual([['Andrew']])
                wrapper.unmount()
            },
        )

        it('adds the typed text in an emptied list', async () => {
            const data = reactive(['Andrew', 'Anna'])
            const wrapper = mountTaginput({ data })
            const input = wrapper.find('input')
            await input.trigger('focus')
            await input.setValue('An')
            await input.trigger('keydown', { key: 'ArrowDown' })
            data.splice(0)
            await nextTick()
            await input.trigger('keydown', { key: 'Enter' })

            expect(wrapper.vm.tags).toEqual(['An'])
            wrapper.unmount()
        })

        it('adds the typed text when no option is hovered', async () => {
            const wrapper = mountTaginput()
            const input = wrapper.find('input')
            await input.trigger('focus')
            await input.setValue('An')
            await input.trigger('keydown', { key: 'Enter' })

            expect(wrapper.vm.tags).toEqual(['An'])
            wrapper.unmount()
        })

        it.each(['Enter', 'Tab', ','])(
            'adds the typed text with %s after Escape has closed the list (#4710)',
            async (key) => {
                const wrapper = mountTaginput()
                const input = wrapper.find('input')
                await input.trigger('focus')
                await input.setValue('An')
                await input.trigger('keydown', { key: 'ArrowDown' })
                await input.trigger('keydown', { key: 'Escape' })
                await input.trigger('keydown', { key })

                expect(wrapper.vm.tags).toEqual(['An'])
                wrapper.unmount()
            },
        )

        it('adds only the first option with keep-first', async () => {
            const wrapper = mountTaginput({ keepFirst: true, data: [] })
            const input = wrapper.find('input')
            await input.trigger('focus')
            await input.setValue('An')
            // keep-first hovers the first option once the filtered data arrives
            await wrapper.setProps({ data: ['Andrew', 'Anna'] })
            // the data watcher and selectFirstOption each wait a tick
            await nextTick()
            await nextTick()
            await input.trigger('keydown', { key: 'Enter' })

            expect(wrapper.vm.tags).toEqual(['Andrew'])
            wrapper.unmount()
        })
    })

    // #4063: with nothing to pre-select, clicking outside lost the typed text
    describe('when clicking outside', () => {
        const typeAndClickOutside = async (props = {}, text = 'Zed') => {
            const wrapper = mount(BTaginput, {
                props: {
                    data: [],
                    autocomplete: true,
                    allowNew: true,
                    keepFirst: true,
                    ...props,
                },
                attrs: { selectOnClickOutside: true },
                attachTo: document.body,
            })
            const input = wrapper.find('input')
            await input.trigger('focus')
            await input.setValue(text)
            await input.trigger('blur')
            document.body.click()
            await nextTick()
            return wrapper
        }

        it('adds the typed text when no option matches', async () => {
            const wrapper = await typeAndClickOutside()

            expect(wrapper.vm.tags).toEqual(['Zed'])
            expect(wrapper.emitted('add')).toEqual([['Zed']])
            wrapper.unmount()
        })

        // a click on a label also fires a click on its control, before addTag
        // clears the input text on the next frame
        it('adds the typed text once when a label is clicked', async () => {
            const label = document.createElement('label')
            label.innerHTML = '<input type="checkbox">'
            document.body.appendChild(label)
            const wrapper = mount(BTaginput, {
                props: {
                    autocomplete: true,
                    allowNew: true,
                    keepFirst: true,
                    allowDuplicates: true,
                },
                attrs: { selectOnClickOutside: true },
                attachTo: document.body,
            })
            const input = wrapper.find('input')
            await input.trigger('focus')
            await input.setValue('Zed')
            await input.trigger('blur')
            label.click()
            await nextTick()

            expect(wrapper.vm.tags).toEqual(['Zed'])
            expect(wrapper.emitted('add')).toEqual([['Zed']])
            wrapper.unmount()
            label.remove()
        })

        // templates usually write the attribute hyphenated and without a value
        it('accepts a valueless select-on-click-outside attribute', async () => {
            const wrapper = mount(
                {
                    components: { BTaginput },
                    template: `<b-taginput
                        autocomplete allow-new keep-first select-on-click-outside />`,
                },
                { attachTo: document.body },
            )
            const input = wrapper.find('input')
            await input.trigger('focus')
            await input.setValue('Zed')
            await input.trigger('blur')
            document.body.click()
            await nextTick()

            expect(wrapper.findComponent(BTaginput).vm.tags).toEqual(['Zed'])
            wrapper.unmount()
        })

        it.each([
            ['without allow-new', { allowNew: false }],
            ['without keep-first', { keepFirst: false }],
        ])('adds nothing %s', async (_, props) => {
            const wrapper = await typeAndClickOutside(props)

            expect(wrapper.vm.tags).toEqual([])
            wrapper.unmount()
        })

        it('adds the typed text, not a hidden option (#4710)', async () => {
            const wrapper = mount(BTaginput, {
                props: { data: ['Zeb'], autocomplete: true, allowNew: true, keepFirst: true },
                attrs: { selectOnClickOutside: true },
                attachTo: document.body,
            })
            const input = wrapper.find('input')
            await input.trigger('focus')
            await input.setValue('Ze')
            await input.trigger('keydown', { key: 'ArrowDown' })
            await input.trigger('keydown', { key: 'Escape' })
            await input.trigger('blur')
            document.body.click()
            await nextTick()

            expect(wrapper.vm.tags).toEqual(['Ze'])
            wrapper.unmount()
        })

        it.each(['disabled', 'fieldset'])('adds nothing to a disabled input: %s', async (how) => {
            const fieldset = document.createElement('fieldset')
            document.body.append(fieldset)
            const wrapper = mount(BTaginput, {
                props: { data: ['Zeb'], autocomplete: true, allowNew: true, keepFirst: true },
                attrs: { selectOnClickOutside: true },
                attachTo: fieldset,
            })
            const input = wrapper.find('input')
            await input.trigger('focus')
            await input.setValue('Ze')
            await input.trigger('keydown', { key: 'Escape' })
            await input.trigger('blur')
            if (how === 'fieldset') fieldset.disabled = true
            else await wrapper.setProps({ disabled: true })
            document.body.click()
            await nextTick()

            expect(wrapper.vm.tags).toEqual([])
            wrapper.unmount()
            fieldset.remove()
        })

        it('adds nothing for blank text', async () => {
            const wrapper = await typeAndClickOutside({}, '   ')

            expect(wrapper.vm.tags).toEqual([])
            wrapper.unmount()
        })
    })

    it('adds separated tags once when Tab confirms them and then blurs the input (#4378)', async () => {
        const wrapper = mount(BTaginput, {
            props: { allowDuplicates: true, onPasteSeparators: [';'] },
            attachTo: document.body,
        })
        const input = wrapper.find('input')
        await input.setValue('1;2;3')
        await input.trigger('keydown', { key: 'Tab' })
        await input.trigger('blur')

        expect(wrapper.vm.tags).toEqual(['1', '2', '3'])
        wrapper.unmount()
    })

    // #4123: the title rendered as the text "false" without ellipsis
    it.each([
        [false, null],
        [true, 'Auckland'],
    ])('sets the tag title only with ellipsis (ellipsis: %s)', (ellipsis, title) => {
        // shallow, so Autocomplete does not register its document listeners
        const wrapper = shallowMount(BTaginput, {
            props: { modelValue: ['Auckland'], ellipsis },
            global: { stubs: { BTag: false } },
        })
        expect(wrapper.findComponent(BTag).attributes('title') ?? null).toBe(title)
        wrapper.unmount()
    })

    describe('with fallthrough attributes', () => {
        const attrs = {
            class: 'fallthrough-class',
            style: 'font-size: 2rem;',
            id: 'fallthrough-id',
        }

        it('should apply class, style, and id to the root <div> element if compatFallthrough is true (default)', () => {
            const wrapper = shallowMount(BTaginput, { attrs })

            const root = wrapper.find(part('taginput'))
            expect(root.classes(attrs.class)).toBe(true)
            expect(root.attributes('style')).toBe(attrs.style)
            expect(root.attributes('id')).toBe(attrs.id)

            const autocomplete = wrapper.findComponent({ ref: 'autocomplete' })
            expect(autocomplete.classes(attrs.class)).toBe(false)
            expect(autocomplete.attributes('style')).toBeUndefined()
            expect(autocomplete.attributes('id')).toBeUndefined()
        })

        it('should apply class, style, and id to the underlying <b-autocomplete> if compatFallthrough is false', () => {
            const wrapper = shallowMount(BTaginput, {
                attrs,
                props: {
                    compatFallthrough: false,
                },
            })

            const root = wrapper.find(part('taginput'))
            expect(root.classes(attrs.class)).toBe(false)
            expect(root.attributes('style')).toBeUndefined()
            expect(root.attributes('id')).toBeUndefined()

            const autocomplete = wrapper.findComponent({ ref: 'autocomplete' })
            expect(autocomplete.classes(attrs.class)).toBe(true)
            expect(autocomplete.attributes('style')).toBe(attrs.style)
            expect(autocomplete.attributes('id')).toBe(attrs.id)
        })
    })

    describe('maxtags', () => {
        it.each([
            ['objects with a text', [{ value: 'a' }, { value: 0 }], {}, 'a, 0'],
            ['objects without one', [{ id: 1 }, { value: {} }, null], {}, undefined],
            ['symbols', [Symbol('a'), 'b'], {}, 'b'],
            ['a label only', [{ id: 1 }], { 'aria-label': 'Letters' }, 'Letters'],
            [
                'many tags',
                Array.from({ length: 500 }, (_, index) => index),
                { 'aria-label': 'Numbers' },
                'Numbers, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, +490',
            ],
        ])('names the box at the limit with %s', (_, modelValue, attrs, name) => {
            const wrapper = mount(BTaginput, {
                props: { modelValue, maxtags: 0 },
                attrs,
                slots: { selected: '<i />' },
            })
            const box = wrapper.find(part('taginput.container'))
            expect(box.attributes('aria-label')).toBe(name)
            expect(box.attributes('role')).toBe(name && 'group')
            expect(box.attributes('tabindex')).toBe('-1')
        })

        it('should not be exceeded by several tags at once', async () => {
            const wrapper = mount(BTaginput, { props: { modelValue: ['a'], maxtags: 3 } })
            await wrapper.get('input').setValue('b,c,d')
            await wrapper.get('input').trigger('keydown', { key: 'Enter' })
            expect(wrapper.findAllComponents(BTag).map((tag) => tag.text())).toEqual([
                'a',
                'b',
                'c',
            ])
            expect(wrapper.emitted('add')).toEqual([['b'], ['c']])
        })

        it('should replace the tag when it is 1', async () => {
            const wrapper = mount(BTaginput, { props: { modelValue: ['a'], maxtags: 1 } })
            await wrapper.get('input').setValue('b')
            await wrapper.get('input').trigger('keydown', { key: 'Enter' })
            expect(wrapper.findAllComponents(BTag).map((tag) => tag.text())).toEqual(['b'])
        })
    })
})
