import { createApp, createSSRApp, h, nextTick, reactive } from 'vue'
import type { Component } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import * as allComponents from '..'
import { BField, BInput, BSelect } from '../..'
import FieldControlMixin from '../../utils/FieldControlMixin'
import { part } from '../../../test-adapters/parts'

const components = allComponents as unknown as Record<string, Component>

describe('BField message', () => {
    let wrapper: VueWrapper | undefined
    const settle = async () => {
        await nextTick()
        await nextTick()
    }
    const render = async (template: string, data: object = {}) => {
        const app: Component = { components, data: () => data, template }
        wrapper = mount(app, { attachTo: document.body })
        await settle()
        return wrapper
    }
    const find = (selector = 'input') => document.querySelector<HTMLElement>(selector)!
    // the texts that a screen reader reads; fails for an id that isn't on the page
    const described = (selector?: string) =>
        (find(selector).getAttribute('aria-describedby') ?? '')
            .split(' ')
            .filter(Boolean)
            .map((id) => document.getElementById(id)!.textContent!.trim().replace(/\s+/g, ' '))
    const invalid = (selector?: string) => find(selector).getAttribute('aria-invalid')

    afterEach(() => {
        wrapper?.unmount()
        wrapper = undefined
    })

    it.each([
        ['<b-input />', 'input'],
        ['<b-input type="textarea" />', 'textarea'],
        ['<b-input lazy />', 'input'],
        ['<b-select><option>A</option></b-select>', 'select'],
        ['<b-numberinput />', 'input'],
        ['<b-otpinput />', 'input'],
        ['<b-autocomplete />', 'input'],
        ['<b-taginput />', `${part('taginput')} input`],
        ['<b-upload />', 'input'],
        ['<b-datepicker />', 'input'],
        ['<b-timepicker />', 'input'],
        ['<b-clockpicker />', 'input'],
        ['<b-datetimepicker />', 'input'],
        ['<b-checkbox />', 'input'],
        ['<b-checkbox-button native-value="a" />', 'input'],
        ['<b-switch />', 'input'],
        ['<b-rate />', '[role="slider"]'],
        ['<b-slider />', '[role="slider"]'],
    ])('describes %s', async (control, selector) => {
        await render(`<b-field message="Wrong" type="is-danger">${control}</b-field>`)
        const elements = document.querySelectorAll(`${part('field')} ${selector}`)
        expect(elements.length).toBeGreaterThan(0)
        for (const element of elements) {
            expect(element.getAttribute('aria-describedby')).toBe(find(part('field.message')).id)
            expect(element.getAttribute('aria-invalid')).toBe('true')
        }
        expect(described(selector)).toEqual(['Wrong'])
        // nothing else, such as the selects in a picker
        expect(document.querySelectorAll('[aria-describedby]').length).toBe(elements.length)
        expect(document.querySelectorAll('[aria-invalid]').length).toBe(elements.length)
    })

    it('describes both thumbs of a range', async () => {
        await render('<b-field message="Wrong"><b-slider :model-value="[1, 2]" /></b-field>')
        expect(document.querySelectorAll('[role="slider"][aria-describedby]').length).toBe(2)
    })

    it.each(['b-radio', 'b-radio-button'])(
        'describes %s, which cannot be invalid',
        async (radio) => {
            await render(`<b-field label="Size" message="Choose one" type="is-danger">
            <${radio} native-value="a" /><${radio} native-value="b" />
        </b-field>`)
            const radios = [...document.querySelectorAll('input')]
            expect(radios.length).toBe(2)
            for (const el of radios) {
                expect(el.getAttribute('aria-describedby')).toBe(find(part('field.message')).id)
                expect(el.hasAttribute('aria-invalid')).toBe(false)
            }
            expect(find('[role="group"]').hasAttribute('aria-describedby')).toBe(false)
        },
    )

    it.each([
        ['an inline datepicker', '<b-datepicker inline />'],
        ['an inline colorpicker', '<b-colorpicker inline />'],
    ])('describes the group of %s', async (_, control) => {
        const app = await render(
            `<b-field label="Name" :message="message" type="is-danger">${control}</b-field>`,
            { message: 'Wrong' },
        )
        expect(described('[role="group"]')).toEqual(['Wrong'])
        expect(document.querySelector('[aria-invalid]')).toBeNull()
        await app.setData({ message: '' })
        await settle()
        expect(find('[role="group"]').hasAttribute('aria-describedby')).toBe(false)
    })

    it.each([
        ['a string', '"One"', ['One']],
        ['an array', '["One", "Two"]', ['One Two']],
        ['an object', '{ One: true, Two: false }', ['One']],
        ['an array of objects', '["One", { Two: true, Three: false }]', ['One Two']],
        ['nothing', 'undefined', []],
        ['an empty string', '""', []],
        ['an empty array', '[]', []],
        ['an object without a message', '{ One: false }', []],
    ])('works with %s', async (_, message, expected) => {
        await render(`<b-field :message='${message}'><b-input /></b-field>`)
        expect(described()).toEqual(expected)
        expect(find().hasAttribute('aria-describedby')).toBe(expected.length > 0)
        expect(invalid()).toBeNull()
    })

    it.each([
        ['horizontal', 'horizontal', '<b-input class="a" /><b-input class="b" />'],
        [
            'horizontal, after a text',
            'horizontal',
            '<p>To</p><b-input class="a" /><b-input class="b" />',
        ],
        ['grouped', 'grouped', '<b-input class="a" /><b-input class="b" />'],
        ['group-multiline', 'group-multiline', '<b-input class="a" /><b-input class="b" />'],
        ['addons', '', '<b-input class="a" /><b-input class="b" />'],
        ['no addons', ':addons="false"', '<b-input class="a" /><b-input class="b" />'],
    ])('describes every control: %s', async (_, props, controls) => {
        const slot = '<template #message><i>Slot</i></template>'
        for (const [message, content, text] of [
            ['message="Text"', '', 'Text'],
            ['', slot, 'Slot'],
        ]) {
            const app = await render(
                `<b-field ${props} ${message} type="is-danger">${controls}${content}</b-field>`,
            )
            expect(document.querySelectorAll(part('field.message')).length).toBe(1)
            for (const selector of ['.a input', '.b input']) {
                expect(described(selector)).toEqual([text])
                expect(invalid(selector)).toBe('true')
            }
            app.unmount()
        }
        wrapper = undefined
    })

    it('reads the message of the closest field first', async () => {
        await render(`<b-field message="Outer" grouped type="is-danger">
            <b-field message="A is wrong" type="is-danger"><b-input class="a" /></b-field>
            <b-field><b-input class="b" /></b-field>
        </b-field>`)
        expect(described('.a input')).toEqual(['A is wrong', 'Outer'])
        expect(invalid('.a input')).toBe('true')
        // Not red, because only the type of the closest field counts
        expect(described('.b input')).toEqual(['Outer'])
        expect(invalid('.b input')).toBeNull()
    })

    it('has separate messages in nested horizontal fields', async () => {
        await render(`<b-field horizontal label="Both" message="Outer">
            <b-field message="A is wrong"><b-input class="a" /></b-field>
            <b-field message="B is wrong"><b-input class="b" /></b-field>
        </b-field>`)
        expect(described('.a input')).toEqual(['A is wrong', 'Outer'])
        expect(described('.b input')).toEqual(['B is wrong', 'Outer'])
    })

    it.each([
        ['alone', ''],
        ['horizontal', 'horizontal'],
        ['grouped', 'grouped'],
    ])('follows HTML5 validation: %s', async (_, props) => {
        const app = await render(
            `<b-field ${props}>
                <b-input v-model="value" required validation-message="Fill this in" />
            </b-field>`,
            { value: '' },
        )
        expect(described()).toEqual([])
        find().dispatchEvent(new Event('blur'))
        await settle()
        expect(described()).toEqual(['Fill this in'])
        expect(invalid()).toBe('true')

        await app.setData({ value: 'x' })
        find().dispatchEvent(new Event('blur'))
        await settle()
        expect(find().hasAttribute('aria-describedby')).toBe(false)
        expect(invalid()).toBeNull()
    })

    it.each([
        ['grouped', 'grouped'],
        ['no addons', ':addons="false"'],
    ])('keeps HTML5 validation out of nested fields: %s', async (_, props) => {
        const app = await render(
            `<b-field ${props} :message="message">
                <b-input class="a" required validation-message="Fill this in" />
                <b-field label="B"><b-input class="b" /></b-field>
            </b-field>`,
            { message: undefined as string | undefined },
        )
        find('.a input').dispatchEvent(new Event('blur'))
        await settle()
        expect(described('.a input')).toEqual(['Fill this in'])
        expect(described('.b input')).toEqual([])
        expect(invalid('.b input')).toBeNull()

        // the message of the app is for both
        await app.setData({ message: 'From the server' })
        await settle()
        expect(described('.a input')).toEqual(['From the server'])
        expect(described('.b input')).toEqual(['From the server'])
    })

    it.each(['', 'horizontal', 'grouped'])(
        'follows the message and the type: %s',
        async (props) => {
            const app = await render(
                `<b-field ${props} :message="message" :type="type"><b-input /><b-select /></b-field>`,
                { message: '', type: '' as unknown },
            )
            const both = () => [described('input'), described('select')]
            expect(both()).toEqual([[], []])

            await app.setData({ message: 'One' })
            await settle()
            expect(both()).toEqual([['One'], ['One']])
            await app.setData({ message: ['Two', 'Three'] })
            await settle()
            expect(both()).toEqual([['Two Three'], ['Two Three']])
            await app.setData({ message: '' })
            await settle()
            expect(both()).toEqual([[], []])
            expect(document.querySelector('[aria-describedby]')).toBeNull()

            for (const [type, expected] of [
                ['is-danger', 'true'],
                ['is-warning', null],
                [{ 'is-danger': true }, 'true'],
                [{ 'is-danger': false, 'is-success': true }, null],
            ]) {
                await app.setData({ type })
                await settle()
                expect([invalid('input'), invalid('select')]).toEqual([expected, expected])
            }
        },
    )

    it('keeps the attributes of the app', async () => {
        const app = await render(
            `<b-field message="Wrong" :type="type">
                <b-input :aria-describedby="hint" :aria-invalid="isInvalid" />
            </b-field>`,
            { type: 'is-danger', hint: 'hint' as unknown, isInvalid: false as unknown },
        )
        expect(find().getAttribute('aria-describedby')).toBe('hint')
        expect(invalid()).toBe('false')

        // without the attributes, the field adds its own
        await app.setData({ hint: undefined, isInvalid: null })
        await settle()
        expect(described()).toEqual(['Wrong'])
        expect(invalid()).toBe('true')

        // the same value, but now it is of the app
        await app.setData({ hint: 'hint', isInvalid: true })
        await settle()
        await app.setData({ type: '' })
        await settle()
        expect(find().getAttribute('aria-describedby')).toBe('hint')
        expect(invalid()).toBe('true')
    })

    it.each([
        'b-numberinput',
        'b-otpinput',
        'b-taginput',
        'b-autocomplete',
        'b-datepicker',
        'b-datetimepicker',
    ])('keeps the attributes of the app on %s', async (control) => {
        await render(`<b-field message="Wrong" type="is-danger">
                <${control} aria-describedby="hint" aria-invalid="false" />
            </b-field>`)
        expect(find().getAttribute('aria-describedby')).toBe('hint')
        expect(invalid()).toBe('false')
    })

    it('keeps what another library adds', async () => {
        const app = await render('<b-field :message="message"><b-input /></b-field>', {
            message: '',
        })
        find().setAttribute('aria-describedby', 'tooltip')
        await app.setData({ message: 'Wrong' })
        await settle()
        expect(find().getAttribute('aria-describedby')).toBe('tooltip')
        await app.setData({ message: '' })
        await settle()
        expect(find().getAttribute('aria-describedby')).toBe('tooltip')
    })

    it('ignores hidden inputs, and controls in the label or the message', async () => {
        await render(`<b-field type="is-danger">
            <template #label>Name<b-checkbox class="in-label" /></template>
            <template #message>Wrong<b-checkbox class="in-message" /></template>
            <b-input type="hidden" /><b-input class="shown" />
        </b-field>`)
        expect(document.querySelectorAll('[aria-describedby]').length).toBe(1)
        expect(document.querySelectorAll('[aria-invalid]').length).toBe(1)
        expect(described('.shown input')).toEqual(['Wrong'])
        expect(invalid('.shown input')).toBe('true')
    })

    it.each(['b-dropdown inline', 'b-modal :model-value="true"'])(
        'is not for the controls in a %s',
        async (container) => {
            await render(`<b-field message="Wrong" type="is-danger">
                <${container}><b-input class="inside" /></${container.split(' ')[0]}>
            </b-field>`)
            expect(find('.inside input')).toBeTruthy()
            expect(document.querySelector('[aria-describedby], [aria-invalid]')).toBeNull()
            expect(find(part('field.message')).id).toBe('')
        },
    )

    it('follows controls that are added, replaced and removed', async () => {
        const app = await render(
            `<b-field message="Wrong" type="is-danger" :addons="false">
                <b-input v-if="first" :type="type" />
                <keep-alive><b-select v-if="second" /></keep-alive>
            </b-field>`,
            { first: false, second: false, type: 'text' },
        )
        expect(find(part('field.message')).id).toBe('')

        await app.setData({ first: true, second: true })
        await settle()
        expect(described('input')).toEqual(['Wrong'])
        expect(described('select')).toEqual(['Wrong'])

        await app.setData({ type: 'textarea', second: false })
        await settle()
        expect(described('textarea')).toEqual(['Wrong'])
        expect(invalid('textarea')).toBe('true')

        await app.setData({ first: false, second: true })
        await settle()
        expect(described('select')).toEqual(['Wrong'])

        await app.setData({ second: false })
        await settle()
        expect(find(part('field.message')).id).toBe('')
    })

    it('follows a control in another component, which does not render the field again', async () => {
        const state = reactive({ shown: false, type: 'text', hint: undefined as unknown })
        const Inner: Component = {
            components,
            setup: () => ({ state }),
            template:
                '<b-input v-if="state.shown" :type="state.type" :aria-describedby="state.hint" />',
        }
        await render(
            '<b-field message="Wrong" type="is-danger"><component :is="inner" /></b-field>',
            { inner: Inner },
        )
        expect(find(part('field.message')).id).toBe('')

        state.shown = true
        await settle()
        expect(described()).toEqual(['Wrong'])
        expect(invalid()).toBe('true')

        state.type = 'textarea'
        await settle()
        expect(described('textarea')).toEqual(['Wrong'])

        state.hint = 'hint'
        await settle()
        state.hint = undefined
        await settle()
        expect(described('textarea')).toEqual(['Wrong'])

        state.shown = false
        await settle()
        expect(find(part('field.message')).id).toBe('')
    })

    it('describes a control that another component adds to a horizontal field', async () => {
        const state = reactive({ shown: false })
        const Inner: Component = {
            components,
            setup: () => ({ state }),
            template: '<b-input v-if="state.shown" />',
        }
        await render(
            '<b-field message="Wrong" horizontal><p>Text</p><component :is="inner" /></b-field>',
            { inner: Inner },
        )
        expect(find(part('field.message')).id).toBe('')
        state.shown = true
        await settle()
        expect(described()).toEqual(['Wrong'])
    })

    it('describes a control that another component adds next to others', async () => {
        const state = reactive({ shown: false })
        const Inner: Component = {
            components,
            setup: () => ({ state }),
            template: '<b-select v-if="state.shown" />',
        }
        await render(
            `<b-field message="Wrong" type="is-danger" :addons="false">
                <b-input /><component :is="inner" />
            </b-field>`,
            { inner: Inner },
        )
        state.shown = true
        await settle()
        expect(described('select')).toEqual(['Wrong'])
        expect(invalid('select')).toBe('true')
    })

    it('follows a type that is changed in place, without a message', async () => {
        const type = reactive({ 'is-danger': false })
        await render('<b-field :type="type"><b-checkbox /></b-field>', { type })
        expect(invalid()).toBeNull()
        type['is-danger'] = true
        await settle()
        expect(invalid()).toBe('true')
    })

    it.each([
        ['a control in the label', '<template #label><b-checkbox /></template>'],
        ['a hidden input', '<b-input type="hidden" />'],
    ])('gives the message no id for %s', async (_, content) => {
        await render(`<b-field message="Wrong">${content}</b-field>`)
        expect(document.querySelector('input')).toBeTruthy()
        expect(find(part('field.message')).id).toBe('')
    })

    it.each(['', 'horizontal', 'grouped'])('follows a message slot: %s', async (props) => {
        const app = await render(
            `<b-field ${props}><b-input /><b-select />
                <template v-if="shown" #message>Slot</template>
            </b-field>`,
            { shown: false },
        )
        for (const shown of [true, false, true]) {
            await app.setData({ shown })
            await settle()
            const expected = shown ? ['Slot'] : []
            expect(described('input')).toEqual(expected)
            expect(described('select')).toEqual(expected)
            expect(document.querySelectorAll('[aria-describedby]').length).toBe(shown ? 2 : 0)
        }
    })

    it('describes the button of a colorpicker, which cannot be invalid', async () => {
        await render('<b-field message="Wrong" type="is-danger"><b-colorpicker /></b-field>')
        expect(described(`${part('colorpicker')} button`)).toEqual(['Wrong'])
        expect(document.querySelectorAll('[aria-describedby]').length).toBe(1)
        expect(document.querySelector('[aria-invalid]')).toBeNull()
    })

    const nativeInputs = [
        ['b-checkbox', 'input', 'true'],
        ['b-checkbox-button native-value="a"', 'input', 'true'],
        ['b-radio native-value="a"', 'input', null],
        ['b-radio-button native-value="a"', 'input', null],
        ['b-switch', 'input', 'true'],
        ['b-slider', '.b-slider-thumb', 'true'],
    ] as const

    it.each(nativeInputs)(
        'adds its own when <%s> has the attributes of the app on its root',
        async (control, selector, expected) => {
            const app = await render(
                `<b-field message="Wrong" :type="type">
                    <${control} class="root" aria-describedby="hint" aria-invalid="true" />
                </b-field>`,
                { type: 'is-danger' },
            )
            expect(described(selector)).toEqual(['Wrong'])
            expect(invalid(selector)).toBe(expected)
            await app.setData({ type: '' })
            await settle()
            expect(invalid(selector)).toBeNull()
            expect(find('.root').getAttribute('aria-describedby')).toBe('hint')
            expect(invalid('.root')).toBe('true')
        },
    )

    it('keeps the attributes of the app on a rate, which has them on the slider', async () => {
        const app = await render(
            `<b-field message="Wrong" :type="type">
                <b-rate aria-describedby="hint" :aria-invalid="isInvalid" />
            </b-field>`,
            { type: 'is-danger', isInvalid: undefined as unknown },
        )
        expect(find(part('rate')).getAttribute('aria-describedby')).toBe('hint')
        expect(invalid(part('rate'))).toBe('true')
        // the same value, but now it is of the app
        await app.setData({ isInvalid: true })
        await settle()
        await app.setData({ type: '' })
        await settle()
        expect(invalid(part('rate'))).toBe('true')
    })

    it('describes the native color picker', async () => {
        const userAgent = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Android')
        await render(`<b-field message="Wrong" type="is-danger">
            <b-colorpicker mobile-native />
        </b-field>`)
        userAgent.mockRestore()
        expect(described('input[type="color"]')).toEqual(['Wrong'])
        expect(invalid('input[type="color"]')).toBe('true')
    })

    describe('when a control is removed before it is described', () => {
        const errors: unknown[] = []
        const onError = (error: unknown) => errors.push(error)
        const controls = [...nativeInputs.map(([control]) => control), 'b-rate', 'b-input']

        beforeEach(() => {
            errors.length = 0
            process.on('unhandledRejection', onError)
        })
        afterEach(() => {
            process.off('unhandledRejection', onError)
        })

        it.each(controls)('does not fail when the page is unmounted: %s', async (control) => {
            const template = `<b-field message="Wrong" type="is-danger"><${control} /></b-field>`
            const app = createApp({ components, template })
            app.config.errorHandler = onError
            app.mount(document.createElement('div'))
            app.unmount()
            await new Promise((resolve) => setTimeout(resolve))
            expect(errors).toEqual([])
        })

        it.each([
            ...controls.map((control) => [control, 'message="Wrong"', 1] as const),
            ...controls.map((control) => [control, '', 0] as const),
        ])('does not fail when only it is unmounted: %s %s', async (control, props, count) => {
            const Page: Component = {
                components,
                data: () => ({ shown: true }),
                mounted(this: { shown: boolean }) {
                    this.shown = false
                },
                template: `<b-field ${props} type="is-danger" :addons="false">
                    <${control} v-if="shown" /><b-select />
                </b-field>`,
            }
            const host = document.createElement('div')
            const app = createApp(Page)
            app.config.errorHandler = onError
            app.mount(host)
            await new Promise((resolve) => setTimeout(resolve))
            expect(errors).toEqual([])
            expect(host.querySelectorAll('[aria-describedby]').length).toBe(count)
            app.unmount()
        })
    })

    it.each([
        ['in one field', 'div'],
        ['in nested fields', BField],
    ])('looks at controls that change together only a few times: %s', async (_, item) => {
        const total = 50
        const state = reactive({ text: 'a', first: 'a' })
        let looks = 0
        let created = 0
        const BControl: Component = {
            mixins: [FieldControlMixin],
            setup: () => ({ state, isFirst: created++ === 0 }),
            methods: {
                getDescribedElements(this: { $el: HTMLElement }) {
                    looks++
                    return [this.$el]
                },
            },
            template: '<input :title="isFirst ? state.first : state.text">',
        }
        await render(
            `<b-field message="Wrong" :addons="false">
                <component :is="item" v-for="i in ${total}" :key="i"><component :is="control" /></component>
            </b-field>`,
            { item, control: BControl },
        )
        expect(document.querySelectorAll('input[aria-describedby]').length).toBe(total)
        // each look at all of them would be 50 more for every control
        expect(looks).toBeLessThanOrEqual(total * 6)
        looks = 0
        state.text = 'b'
        await settle()
        expect(looks).toBeGreaterThan(0)
        expect(looks).toBeLessThanOrEqual(total * 6)
        // one control: the message looks at all, and then only it is described
        looks = 0
        state.first = 'b'
        await settle()
        expect(looks).toBeGreaterThan(0)
        expect(looks).toBeLessThanOrEqual(total + 5)
    })

    it('updates a kept-alive control that comes back', async () => {
        const app = await render(
            `<b-field :message="message" :type="type">
                <keep-alive><b-input v-if="shown" /></keep-alive>
            </b-field>`,
            { shown: true, message: 'Wrong', type: 'is-danger' },
        )
        await app.setData({ shown: false })
        await app.setData({ message: '', type: '' })
        await app.setData({ shown: true })
        await settle()
        expect(find().hasAttribute('aria-describedby')).toBe(false)
        expect(invalid()).toBeNull()
    })

    it('gives every message its own id, also in several apps', async () => {
        await render('<b-field message="One"><b-input /></b-field>')
        const other = mount(BField, {
            props: { message: 'Two' },
            slots: { default: () => h(BInput) },
            attachTo: document.body,
        })
        await settle()
        const ids = [...document.querySelectorAll(part('field.message'))].map(({ id }) => id)
        expect(new Set(ids).size).toBe(2)
        expect(ids).not.toContain('')
        other.unmount()
    })

    it('is linked after hydration, without a mismatch', async () => {
        const Page: Component = {
            components,
            template: `<div>
                <b-field class="one" message="One" type="is-danger"><b-input /></b-field>
                <b-field class="two" horizontal type="is-danger">
                    <p>Text</p><b-input />
                    <template #message>Two</template>
                </b-field>
                <b-field class="three" grouped message="Three"><b-input /><b-input /></b-field>
            </div>`,
        }
        const html = await renderToString(createSSRApp(Page))
        expect(html).not.toMatch(/aria-describedby|aria-invalid|b-message/)

        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const error = vi.spyOn(console, 'error').mockImplementation(() => {})
        const host = document.createElement('div')
        host.innerHTML = html
        document.body.append(host)
        const app = createSSRApp(Page)
        app.mount(host)
        await settle()
        expect(described('.one input')).toEqual(['One'])
        expect(described('.two input')).toEqual(['Two'])
        expect(described('.three input')).toEqual(['Three'])
        expect(invalid('.one input')).toBe('true')
        expect(warn).not.toHaveBeenCalled()
        expect(error).not.toHaveBeenCalled()
        app.unmount()
        host.remove()
        vi.restoreAllMocks()
    })

    it('is linked if only the browser renders the control', async () => {
        const page = (hasControl: boolean) => ({
            components: { BField, BSelect },
            data: () => ({ hasControl }),
            template: `<b-field message="One"><b-select v-if="hasControl" /></b-field>`,
        })
        const host = document.createElement('div')
        host.innerHTML = await renderToString(createSSRApp(page(false)))
        document.body.append(host)

        // Vue warns about the mismatch, which is what this test is about
        vi.spyOn(console, 'warn').mockImplementation(() => {})
        vi.spyOn(console, 'error').mockImplementation(() => {})
        const app = createSSRApp(page(true))
        const onError = vi.fn()
        app.config.errorHandler = onError
        app.mount(host)
        await settle()
        expect(onError).not.toHaveBeenCalled()
        expect(described('select')).toEqual(['One'])
        app.unmount()
        host.remove()
        vi.restoreAllMocks()
    })

    it('is linked to a control with several roots', async () => {
        const Control = {
            extends: BInput,
            template: '<span>Before</span><input ref="input">',
        }
        const onError = vi.fn()
        const wrapper = mount(
            {
                components: { BField, Control },
                template: '<b-field message="One"><control /></b-field>',
            },
            { attachTo: document.body, global: { config: { errorHandler: onError } } },
        )
        await settle()
        expect(onError).not.toHaveBeenCalled()
        expect(described('input')).toEqual(['One'])
        wrapper.unmount()
    })
})
