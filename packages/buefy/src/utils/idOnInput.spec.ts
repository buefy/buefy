import { enableAutoUnmount, mount } from '@vue/test-utils'
import type { Component } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Buefy, { BCheckbox, BCheckboxButton, BRadio, BRadioButton, BSwitch } from '../index'
import type { BuefyConfigOptions } from './config'
import { isMobile } from './helpers'

// #4659, #4272: `class` and `style` on the root element, and `id` on the native one

enableAutoUnmount(afterEach)

afterEach(() => {
    vi.restoreAllMocks()
})

const render = (template: string, options: BuefyConfigOptions = {}, data = {}) =>
    mount(
        // a parent, because the options of the app apply to every component inside
        { template: `<div>${template}</div>`, data: () => ({ on: true, ...data }) },
        {
            // the plugin merges its options into those of all apps
            global: { plugins: [[Buefy, { defaultIdOnInput: false, ...options }]] },
            attachTo: document.body,
        },
    )

const attrs = 'id="target" class="custom" style="color: red" data-test="1"'

/** Every form component with one native element, and the tag of that. */
const controls: [string, string][] = [
    ['b-input', 'INPUT'],
    ['b-input lazy', 'INPUT'],
    ['b-input type="textarea"', 'TEXTAREA'],
    ['b-select', 'SELECT'],
    ['b-numberinput', 'INPUT'],
    ['b-otpinput', 'INPUT'],
    ['b-autocomplete :data="[]"', 'INPUT'],
    ['b-taginput', 'INPUT'],
    ['b-taginput autocomplete :data="[]"', 'INPUT'],
    ['b-datepicker', 'INPUT'],
    ['b-timepicker', 'INPUT'],
    ['b-clockpicker', 'INPUT'],
    ['b-datetimepicker', 'INPUT'],
    ['b-colorpicker', 'BUTTON'],
    ['b-upload', 'INPUT'],
    ['b-checkbox', 'INPUT'],
    ['b-checkbox-button', 'INPUT'],
    ['b-radio', 'INPUT'],
    ['b-radio-button', 'INPUT'],
    ['b-switch', 'INPUT'],
]

/** Components without one native element, and those that have no input at the moment. */
const others: [string, string][] = [
    ['b-slider', ''],
    ['b-slider :model-value="[1, 2]"', ''],
    ['b-rate', ''],
    ['b-table paginated :data="[]"', ''],
    ['b-menu-item label="A"', ''],
    ['b-breadcrumb-item', ''],
    ['b-navbar-dropdown label="A"', ''],
    ['b-datepicker inline', ''],
    ['b-timepicker inline', ''],
    ['b-clockpicker inline', ''],
    ['b-datetimepicker inline', ''],
    ['b-colorpicker inline', ''],
    ['b-datepicker', '<template #trigger><button>Pick</button></template>'],
    [`b-taginput :maxtags="2" :model-value="['a', 'b']"`, ''],
]

type Wrapper = ReturnType<typeof render>

const tagOf = (control: string) => control.split(' ')[0]

/** The only element with the id, and the root of the component. */
const find = (wrapper: Wrapper) => {
    const targets = wrapper.element.querySelectorAll('#target')
    expect(targets).toHaveLength(1)
    return { target: targets[0], root: wrapper.element.firstElementChild as HTMLElement }
}

/** Where `id`, `class` and `style` are. */
const placesOf = (wrapper: Wrapper) => {
    const { target, root } = find(wrapper)
    const hasLook = (el: Element) => [
        el.classList.contains('custom'),
        (el.getAttribute('style') ?? '').includes('red'),
    ]
    return { id: target.tagName, onRoot: hasLook(root), onTarget: hasLook(target) }
}

const split = (tagName: string) => ({
    id: tagName,
    onRoot: [true, true],
    onTarget: [false, false],
})

describe('id-on-input', () => {
    describe.each(controls)('<%s>', (control, tagName) => {
        const html = `<${control} ${attrs} />`

        it('keeps the id on the root by default', () => {
            const { target, root } = find(render(html))
            expect(target).toBe(root)
            expect(root.classList).toContain('custom')
            expect(root.style.color).toBe('red')
        })

        it('puts only the id on the native element with the prop', () => {
            expect(placesOf(render(`<${control} ${attrs} id-on-input />`))).toEqual(split(tagName))
        })

        it('puts only the id on the native element with the option', () => {
            expect(placesOf(render(html, { defaultIdOnInput: true }))).toEqual(split(tagName))
        })

        it('can be turned off for one component', () => {
            const wrapper = render(`<${control} ${attrs} :id-on-input="false" />`, {
                defaultIdOnInput: true,
            })
            const { target, root } = find(wrapper)
            expect(target).toBe(root)
        })

        it('changes nothing but the place of the id', () => {
            // ids that count up differ between two mounts
            const clean = (wrapper: Wrapper) =>
                wrapper
                    .html()
                    .replace(/ id="target"/, '')
                    .replace(/b-[a-z]+-\d+/g, '')
            const off = clean(render(html))
            // Vue adds `id=""` to a checkbox without `input-id`
            expect(clean(render(`<${control} ${attrs} id-on-input />`))).toBe(
                control === 'b-checkbox' ? off.replace(' id=""', '') : off,
            )
        })

        it('adds no attribute without an id', () => {
            const clean = (wrapper: Wrapper) => wrapper.html().replace(/b-[a-z]+-\d+/g, '')
            expect(clean(render(`<${control} id-on-input />`))).toBe(
                clean(render(`<${control} />`)),
            )
        })

        it('follows changes', async () => {
            const wrapper = render(
                `<${control} :id="id" class="custom" style="color: red" :id-on-input="on" />`,
                {},
                { id: 'before' },
            )
            await wrapper.setData({ id: 'target' })
            expect(wrapper.find('#before').exists()).toBe(false)
            expect(placesOf(wrapper)).toEqual(split(tagName))
            await wrapper.setData({ on: false })
            const { target, root } = find(wrapper)
            expect(target).toBe(root)
            await wrapper.setData({ on: true })
            expect(placesOf(wrapper)).toEqual(split(tagName))
        })

        it('works with the label-for of a field', () => {
            const wrapper = render(`<b-field label="Label" label-for="target">${html}</b-field>`, {
                defaultIdOnInput: true,
            })
            const { target } = find(wrapper)
            expect(target.tagName).toBe(tagName)
            const labels = Array.from((target as HTMLInputElement).labels!)
            expect(labels.map((label) => label.textContent?.trim())).toContain('Label')
        })
    })

    // `compat-fallthrough="false"` already sends all attributes to the native element
    it.each(controls.filter(([control]) => !/checkbox|radio|switch/.test(control)))(
        'changes nothing for <%s> without compat-fallthrough',
        (control, tagName) => {
            const html = (idOnInput: boolean) => {
                const wrapper = render(
                    `<${control} ${attrs} :compat-fallthrough="false" :id-on-input="${idOnInput}" />`,
                )
                const { target } = find(wrapper)
                expect(target.tagName).toBe(tagName)
                expect(target.classList).toContain('custom')
                return wrapper.html().replace(/b-[a-z]+-\d+/g, '')
            }
            expect(html(true)).toBe(html(false))
        },
    )

    it.each(others)('keeps the id on the root of <%s>', (control, slot) => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const wrapper = render(`<${control} ${attrs}>${slot}</${tagOf(control)}>`, {
            defaultIdOnInput: true,
        })
        const { target, root } = find(wrapper)
        expect(target).toBe(root)
        expect(
            warn.mock.calls.flat().filter((text) => /not defined on instance/.test(text)),
        ).toEqual([])
    })

    it.each(['datepicker', 'timepicker', 'clockpicker', 'datetimepicker', 'colorpicker'])(
        'uses the native picker of <b-%s> on phones',
        (name) => {
            vi.spyOn(isMobile, 'any').mockReturnValue(true)
            const wrapper = render(`<b-${name} ${attrs} mobile-native />`, {
                defaultIdOnInput: true,
            })
            expect(placesOf(wrapper)).toEqual(split('INPUT'))
            expect(find(wrapper).target.getAttribute('type')).toMatch(/date|time|color/)
        },
    )

    it('moves the id when a full taginput gets room for its input', async () => {
        const wrapper = render(
            `<b-taginput ${attrs} :maxtags="2" v-model="tags" />`,
            { defaultIdOnInput: true },
            { tags: ['a', 'b'] },
        )
        expect(find(wrapper).target.tagName).toBe('DIV')
        await wrapper.setData({ tags: ['a'] })
        expect(placesOf(wrapper)).toEqual(split('INPUT'))
    })

    it('lets the automatic label of a field use the id', async () => {
        const wrapper = render(`<b-field label="Label"><b-input ${attrs} /></b-field>`, {
            defaultIdOnInput: true,
        })
        await wrapper.vm.$nextTick()
        const label = wrapper.find('label').element as HTMLLabelElement
        expect(label.htmlFor).toBe('target')
        expect(label.control).toBe(wrapper.find('input').element)
    })

    it('points the automatic label at the new id when the option changes', async () => {
        const wrapper = render(
            `<b-field label="Label"><b-input ${attrs} :id-on-input="on" /></b-field>`,
        )
        const label = wrapper.find('label').element as HTMLLabelElement
        for (const on of [false, true]) {
            await wrapper.setData({ on })
            await wrapper.vm.$nextTick()
            expect(label.control).toBe(wrapper.find('input').element)
            expect(wrapper.element.querySelectorAll('#target')).toHaveLength(1)
        }
    })

    describe('with the input-id of a checkbox', () => {
        it('keeps both ids where the app put them', () => {
            const wrapper = render('<b-checkbox id="target" input-id="inner" id-on-input />')
            const { target, root } = find(wrapper)
            expect(target).toBe(root)
            expect(wrapper.find('input').attributes('id')).toBe('inner')
        })

        it('has the id once if both are the same', () => {
            const wrapper = render('<b-checkbox id="target" input-id="target" id-on-input />')
            expect(find(wrapper).target.tagName).toBe('INPUT')
        })
    })

    // the root of checkboxes and others binds the attributes itself then
    it.each(['checkbox', 'checkbox-button', 'radio', 'radio-button', 'switch'])(
        'keeps the listeners on the root of <b-%s>',
        async (name) => {
            const onClick = vi.fn()
            const wrapper = render(
                `<b-${name} ${attrs} tabindex="-1" @click="onClick" />`,
                { defaultIdOnInput: true },
                { onClick },
            )
            const { root } = find(wrapper)
            expect(root.getAttribute('tabindex')).toBe('-1')
            expect(root.dataset.test).toBe('1')
            root.click()
            expect(onClick).toHaveBeenCalledTimes(1)
        },
    )

    // An app can extend these with a template of its own, which knows nothing about `rootAttrs`
    describe.each([
        ['BCheckbox', BCheckbox],
        ['BCheckboxButton', BCheckboxButton],
        ['BRadio', BRadio],
        ['BRadioButton', BRadioButton],
        ['BSwitch', BSwitch],
    ] as [string, Component][])('an app component from %s', (_, base) => {
        const template = '<label class="own"><input ref="input" type="checkbox" /></label>'
        const onClick = vi.fn()

        const renderExtended = (own: object, on: boolean) =>
            mount(
                {
                    components: { MyBox: own as Component },
                    template: `<div><my-box ${attrs} :id-on-input="on" @click="onClick" /></div>`,
                    data: () => ({ on }),
                    methods: { onClick },
                },
                {
                    global: { plugins: [[Buefy, { defaultIdOnInput: false }]] },
                    attachTo: document.body,
                },
            )

        const clicksOf = (wrapper: Wrapper) => {
            onClick.mockClear()
            ;(wrapper.element.firstElementChild as HTMLElement).dispatchEvent(new Event('click'))
            return onClick.mock.calls.length
        }

        const ownTemplates = [
            ['extends', { extends: base, template }],
            ['mixins', { mixins: [base], template }],
        ] as [string, object][]

        it.each(ownTemplates)('with %s and its own template keeps its attributes', (_how, own) => {
            const wrapper = renderExtended(own, false)
            const root = wrapper.element.firstElementChild as HTMLElement
            expect(find(wrapper).target).toBe(root)
            expect(root.className).toBe('own custom')
            expect(root.style.color).toBe('red')
            expect(root.dataset.test).toBe('1')
            expect(clicksOf(wrapper)).toBe(1)
        })

        // the docs of Field say what to add to the template
        it.each(ownTemplates)(
            'with %s and its own template has no place for the id',
            (_how, own) => {
                const wrapper = renderExtended(own, true)
                expect(wrapper.html()).not.toMatch(/target|custom/)
            },
        )

        it('with an own template gets the id with `idForInput` and `rootAttrs`', () => {
            const own = {
                extends: base,
                template:
                    '<label class="own" v-bind="rootAttrs"><input ref="input" :id="idForInput" /></label>',
            }
            const wrapper = renderExtended(own, true)
            expect(placesOf(wrapper)).toEqual(split('INPUT'))
            expect(clicksOf(wrapper)).toBe(1)
        })

        it('works like the original without a template', async () => {
            const wrapper = renderExtended({ extends: base }, true)
            expect(placesOf(wrapper)).toEqual(split('INPUT'))
            expect(clicksOf(wrapper)).toBe(1)
            await wrapper.setData({ on: false })
            const { target, root } = find(wrapper)
            expect(target).toBe(root)
            expect(clicksOf(wrapper)).toBe(1)
        })

        // Vue sets the option again after `created()`, so it decides, with id-on-input too
        it.each([false, true])('with `inheritAttrs: true` keeps all on the root, on: %s', (on) => {
            const wrapper = renderExtended({ extends: base, inheritAttrs: true }, on)
            const { target, root } = find(wrapper)
            expect(target).toBe(root)
            expect(root.classList).toContain('custom')
            expect(clicksOf(wrapper)).toBe(1)
        })

        it.each([false, true])('with `inheritAttrs: false` puts them nowhere, on: %s', (on) => {
            const wrapper = renderExtended({ extends: base, inheritAttrs: false }, on)
            expect(wrapper.find('#target').exists()).toBe(false)
            expect(wrapper.find('.custom').exists()).toBe(false)
            expect(clicksOf(wrapper)).toBe(0)
        })
    })

    it.each(['checkbox', 'checkbox-button', 'radio', 'radio-button', 'switch'])(
        'calls the listeners of <b-%s> once, also after the prop changed',
        async (name) => {
            const onClick = vi.fn()
            const onChange = vi.fn()
            const wrapper = render(
                `<b-${name} ${attrs} native-value="a" :id-on-input="on" @click="onClick" @change="onChange" />`,
                {},
                { on: false, onClick, onChange },
            )
            const { root } = find(wrapper)
            for (const on of [false, true, false, true]) {
                await wrapper.setData({ on })
                expect(find(wrapper).target.tagName === 'INPUT').toBe(on)
                onClick.mockClear()
                onChange.mockClear()
                root.dispatchEvent(new Event('click'))
                wrapper.find('input').element.dispatchEvent(new Event('change', { bubbles: true }))
                expect(onClick).toHaveBeenCalledTimes(1)
                expect(onChange).toHaveBeenCalledTimes(1)
            }
        },
    )
})
