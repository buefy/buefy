import { flushPromises, mount, shallowMount } from '@vue/test-utils'
import type { DOMWrapper, VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { computed, defineComponent, h, nextTick, ref } from 'vue'
import BAutocomplete from '@components/autocomplete/Autocomplete.vue'
import BTaginput from '@components/taginput/Taginput.vue'
import { part, stateClass } from '../../../test-adapters/parts'

const findStringsStartingWith = (array: string[], value: string) =>
    array.filter((x) => x.startsWith(value))

const DATA_LIST = [
    'Angular',
    'Angular 2',
    'Aurelia',
    'Backbone',
    'Ember',
    'jQuery',
    'Meteor',
    'Node.js',
    'Polymer',
    'React',
    'RxJS',
    'Vue.js',
]
const dropdownMenu = part('autocomplete.menu')
let wrapper: VueWrapper<InstanceType<typeof BAutocomplete>>
let $input: DOMWrapper<HTMLInputElement | HTMLTextAreaElement>
let $dropdown: DOMWrapper<Element>
const stubs = { 'b-icon': true }

describe('BAutocomplete', () => {
    beforeEach(() => {
        wrapper = mount(BAutocomplete, {
            attachTo: document.body, // isVisible tests require attachTo
            props: {
                checkInfiniteScroll: true,
            },
            global: {
                stubs,
            },
        })

        $input = wrapper.find('input')
        $dropdown = wrapper.find(dropdownMenu)
    })

    it('renders and initializes correctly', () => {
        expect(wrapper.vm).toBeTruthy()
        expect(wrapper.vm.$options.name).toBe('BAutocomplete')
    })

    it('render correctly', () => {
        expect(wrapper.html()).toMatchSnapshot()
    })

    it('does not throw if the viewport check runs after the DOM globals are gone', async () => {
        // e.g. server-side rendering, or a torn-down test environment:
        // `document?.` cannot guard an undeclared global, only `typeof` can
        const g = globalThis as Record<string, unknown>
        const windowDescriptor = Object.getOwnPropertyDescriptor(g, 'window')!
        const documentDescriptor = Object.getOwnPropertyDescriptor(g, 'document')!
        const check = wrapper.vm.calcDropdownInViewportVertical()
        delete g.window
        delete g.document
        try {
            await expect(Promise.resolve(check)).resolves.toBeUndefined()
        } finally {
            Object.defineProperty(g, 'window', windowDescriptor)
            Object.defineProperty(g, 'document', documentDescriptor)
        }
    })

    it('has an input type', () => {
        expect(
            wrapper.find(`${part('input.control')} ${part('input')}[type=text]`).exists(),
        ).toBeTruthy()
    })

    it('has a dropdown menu hidden by default', () => {
        expect(wrapper.find(dropdownMenu).exists()).toBeTruthy()
        expect($dropdown.isVisible()).toBeFalsy()
    })

    it('can apply a maximum height for the dropdown', async () => {
        expect(wrapper.vm.contentStyle.maxHeight).toBeUndefined()

        const maxHeight = 200

        await wrapper.setProps({ maxHeight })
        expect(wrapper.vm.contentStyle.maxHeight).toBe(`${maxHeight}px`)
        await wrapper.setProps({ maxHeight: `${maxHeight}rem` })
        expect(wrapper.vm.contentStyle.maxHeight).toBe(`${maxHeight}rem`)
    })

    it('does not select a suggestion after the input becomes disabled while open', async () => {
        const disabled = ref(false)
        const parent = mount(
            defineComponent({
                setup: () => () =>
                    h(BAutocomplete, {
                        data: ['Apple', 'Orange'],
                        disabled: disabled.value,
                        modelValue: 'Apple',
                        openOnFocus: true,
                    }),
            }),
            { attachTo: document.body, global: { stubs } },
        )
        const autocomplete = parent.getComponent(BAutocomplete)
        const input = autocomplete.get('input')
        await input.trigger('focus')
        expect(autocomplete.get(dropdownMenu).isVisible()).toBe(true)
        const orange = autocomplete
            .findAll(part('autocomplete.option'))
            .find((item) => item.text() === 'Orange')!

        disabled.value = true
        await nextTick()
        expect(input.element.disabled).toBe(true)
        await orange.trigger('click')
        expect(autocomplete.emitted('select')).toBeUndefined()
        expect(input.element.value).toBe('Apple')

        disabled.value = false
        await nextTick()
        await orange.trigger('click')
        expect(autocomplete.emitted('select')?.[0][0]).toBe('Orange')
        parent.unmount()
    })

    it('can select a value using v-model', async () => {
        const modelValue = DATA_LIST[0]
        await wrapper.setProps({ modelValue })
        expect(wrapper.vm.newValue).toBe(modelValue)
    })

    it('can emit input, focus and blur events', async () => {
        const VALUE_TYPED = 'test'
        await wrapper.setProps({ data: DATA_LIST })

        await $input.trigger('focus')
        expect(wrapper.emitted().focus).toBeTruthy()
        await $input.setValue(VALUE_TYPED)

        const valueEmitted = wrapper.emitted()['update:modelValue'][0]
        expect(valueEmitted).toContainEqual(VALUE_TYPED)

        await $input.trigger('blur')
        expect(wrapper.emitted().blur).toBeTruthy()
    })

    it('can emit select-header by keyboard and click', async () => {
        const VALUE_TYPED = 'test'
        const wrapper = mount(BAutocomplete, {
            props: {
                checkInfiniteScroll: true,
                selectableHeader: true,
                selectableFooter: true,
            },
            slots: {
                header: '<h1>SLOT HEADER</h1>',
                footer: '<h1>SLOT FOOTER</h1>',
            },
            global: {
                stubs,
            },
        })
        const $input = wrapper.find('input')

        await $input.trigger('focus')
        await $input.setValue(VALUE_TYPED)

        await $input.trigger('keydown', { key: 'Down' })
        await $input.trigger('keydown', { key: 'Enter' })

        const $header = wrapper.find(part('autocomplete.header'))
        await $header.trigger('click')

        const emitted = wrapper.emitted()

        expect(emitted['select-header']).toBeTruthy()
        expect(emitted['select-header']).toHaveLength(2)
    })

    it('can emit select-footer by keyboard and click', async () => {
        const VALUE_TYPED = 'test'
        const wrapper = mount(BAutocomplete, {
            propsData: {
                checkInfiniteScroll: true,
                selectableHeader: true,
                selectableFooter: true,
            },
            slots: {
                header: '<h1>SLOT HEADER</h1>',
                footer: '<h1>SLOT FOOTER</h1>',
            },
            global: {
                stubs,
            },
        })
        const $input = wrapper.find('input')

        await $input.trigger('focus')
        await $input.setValue(VALUE_TYPED)

        await $input.trigger('keydown', { key: 'Down' })
        await $input.trigger('keydown', { key: 'Down' })
        await $input.trigger('keydown', { key: 'Enter' })
        await $input.trigger('blur')

        const $footer = wrapper.find(part('autocomplete.footer'))
        await $footer.trigger('click')

        const emitted = wrapper.emitted()

        expect(emitted['select-footer']).toBeTruthy()
        expect(emitted['select-footer']).toHaveLength(2)
    })

    it('can autocomplete with keydown', async () => {
        const VALUE_TYPED = 'Ang'
        await wrapper.setProps({ data: DATA_LIST })

        await $input.trigger('focus')
        await $input.setValue(VALUE_TYPED)

        expect($dropdown.isVisible()).toBeTruthy()

        const itemsInDropdowm = findStringsStartingWith(DATA_LIST, VALUE_TYPED)

        await $input.trigger('keydown', { key: 'Down' })
        await $input.trigger('keydown', { key: 'Enter' })

        expect($input.element.value).toBe(itemsInDropdowm[0])
        expect($dropdown.isVisible()).toBeFalsy()

        await $input.trigger('focus')
        await $input.setValue(VALUE_TYPED)

        expect($dropdown.isVisible()).toBeTruthy()

        await $input.trigger('keydown', { key: 'Down' })
        await $input.trigger('keydown', { key: 'Down' })
        await $input.trigger('keydown', { key: 'Enter' })

        expect($input.element.value).toBe(itemsInDropdowm[1])
        expect($dropdown.isVisible()).toBeFalsy()
    })

    it('close dropdown on esc', async () => {
        vi.useFakeTimers()
        await wrapper.setProps({ data: DATA_LIST })

        await wrapper.setData({ isActive: true })
        expect($dropdown.isVisible()).toBeTruthy()

        await $input.trigger('keydown', { key: 'Escape' })

        expect($dropdown.isVisible()).toBeFalsy()

        wrapper.vm.calcDropdownInViewportVertical = vi.fn(() => Promise.resolve())
        vi.runAllTimers()
        expect(wrapper.vm.calcDropdownInViewportVertical).toHaveBeenCalled()
        vi.useRealTimers()
    })

    it('close dropdown on click outside', async () => {
        await wrapper.setProps({ data: DATA_LIST })

        await wrapper.setData({ isActive: true })
        expect($dropdown.isVisible()).toBeTruthy()

        window.document.body.click()
        await wrapper.vm.$nextTick()
        expect($dropdown.isVisible()).toBeFalsy()
        vi.useRealTimers()
    })

    it('open dropdown on down key click', async () => {
        wrapper.vm.setHovered = vi.fn(() => wrapper.vm.setHovered)
        await wrapper.setProps({
            data: DATA_LIST,
            dropdownPosition: 'bottom',
        })

        expect($dropdown.isVisible()).toBeFalsy()

        await $input.trigger('focus')
        await $input.trigger('keydown.down')

        expect($dropdown.isVisible()).toBeTruthy()
    })

    it('manages tab pressed as expected', async () => {
        // hovered is null
        await $input.trigger('keydown', { key: 'Tab' })
        expect($dropdown.isVisible()).toBeFalsy()

        // The first element will be hovered
        await wrapper.setProps({
            openOnFocus: true,
            keepFirst: true,
        })
        await wrapper.setProps({
            data: DATA_LIST,
        })
        // Set props in 2 steps to trigger Watch with keepFirst true so the 1st element is hovered

        await $input.trigger('focus')

        await $input.trigger('keydown', { key: 'Tab' })
        expect($input.element.value).toBe(DATA_LIST[0])
    })

    it('can be used with objects', async () => {
        const data = [
            {
                id: 1,
                name: 'Value 1',
            },
            {
                id: 2,
                name: 'Value 2',
            },
        ]
        await wrapper.setProps({
            data,
            field: 'name',
        })

        await wrapper.setData({ isActive: true })
        expect($dropdown.isVisible()).toBeTruthy()

        await $input.trigger('keydown', { key: 'Enter' })
        expect(wrapper.vm.hovered).toBeNull()

        await $input.trigger('keydown', { key: 'Down' })
        await $input.trigger('keydown', { key: 'Enter' })
        expect($input.element.value).toBe(data[0].name)
    })

    it('clears the value if clearOnSelect is used', async () => {
        await wrapper.setProps({
            data: DATA_LIST,
            clearOnSelect: true,
        })

        await wrapper.setData({ isActive: true })
        expect($dropdown.isVisible()).toBeTruthy()

        await $input.trigger('keydown', { key: 'Down' })
        await $input.trigger('keydown', { key: 'Enter' })
        expect($input.element.value).toBe('')
    })

    it('supports custom formatter', async () => {
        await wrapper.setProps({
            data: DATA_LIST,
            customFormatter: (val: string) => `${val} formatted`,
        })

        await wrapper.setData({ isActive: true })
        expect($dropdown.isVisible()).toBeTruthy()

        await $input.trigger('keydown', { key: 'Down' })
        await $input.trigger('keydown', { key: 'Enter' })
        expect($input.element.value).toBe(`${DATA_LIST[0]} formatted`)
    })

    it('can openOnFocus and keepFirst', async () => {
        await wrapper.setProps({
            openOnFocus: true,
            keepFirst: true,
        })

        expect($dropdown.isVisible()).toBeFalsy()

        await $input.trigger('focus')
        expect(wrapper.vm.hovered).toBeNull()

        await wrapper.setProps({
            data: DATA_LIST,
        }) // Set props in 2 steps to trigger the Watch for data having keepFirst true

        await $input.trigger('focus')

        expect($dropdown.isVisible()).toBeTruthy()

        expect(wrapper.vm.hovered).toBe(DATA_LIST[0])
    })

    it('selects the text of a textarea and opens the list on focus', async () => {
        const errorHandler = vi.fn()
        const wrapper = mount(BAutocomplete, {
            attachTo: document.body,
            props: { type: 'textarea', data: DATA_LIST, openOnFocus: true },
            global: { stubs, config: { errorHandler } },
        })
        const textarea = wrapper.get('textarea')
        await textarea.trigger('focus')
        expect(wrapper.get(dropdownMenu).isVisible()).toBe(true)

        await wrapper.findAll(part('autocomplete.option'))[0].trigger('click')
        await textarea.trigger('blur')
        const select = vi.spyOn(textarea.element, 'select')
        await textarea.trigger('focus')
        expect(select).toHaveBeenCalledOnce()
        expect(errorHandler).not.toHaveBeenCalled()

        // a click in the textarea isn't one outside of the list
        await textarea.trigger('blur')
        await textarea.trigger('click')
        expect(wrapper.emitted('click-outside')).toBeUndefined()
        wrapper.unmount()
    })

    it('clear button does not exist when the search input is empty', async () => {
        await wrapper.setData({ newValue: '' })
        await wrapper.setProps({ clearable: true })
        const subject = wrapper.find('b-icon-stub').exists()

        expect(subject).toBeFalsy()
    })

    it('clear button exists when the search input is not empty and clearable property is true', async () => {
        await wrapper.setData({ newValue: 'Jquery' })
        await wrapper.setProps({ clearable: true })
        const subject = wrapper.find('b-icon-stub').exists()

        expect(subject).toBeTruthy()
    })

    it('clears search input text when clear button gets clicked', async () => {
        await wrapper.setData({ newValue: 'Jquery' })
        await wrapper.setProps({ clearable: true })
        wrapper.find('b-icon-stub').trigger('click')
        const subject = wrapper.vm.newValue

        expect(subject).toEqual('')
    })

    // #3873: the input keeps its focus, so no focus event reopens the list
    it.each([true, false])(
        'opens the list on clear only with open-on-focus (%s)',
        async (openOnFocus) => {
            const autocomplete = mount(BAutocomplete, {
                attachTo: document.body,
                props: { data: ['Jquery'], modelValue: 'Jquery', clearable: true, openOnFocus },
            })
            autocomplete.find('input').element.focus()
            await autocomplete.setData({ isActive: false })
            await autocomplete.find(part('input.icon', 'side:right')).trigger('click')
            await autocomplete.vm.$nextTick()

            expect(autocomplete.vm.isActive).toBe(openOnFocus)
            autocomplete.unmount()
        },
    )

    it('does not open the list on clear when the input is disabled', async () => {
        const autocomplete = mount(BAutocomplete, {
            attachTo: document.body,
            props: { data: ['Jquery'], modelValue: 'Jquery', clearable: true, openOnFocus: true },
        })
        autocomplete.find('input').element.focus()
        await autocomplete.setProps({ disabled: true } as object)
        await autocomplete.setData({ isActive: false })
        await autocomplete.find(part('input.icon', 'side:right')).trigger('click')
        await autocomplete.vm.$nextTick()

        expect(autocomplete.vm.isActive).toBe(false)
        autocomplete.unmount()
    })

    it('is a clear button only when there is something to clear', async () => {
        const autocomplete = mount(BAutocomplete, {
            props: { modelValue: '', clearable: true, iconRight: 'magnify' },
        })
        const icon = () => autocomplete.find(part('input.icon', 'side:right'))
        expect(icon().attributes('role')).toBeUndefined()
        expect(icon().classes()).not.toContain(stateClass('input.icon', 'clickable'))

        await autocomplete.setProps({ iconRightClickable: true, ariaIconRightLabel: 'Search' })
        expect(icon().attributes('aria-label')).toBe('Search')
        await icon().trigger('click')
        expect(autocomplete.emitted('icon-right-click')).toHaveLength(1)

        await autocomplete.setProps({ modelValue: 'Jquery' })
        expect(icon().attributes('aria-label')).toBe('Clear')
        await icon().trigger('click')
        expect(autocomplete.emitted('icon-right-click')).toHaveLength(1)
        expect(autocomplete.vm.newValue).toBe('')
    })

    it.each([
        ['disabled', '<fieldset><BAutocomplete v-model="value" clearable disabled /></fieldset>'],
        ['fieldset', '<fieldset disabled><BAutocomplete v-model="value" clearable /></fieldset>'],
    ])('does not clear when it is disabled by %s', async (_, template) => {
        const root = mount(
            defineComponent({
                components: { BAutocomplete },
                data: () => ({ value: 'Jquery' }),
                template,
            }),
        )
        const icon = root.find(part('input.icon', 'side:right'))
        await icon.trigger('click')
        await icon.trigger('keydown', { key: 'Enter' })
        await icon.trigger('keyup', { key: 'Enter' })
        expect(root.vm.value).toBe('Jquery')
    })

    it('clear button does not appear when clearable property is not set to true', async () => {
        await wrapper.setData({ newValue: 'Jquery' })
        const subject = wrapper.find('b-icon-stub').exists()

        expect(subject).toBeFalsy()
    })

    it('can have a custom clickable right icon', async () => {
        await wrapper.setProps({
            iconRight: 'delete',
            iconRightClickable: true,
        })
        const icon = wrapper.find('b-icon-stub')
        expect(icon.exists()).toBeTruthy()

        await icon.trigger('click')
        expect(wrapper.emitted()['icon-right-click']).toBeTruthy()
    })

    it('cleans up event listeners on unmount', async () => {
        await wrapper.setData({ isActive: true })
        document.removeEventListener = vi.fn()
        window.removeEventListener = vi.fn()

        wrapper.unmount()

        expect(document.removeEventListener).toBeCalledWith('click', expect.any(Function))
        expect(window.removeEventListener).toBeCalledWith('resize', expect.any(Function))
    })

    it('emit active with payload true', async () => {
        await wrapper.setProps({
            data: DATA_LIST,
            openOnFocus: true,
            keepFirst: true,
        })

        await $input.trigger('focus')

        const { active } = wrapper.emitted()

        expect(active).toBeTruthy()
        expect(active[0]).toEqual([true])
    })

    it('updates ariaAutocomplete with keepFirst', async () => {
        await wrapper.setProps({ keepFirst: true })
        expect(wrapper.vm.ariaAutocomplete).toBe('both')
        await wrapper.setProps({ keepFirst: false })
        expect(wrapper.vm.ariaAutocomplete).toBe('list')
    })

    it('clears selection when value changes from 0', async () => {
        await wrapper.setProps({ data: [0, 1] })
        wrapper.vm.setSelected(0)
        await wrapper.vm.$nextTick()
        await wrapper.setData({ newValue: '1' })
        expect(wrapper.vm.selected).toBeNull()
    })

    it('opens dropdown when value is 0', async () => {
        await wrapper.setProps({ data: ['0', '1'] })
        await wrapper.setData({ hasFocus: true })
        await $input.setValue('0')
        expect(wrapper.vm.isActive).toBe(true)
    })

    it('updates model when clearOnSelect is used', async () => {
        await wrapper.setProps({ data: DATA_LIST, clearOnSelect: true })
        await wrapper.setData({ isActive: true })
        await $input.trigger('keydown', { key: 'Down' })
        await $input.trigger('keydown', { key: 'Enter' })
        const emitted = wrapper.emitted()['update:modelValue']
        expect(emitted[emitted.length - 1]).toEqual([''])
    })

    it('updates whiteList when data changes', async () => {
        await wrapper.setProps({ data: ['a'] })
        const len = wrapper.vm.whiteList.length
        await wrapper.setProps({ data: ['a', 'b'] })
        await wrapper.vm.$nextTick()
        expect(wrapper.vm.whiteList.length).toBeGreaterThan(len)
    })

    describe('fallthrough attributes', () => {
        const attrs = {
            class: 'fallthrough-class',
            style: 'font-size: 2rem;',
            id: 'fallthrough-id',
        }
        it('binds class/style/id to root if compatFallthrough true', async () => {
            const wrapper = shallowMount(BAutocomplete, { attrs })

            const root = wrapper.find(`div${part('autocomplete')}`)
            expect(root.classes(attrs.class)).toBe(true)
            expect(root.attributes('style')).toBe(attrs.style)
            expect(root.attributes('id')).toBe(attrs.id)

            const input = wrapper.findComponent({ ref: 'input' })
            expect(input.classes(attrs.class)).toBe(false)
            expect(input.attributes('style')).toBeUndefined()
            expect(input.attributes('id')).toBeUndefined()
        })
        it('binds class/style/id to input if compatFallthrough false', async () => {
            const wrapper = shallowMount(BAutocomplete, {
                attrs,
                props: { compatFallthrough: false },
            })

            const input = wrapper.findComponent({ ref: 'input' })
            expect(input.classes(attrs.class)).toBe(true)
            expect(input.attributes('style')).toBe(attrs.style)
            expect(input.attributes('id')).toBe(attrs.id)

            const root = wrapper.find(`div${part('autocomplete')}`)
            expect(root.classes(attrs.class)).toBe(false)
            expect(root.attributes('style')).toBeUndefined()
            expect(root.attributes('id')).toBeUndefined()
        })
    })

    // Test for bug #4098: Arrow key selection doesn't work with computed data
    it('should handle arrow key navigation with computed data containing objects', async () => {
        // This test reproduces the bug where arrow key navigation fails with computed data
        // that contains objects, due to proxy comparison issues

        const DATA_OBJECTS = [
            { id: 1, name: 'Angular' },
            { id: 2, name: 'React' },
            { id: 3, name: 'Vue.js' },
        ]

        // Simulate computed data by creating a new array reference each time
        // This mimics how Vue's reactivity system creates new proxy objects
        const createComputedData = () => {
            return DATA_OBJECTS.map((item) => ({ ...item }))
        }

        // Set initial data
        await wrapper.setProps({
            data: createComputedData(),
            field: 'name',
            openOnFocus: true,
        })

        // Focus and open dropdown
        await $input.trigger('focus')
        expect($dropdown.isVisible()).toBeTruthy()

        // Update data to simulate computed property changes (creates new object references)
        // This is where the bug manifests - the hovered item reference becomes stale
        await wrapper.setProps({ data: createComputedData() })

        // Try to navigate with arrow keys
        await $input.trigger('keydown', { key: 'Down' })

        // The first item should be hovered after pressing Down
        expect(wrapper.vm.hovered).not.toBeNull()
        expect(wrapper.vm.hovered?.name).toBe('Angular')

        // Navigate to second item
        await $input.trigger('keydown', { key: 'Down' })

        // This should move to the second item, but due to the bug it might not work
        expect(wrapper.vm.hovered?.name).toBe('React')

        // Select the hovered item
        await $input.trigger('keydown', { key: 'Enter' })
        expect($input.element.value).toBe('React')
    })

    it('should handle arrow key navigation consistently after data updates', async () => {
        // Additional test to verify the fix works with multiple data updates
        const DATA_OBJECTS = [
            { id: 1, name: 'Angular', category: 'framework' },
            { id: 2, name: 'React', category: 'library' },
            { id: 3, name: 'Vue.js', category: 'framework' },
        ]

        await wrapper.setProps({
            data: DATA_OBJECTS,
            field: 'name',
            openOnFocus: true,
        })

        await $input.trigger('focus')
        expect($dropdown.isVisible()).toBeTruthy()

        // Navigate to second item
        await $input.trigger('keydown', { key: 'Down' })
        await $input.trigger('keydown', { key: 'Down' })

        expect(wrapper.vm.hovered?.name).toBe('React')

        // Update data (simulating computed property change)
        const updatedData = DATA_OBJECTS.map((item) => ({ ...item, updated: true }))
        await wrapper.setProps({ data: updatedData })

        // Navigation should still work after data update
        await $input.trigger('keydown', { key: 'Down' })
        expect(wrapper.vm.hovered?.name).toBe('Vue.js')

        await $input.trigger('keydown', { key: 'Enter' })
        expect($input.element.value).toBe('Vue.js')
    })

    it('handles appendToBody prop changes', async () => {
        const data = ['Angular', 'Vue.js', 'React']
        const wrapper = mount(BAutocomplete, {
            props: { data, appendToBody: false },
            attachTo: document.body,
        })
        await wrapper.setProps({ appendToBody: true })
        const input = wrapper.find('input')
        await input.trigger('focus')
        wrapper.vm.newValue = 'Vue'
        await wrapper.vm.$nextTick()
        expect(wrapper.vm.isActive).toBe(true)
        wrapper.unmount()
    })

    it('handles appendToBody switching back and forth', async () => {
        const data = ['Angular', 'Vue.js', 'React']
        const wrapper = mount(BAutocomplete, {
            props: {
                data,
                appendToBody: false,
                openOnFocus: true,
            },
            attachTo: document.body,
        })
        const input = wrapper.find('input')
        await input.trigger('focus')
        await wrapper.setProps({ appendToBody: true })
        wrapper.vm.newValue = 'Vue'
        await wrapper.vm.$nextTick()
        expect(wrapper.vm.$data._bodyEl).toBeDefined()
        await wrapper.setProps({ appendToBody: false })
        expect(wrapper.vm.$data._bodyEl).toBeUndefined()
        expect(wrapper.vm.isActive).toBe(true)
        wrapper.unmount()
    })

    // Regression for #4413: removing the body container took the dropdown with it
    it('moves the dropdown back when append-to-body is turned off', async () => {
        const wrapper = mount(BAutocomplete, {
            props: { data: ['Angular', 'Vue.js', 'React'], appendToBody: true, openOnFocus: true },
            attachTo: document.body,
        })
        await wrapper.find('input').trigger('focus')
        const dropdown = wrapper.vm.$refs.dropdown as HTMLElement
        expect(wrapper.element.contains(dropdown)).toBe(false)

        await wrapper.setProps({ appendToBody: false })

        expect(dropdown.isConnected).toBe(true)
        expect(dropdown.parentElement).toBe(wrapper.element)
        expect(dropdown.style.position).toBe('')
        wrapper.unmount()
    })

    it('navigates correctly with infinite scroll)', async () => {
        interface MovieData {
            title: string
            poster_path: string
            release_date: string
            vote_average: number
        }
        const firstPageResults: MovieData[] = [
            {
                title: 'Spider-Man',
                poster_path: 'path1.jpg',
                release_date: '2002-05-03',
                vote_average: 7.3,
            },
            {
                title: 'Spider-Man 2',
                poster_path: 'path2.jpg',
                release_date: '2004-06-30',
                vote_average: 7.3,
            },
            {
                title: 'Spider-Man 3',
                poster_path: 'path3.jpg',
                release_date: '2007-05-04',
                vote_average: 6.2,
            },
        ]
        const secondPageResults: MovieData[] = [
            {
                title: 'The Amazing Spider-Man',
                poster_path: 'path4.jpg',
                release_date: '2012-07-03',
                vote_average: 6.9,
            },
            {
                title: 'The Amazing Spider-Man 2',
                poster_path: 'path5.jpg',
                release_date: '2014-05-02',
                vote_average: 6.6,
            },
            {
                title: 'Spider-Man: Homecoming',
                poster_path: 'path6.jpg',
                release_date: '2017-07-07',
                vote_average: 7.4,
            },
        ]
        const wrapper = mount(BAutocomplete, {
            attachTo: document.body,
            props: {
                data: [],
                field: 'title',
                checkInfiniteScroll: true,
                loading: false,
            },
        })
        try {
            const input = wrapper.find('input')
            wrapper.vm.isActive = true
            await nextTick()
            await wrapper.setProps({ data: firstPageResults })
            await nextTick()
            await input.trigger('keydown', { key: 'ArrowDown' })
            expect(wrapper.vm.hovered.title).toBe('Spider-Man')
            await input.trigger('keydown', { key: 'ArrowDown' })
            expect(wrapper.vm.hovered.title).toBe('Spider-Man 2')
            await input.trigger('keydown', { key: 'ArrowDown' })
            expect(wrapper.vm.hovered.title).toBe('Spider-Man 3')
            const combinedResults = [...firstPageResults, ...secondPageResults]
            await wrapper.setProps({ data: combinedResults })
            await nextTick()
            await input.trigger('keydown', { key: 'ArrowDown' })
            expect(wrapper.vm.hovered.title).toBe('The Amazing Spider-Man')
            await input.trigger('keydown', { key: 'ArrowDown' })
            expect(wrapper.vm.hovered.title).toBe('The Amazing Spider-Man 2')
            await input.trigger('keydown', { key: 'ArrowDown' })
            expect(wrapper.vm.hovered.title).toBe('Spider-Man: Homecoming')
        } finally {
            wrapper.unmount()
        }
    })

    it('handles rapid async data updates', async () => {
        const wrapper = mount(BAutocomplete, {
            attachTo: document.body,
            props: {
                data: [],
                field: 'title',
                checkInfiniteScroll: true,
            },
        })
        try {
            const input = wrapper.find('input')
            wrapper.vm.isActive = true
            await nextTick()
            const updates = [
                [{ title: 'Movie A' }],
                [{ title: 'Movie A' }, { title: 'Movie B' }],
                [{ title: 'Movie A' }, { title: 'Movie B' }, { title: 'Movie C' }],
                [
                    { title: 'Movie A' },
                    { title: 'Movie B' },
                    { title: 'Movie C' },
                    { title: 'Movie D' },
                ],
            ]
            for (const update of updates) {
                await wrapper.setProps({ data: update })
                await nextTick()
                await input.trigger('keydown', { key: 'ArrowDown' })
            }
            expect(wrapper.vm.hovered.title).toBe('Movie D')
        } finally {
            wrapper.unmount()
        }
    })

    it('handles navigation at boundary with loading state', async () => {
        const wrapper = mount(BAutocomplete, {
            attachTo: document.body,
            props: {
                data: [{ title: 'Result 1' }, { title: 'Result 2' }, { title: 'Result 3' }],
                field: 'title',
                checkInfiniteScroll: true,
                loading: false,
            },
        })
        try {
            const input = wrapper.find('input')
            wrapper.vm.isActive = true
            await nextTick()
            await input.trigger('keydown', { key: 'ArrowDown' })
            await input.trigger('keydown', { key: 'ArrowDown' })
            await input.trigger('keydown', { key: 'ArrowDown' })
            expect(wrapper.vm.hovered.title).toBe('Result 3')
            await wrapper.setProps({ loading: true })
            await nextTick()
            await input.trigger('keydown', { key: 'ArrowDown' })
            expect(wrapper.vm.hovered.title).toBe('Result 3')
            await wrapper.setProps({
                loading: false,
                data: [
                    { title: 'Result 1' },
                    { title: 'Result 2' },
                    { title: 'Result 3' },
                    { title: 'Result 4' },
                    { title: 'Result 5' },
                ],
            })
            await nextTick()
            await input.trigger('keydown', { key: 'ArrowDown' })
            expect(wrapper.vm.hovered.title).toBe('Result 4')
        } finally {
            wrapper.unmount()
        }
    })

    it('handles duplicate getValue results (reference and value fallback)', async () => {
        const wrapper = mount(BAutocomplete, {
            attachTo: document.body,
            props: {
                data: [
                    { name: 'John', role: 'Developer', id: 1 },
                    { name: 'John', role: 'Designer', id: 2 },
                    { name: 'John', role: 'Manager', id: 3 },
                ],
                field: 'name',
                checkInfiniteScroll: true,
            },
        })
        try {
            const input = wrapper.find('input')
            wrapper.vm.isActive = true
            await nextTick()
            await input.trigger('keydown', { key: 'ArrowDown' })
            await input.trigger('keydown', { key: 'ArrowDown' })
            expect(wrapper.vm.hovered.role).toBe('Designer')
            const originalData = wrapper.vm.data
            const moreJohns = [
                { name: 'John', role: 'Tester', id: 4 },
                { name: 'John', role: 'Admin', id: 5 },
            ]
            await wrapper.setProps({ data: [...originalData, ...moreJohns] })
            await nextTick()
            await input.trigger('keydown', { key: 'ArrowDown' })
            expect(wrapper.vm.hovered.role).toBe('Manager')
        } finally {
            wrapper.unmount()
        }
    })
})

describe('BAutocomplete window listeners', () => {
    // restore the window spies even when an assertion fails
    afterEach(() => {
        vi.restoreAllMocks()
    })

    // track what is actually attached to `window`, like the browser does
    function trackWindowListeners() {
        const attached = new Map<string, Set<unknown>>()
        const addSpy = vi
            .spyOn(window, 'addEventListener')
            .mockImplementation((type: string, listener: unknown) => {
                if (!attached.has(type)) attached.set(type, new Set())
                attached.get(type)!.add(listener)
            })
        const removeSpy = vi
            .spyOn(window, 'removeEventListener')
            .mockImplementation((type: string, listener: unknown) => {
                attached.get(type)?.delete(listener)
            })
        return {
            count: (type: string) => attached.get(type)?.size ?? 0,
            restore: () => {
                addSpy.mockRestore()
                removeSpy.mockRestore()
            },
        }
    }

    // Regression for #4401: listeners were removed only if the props still
    // matched at unmount time
    it('removes the scroll listener after append-to-body is turned off', async () => {
        const tracker = trackWindowListeners()
        for (let i = 0; i < 5; i++) {
            const wrapper = shallowMount(BAutocomplete, { props: { appendToBody: true } })
            await wrapper.setData({ isActive: true })
            expect(tracker.count('scroll')).toBe(1)
            await wrapper.setProps({ appendToBody: false })
            wrapper.unmount()
        }
        expect(tracker.count('scroll')).toBe(0)
    })

    it('removes the resize listener after dropdown-position changes', async () => {
        const tracker = trackWindowListeners()
        for (let i = 0; i < 5; i++) {
            const wrapper = shallowMount(BAutocomplete, { props: { dropdownPosition: 'auto' } })
            await wrapper.setData({ isActive: true })
            await wrapper.setProps({ dropdownPosition: 'bottom' })
            wrapper.unmount()
        }
        expect(tracker.count('resize')).toBe(0)
    })

    it('adds the listeners when the props are turned on after mount', async () => {
        const tracker = trackWindowListeners()
        const wrapper = shallowMount(BAutocomplete, {
            props: { appendToBody: false, dropdownPosition: 'bottom' },
        })
        await wrapper.setData({ isActive: true })
        expect(tracker.count('scroll')).toBe(0)

        await wrapper.setProps({ appendToBody: true, dropdownPosition: 'auto' })
        expect(tracker.count('scroll')).toBe(1)
        expect(tracker.count('resize')).toBe(1)

        // #4708
        await wrapper.setData({ isActive: false })
        expect(tracker.count('scroll')).toBe(0)
        expect(tracker.count('resize')).toBe(0)
        await wrapper.setData({ isActive: true })

        wrapper.unmount()
        expect(tracker.count('scroll')).toBe(0)
        expect(tracker.count('resize')).toBe(0)
    })
})

// #4098: with object data from a computed (or a plain array), the options are raw
// objects while `hovered` reads back as a reactive proxy, so no option matched it
describe('BAutocomplete arrow keys with raw object data', () => {
    const fruits = () => [
        { name: 'Apple', id: 1 },
        { name: 'Banana', id: 2 },
        { name: 'Orange', id: 3 },
    ]

    it.each([
        ['a computed', () => computed(fruits)],
        ['a plain array', () => ({ value: fruits() })],
        ['a ref', () => ref(fruits())],
    ])('highlights the hovered option with %s', async (_, source) => {
        const Parent = defineComponent({
            setup() {
                const data = source()
                return () =>
                    h(BAutocomplete, { data: data.value, field: 'name', openOnFocus: true })
            },
        })
        const wrapper = mount(Parent, { attachTo: document.body })
        const input = wrapper.find('input')
        const hovered = () =>
            wrapper.findAll(part('autocomplete.option', 'highlighted')).map((el) => el.text())

        await input.trigger('focus')
        await input.trigger('keydown.down')
        expect(hovered()).toEqual(['Apple'])
        await input.trigger('keydown.down')
        expect(hovered()).toEqual(['Banana'])
        await input.trigger('keydown.up')
        expect(hovered()).toEqual(['Apple'])
        wrapper.unmount()
    })

    describe('groups', () => {
        it.each([
            ['years', ['2024', '1999', '2010']],
            ['names of object members', ['constructor', 'toString']],
        ])('should keep the order of the data for %s', (_, groups) => {
            const wrapper = mount(BAutocomplete, {
                props: {
                    data: groups.map((group) => ({ group, name: `in ${group}` })),
                    field: 'name',
                    groupField: 'group',
                },
            })
            expect(wrapper.vm.computedData.map(({ group }) => group)).toEqual(groups)
        })

        it('should move through options when a group has none', async () => {
            const wrapper = mount(BAutocomplete, {
                props: {
                    data: [{ type: 'Fruit' }, { type: 'Vegetable', items: [{ name: 'Leek' }] }],
                    field: 'name',
                    groupField: 'type',
                    groupOptions: 'items',
                    openOnFocus: true,
                },
            })
            await wrapper.get('input').trigger('focus')
            await wrapper.get('input').trigger('keydown.down')
            expect(wrapper.get(part('autocomplete.option', 'highlighted')).text()).toBe('Leek')

            await wrapper.setProps({ data: [{ type: 'Fruit' }] })
            expect(wrapper.find(part('autocomplete.option', 'highlighted')).exists()).toBe(false)
        })
    })
})

describe('BAutocomplete that becomes disabled', () => {
    it.each([
        ['BAutocomplete', BAutocomplete],
        ['BTaginput', BTaginput],
    ])('closes the list of %s', async (_name, component) => {
        const wrapper = mount(component as typeof BTaginput, {
            props: { data: ['Vue'], openOnFocus: true, autocomplete: true },
            attachTo: document.body,
        })
        await wrapper.get('input').trigger('focus')
        const autocomplete = wrapper.findComponent(BAutocomplete)
        expect(autocomplete.vm.isActive).toBe(true)

        await wrapper.setProps({ disabled: true })
        await wrapper.vm.$nextTick()
        expect(autocomplete.vm.isActive).toBe(false)
        await wrapper.vm.$nextTick()
        await wrapper.vm.$nextTick()
        expect(autocomplete.emitted('active')).toEqual([[true], [false]])

        await wrapper.setProps({ disabled: false })
        expect(autocomplete.vm.isActive).toBe(false)
        wrapper.unmount()
    })

    it('emits that it closed last, if it is disabled in the tick in which it opens', async () => {
        const wrapper = mount(BAutocomplete, {
            props: {
                data: ['Vue'],
                onTyping: () => wrapper.setProps({ disabled: true } as object),
            },
            attachTo: document.body,
        })
        await wrapper.get('input').trigger('focus')
        await wrapper.get('input').setValue('V')
        await flushPromises()
        expect(wrapper.vm.isActive).toBe(false)
        expect(wrapper.emitted('active')).toEqual([[true], [false]])
        wrapper.unmount()
    })
})

describe('BAutocomplete as a combobox', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const create = (options: any = {}) => {
        const wrapper = mount(BAutocomplete, {
            attachTo: document.body,
            ...options,
            props: { data: ['Angular', 'Vue'], openOnFocus: true, ...options.props },
        })
        onTestFinished(() => wrapper.unmount())
        const input = wrapper.get('input, textarea')
        const press = (key: string) => input.trigger('keydown', { key })
        /** The text of the item that the input points to, if that is the highlighted one. */
        const active = () => {
            const id = input.attributes('aria-activedescendant')
            const highlighted = [...wrapper.element.querySelectorAll('[aria-selected="true"]')]
            expect(highlighted).toEqual(id ? [document.getElementById(id)] : [])
            return highlighted[0]?.textContent?.trim()
        }
        return { wrapper, input, press, active }
    }

    it('points to its list while that is open', async () => {
        const { wrapper, input, press, active } = create()
        expect(input.attributes('role')).toBe('combobox')
        expect(input.attributes('aria-autocomplete')).toBe('list')
        expect(input.attributes('aria-expanded')).toBe('false')
        expect(input.attributes('aria-controls')).toBeUndefined()
        // ids would differ between a server and the browser
        expect(wrapper.html()).not.toContain('b-list')

        await input.trigger('focus')
        const list = wrapper.get('[role="listbox"]')
        expect(input.attributes('aria-expanded')).toBe('true')
        expect(input.attributes('aria-controls')).toBe(list.attributes('id'))
        expect(active()).toBeUndefined()

        await press('Down')
        expect(active()).toBe('Angular')
        await press('Down')
        expect(active()).toBe('Vue')
        const { id } = list.attributes()

        await press('Escape')
        expect(input.attributes('aria-expanded')).toBe('false')
        expect(input.attributes('aria-activedescendant')).toBeUndefined()
        await press('Down')
        expect(input.attributes('aria-controls')).toBe(id)
    })

    it('names each list differently', async () => {
        const first = create()
        const second = create()
        await first.input.trigger('focus')
        await second.input.trigger('focus')
        expect(first.input.attributes('aria-controls')).not.toBe(
            second.input.attributes('aria-controls'),
        )
    })

    it('points to the pre-selected item with keep-first', async () => {
        const { input, active } = create({ props: { keepFirst: true } })
        await input.trigger('focus')
        await flushPromises()
        expect(active()).toBe('Angular')
    })

    it('finds the highlighted item in groups', async () => {
        const data = [
            { type: 'A', items: ['one'] },
            { type: 'B', items: ['two', 'three'] },
        ]
        const { wrapper, input, press, active } = create({
            props: { data, groupField: 'type', groupOptions: 'items' },
        })
        await input.trigger('focus')
        const names = wrapper
            .findAll('[role="group"]')
            .map((group) => wrapper.get(`#${group.attributes('aria-labelledby')}`).text())
        expect(names).toEqual(['A', 'B'])
        for (const text of ['one', 'two', 'three']) {
            await press('Down')
            expect(active()).toBe(text)
        }
    })

    it('has a selectable header and footer in the list', async () => {
        const slots = { header: 'Header', footer: 'Footer' }
        const { wrapper, input, press, active } = create({
            slots,
            props: { data: ['Vue'], selectableHeader: true, selectableFooter: true },
        })
        await input.trigger('focus')
        for (const text of ['Header', 'Vue', 'Footer']) {
            await press('Down')
            expect(active()).toBe(text)
        }
        await wrapper.setProps({ data: [] })
        expect(input.attributes('aria-expanded')).toBe('true')
        expect(wrapper.get('[role="listbox"]').text()).toBe('HeaderFooter')
    })

    describe('when data arrives while the footer is highlighted, with keep-first', () => {
        const open = async (data: string[]) => {
            const result = create({
                slots: { footer: 'Footer' },
                props: { data, selectableFooter: true, keepFirst: true, openOnFocus: true },
            })
            const { wrapper, input, press } = result
            const setData = async (data: string[]) => {
                await wrapper.setProps({ data })
                await new Promise((resolve) => setTimeout(resolve))
            }
            await input.trigger('focus')
            await input.setValue('V')
            await setData([...data])
            for (let i = 0; i <= data.length; i++) await press('Down')
            const selector = [
                part('autocomplete.option', 'highlighted'),
                part('autocomplete.footer', 'highlighted'),
            ].join()
            const highlighted = () => wrapper.findAll(selector).map((item) => item.text())
            expect(highlighted()).toEqual(['Footer'])
            return { ...result, setData, highlighted }
        }
        /** What is highlighted, what screen readers hear, and what Enter does. */
        const pressEnter = async (list: Awaited<ReturnType<typeof open>>) => {
            const before = [list.highlighted(), list.active()]
            await list.press('Enter')
            const { select, 'select-footer': footer } = list.wrapper.emitted()
            return [...before, (select?.pop() as unknown[])?.[0], footer]
        }
        const first = [['Vite'], 'Vite', 'Vite', undefined]

        it('highlights only the first option, which Enter selects', async () => {
            const list = await open(['Vue'])
            await list.setData(['Vite', 'Vue'])
            expect(await pressEnter(list)).toEqual(first)
        })

        it('does so if the app empties the list before it loads', async () => {
            const list = await open(['Vue'])
            await list.input.setValue('Vi')
            await list.setData([])
            await list.setData(['Vite'])
            expect(await pressEnter(list)).toEqual(first)
        })

        it('does so if there were no results before', async () => {
            const list = await open([])
            await list.setData(['Vite'])
            expect(await pressEnter(list)).toEqual(first)
        })
    })

    it('counts as closed without anything to select', async () => {
        const slots = { header: 'Header', footer: 'Footer', empty: 'None' }
        const { wrapper, input } = create({ slots })
        await input.trigger('focus')
        const list = wrapper.get('[role="listbox"]')
        expect(list.text()).toBe('AngularVue')
        expect(input.attributes('aria-expanded')).toBe('true')

        await wrapper.setProps({ data: [] })
        expect(input.attributes('aria-expanded')).toBe('false')
        expect(input.attributes('aria-controls')).toBeUndefined()
        expect(list.text()).toBe('')
    })

    it.each([true, false])('keeps attributes of the app, compat-fallthrough %s', async (compat) => {
        const { wrapper, input } = create({
            props: { compatFallthrough: compat },
            attrs: { 'aria-controls': 'mine', 'aria-expanded': 'mixed', id: 'name' },
        })
        await input.trigger('focus')
        expect(input.attributes()).toMatchObject({
            role: 'combobox',
            'aria-controls': 'mine',
            'aria-expanded': 'mixed',
        })
        expect((compat ? wrapper : input).attributes('id')).toBe('name')
        await wrapper.setProps({ 'aria-controls': 'other' } as object)
        expect(input.attributes('aria-controls')).toBe('other')
        await wrapper.setProps({ role: 'searchbox' } as object)
        expect(input.attributes('role')).toBe('searchbox')
        expect(input.attributes('aria-activedescendant')).toBeUndefined()
    })

    it.each([
        [{ selectableFooter: true }, 'HeaderNoneFooter'],
        [{ selectableHeader: true }, 'HeaderNoneFooter'],
        [{}, 'HeaderNoneFooter'],
    ])('shows the empty slot before the footer with %o', async (props, text) => {
        const slots = { header: 'Header', footer: 'Footer', empty: 'None' }
        const { wrapper } = create({ slots, props: { ...props, data: [] } })
        expect(wrapper.get(part('autocomplete.content')).text()).toBe(text)
    })

    it.each([
        ['search', 'combobox'],
        ['email', 'combobox'],
        ['tel', 'combobox'],
        ['url', 'combobox'],
        ['password', undefined],
        ['number', undefined],
        ['textarea', undefined],
    ])('has the role only where it is allowed: %s', (type, role) => {
        const { input } = create({ props: { type } })
        expect(input.attributes('role')).toBe(role)
    })

    it('does not use ids of another tree', async () => {
        const host = document.createElement('div')
        document.body.append(host)
        const root = document.createElement('div')
        host.attachShadow({ mode: 'open' }).append(root)
        const { wrapper, input, press } = create({
            attachTo: root,
            props: { appendToBody: true },
        })
        await input.trigger('focus')
        await press('Down')
        expect(input.attributes('aria-expanded')).toBe('true')
        expect(input.attributes('aria-controls')).toBeUndefined()
        expect(input.attributes('aria-activedescendant')).toBeUndefined()

        await wrapper.setProps({ appendToBody: false })
        expect(input.attributes('aria-controls')).toBeDefined()
        expect(input.attributes('aria-activedescendant')).toBeDefined()

        await wrapper.setProps({ appendToBody: true })
        expect(input.attributes('aria-controls')).toBeUndefined()
        expect(input.attributes('aria-activedescendant')).toBeUndefined()
        host.remove()
    })

    it.each([false, true])(
        'points to its list after a textarea became an input, append-to-body: %s',
        async (appendToBody) => {
            const { wrapper } = create({ props: { type: 'textarea', appendToBody } })
            await wrapper.setProps({ type: 'text' })
            const input = wrapper.get('input')
            await input.trigger('focus')
            await input.trigger('keydown', { key: 'Down' })
            expect(input.attributes('aria-controls')).toBeDefined()
            expect(input.attributes('aria-activedescendant')).toBeDefined()
        },
    )

    it('has no attributes of a combobox with another role', async () => {
        const { input } = create({ attrs: { role: 'searchbox' } })
        await input.trigger('focus')
        expect(input.attributes('role')).toBe('searchbox')
        expect(input.attributes('aria-expanded')).toBeUndefined()
        expect(input.attributes('aria-controls')).toBeUndefined()
    })

    it.each([
        ['aria-labelledby', { 'aria-labelledby': 'some-id', 'aria-label': 'no' }, 'some-id'],
        ['aria-label', { 'aria-label': 'Framework', placeholder: 'no' }, 'Framework'],
        ['aria-label', { placeholder: 'e.g. Vue' }, 'e.g. Vue'],
    ])('names the list with %s of the input', async (attribute, attrs, expected) => {
        const { wrapper, input } = create({ attrs })
        await input.trigger('focus')
        expect(wrapper.get('[role="listbox"]').attributes(attribute)).toBe(expected)
    })

    it('names the list like the label of the input', async () => {
        const label = document.createElement('label')
        label.htmlFor = 'labeled'
        label.textContent = ' Framework '
        document.body.append(label)
        const { wrapper, input } = create({
            props: { compatFallthrough: false },
            attrs: { id: 'labeled', placeholder: 'no' },
        })
        await input.trigger('focus')
        expect(wrapper.get('[role="listbox"]').attributes('aria-label')).toBe('Framework')
        label.remove()
    })
})

describe('BTaginput as a combobox', () => {
    it.each([true, false])('has the role only with suggestions: %s', async (autocomplete) => {
        const wrapper = mount(BTaginput, { props: { autocomplete } })
        const input = wrapper.get('input')
        expect(input.attributes('role')).toBe(autocomplete ? 'combobox' : undefined)
        expect(input.attributes('aria-expanded')).toBe(autocomplete ? 'false' : undefined)
        await wrapper.setProps({ role: 'searchbox' } as object)
        expect(input.attributes('role')).toBe('searchbox')
        await wrapper.setProps({ role: undefined } as object)
        expect(input.attributes('role')).toBe(autocomplete ? 'combobox' : undefined)
        wrapper.unmount()
    })
})
