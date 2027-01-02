import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { createApp, nextTick } from 'vue'

import Buefy, { BButton, BuefyOptions, defineCssAdapter } from '../index'
import type {
    BuefyConfigOptions,
    CssAdapterFunction,
    CssColor,
    CssPart,
    CssPartName,
    CssPartStates,
    CssSize,
} from '../index'
import { buefyClass, getRootPartAttrs } from './cssAdapter'
import { tailwindLikeAdapter } from '../../test-browser/example-adapter'

const adapterX = defineCssAdapter(() => 'x')

let wrapper: VueWrapper | undefined
afterEach(() => wrapper?.unmount())

/** What an adapter gets for the first element of a part. */
const ask = <Name extends CssPartName>(template: string, name: Name) => {
    const parts: CssPart[] = []
    const cssAdapter: CssAdapterFunction = (part) => {
        parts.push(part)
        return undefined
    }
    wrapper = mount(
        { template },
        { global: { plugins: [[Buefy, { cssAdapter: defineCssAdapter(cssAdapter) }]] } },
    )
    return parts.find((part) => part.name === name) as unknown as CssPart<Name>
}

const show = (template: string, ...adapters: CssAdapterFunction[]) => {
    wrapper = mount(
        { template },
        { global: { plugins: [[Buefy, { cssAdapter: adapters.map(defineCssAdapter) }]] } },
    )
    return wrapper
}

describe('the cssAdapter option', () => {
    it('gives the name, the state and the classes of a part', () => {
        expect(
            ask(`<b-button type="is-primary" size="is-small" loading class="own" />`, 'button'),
        ).toEqual({
            name: 'button',
            state: {
                type: 'primary',
                tone: undefined,
                size: 'small',
                rounded: false,
                loading: true,
                outlined: false,
                expanded: false,
                inverted: false,
                focused: false,
                active: false,
                hovered: false,
                selected: false,
            },
            classes: ['button', 'is-small', 'is-primary', 'is-loading'],
        })
    })

    it.each([
        [`type="is-danger"`, 'danger', undefined],
        [`type="is-primary is-light"`, 'primary', 'light'],
        [`type="is-light is-primary"`, 'primary', 'light'],
        [`type="is-link  is-dark"`, 'link', 'dark'],
        [`type="is-light"`, 'light', undefined],
        [`:type="{ 'is-info': true, 'is-danger': false }"`, 'info', undefined],
        [`:type="{ 'is-info': true, 'is-light': true }"`, 'info', 'light'],
        [`type="brand"`, 'brand', undefined],
        [`type=""`, undefined, undefined],
        ['', undefined, undefined],
    ])('reads the color of %s', (attribute, type, tone) => {
        expect(ask(`<b-button ${attribute} />`, 'button').state).toMatchObject({ type, tone })
    })

    it('tells what has no class', () => {
        expect(
            ask(`<b-radio model-value="a" native-value="a" />`, 'radio.check').state.checked,
        ).toBe(true)
        expect(ask(`<b-switch model-value="a" true-value="a" />`, 'switch').state.checked).toBe(
            true,
        )
        expect(ask(`<b-checkbox-button type="is-info" />`, 'checkbox-button').state).toMatchObject({
            type: 'info',
            checked: false,
        })
        expect(ask(`<b-field position="is-right" grouped />`, 'field.group').state).toMatchObject({
            grouped: true,
            addons: false,
            wrap: false,
            position: 'right',
        })
        expect(ask(`<b-dropdown position="is-auto-left" />`, 'dropdown.menu').state.position).toBe(
            'bottom-left',
        )
    })

    it('asks again when the state changes', async () => {
        const Page = {
            props: { loading: Boolean },
            template: `<b-button :loading="loading" />`,
        }
        const cssAdapter: CssAdapterFunction = (part) =>
            part.name === 'button' && part.state.loading ? 'busy' : 'idle'
        const page = mount(Page, {
            global: { plugins: [[Buefy, { cssAdapter: defineCssAdapter(cssAdapter) }]] },
        })
        expect(page.classes()).toEqual(['idle'])
        await page.setProps({ loading: true })
        expect(page.classes()).toEqual(['busy'])
        page.unmount()
    })

    it.each([
        ['a text', 'x y', 'x y own'],
        ['a list with empty places', ['x', false, null, undefined, 'y'] as const, 'x y own'],
        ['an empty text', '', 'own'],
        ['nothing', undefined, 'button own is-small'],
        ['null', null, 'button own is-small'],
    ])('takes %s', (_, answer, expected) => {
        const html = show(`<b-button size="is-small" class="own" />`, () => answer as string)
        expect([...html.classes()].sort()).toEqual(expected.split(' ').sort())
    })

    it('keeps the classes that scripts need', () => {
        const html = show(`<b-numberinput /><b-modal model-value />`, () => 'x').html()
        expect(html).toContain('class="b-numberinput x"')
        expect(html).toContain('class="animation-content x"')
    })

    it.each([
        'select',
        'checkbox.input',
        'radio.input',
        'switch.input',
        'checkbox-button.input',
        'radio-button.input',
    ] as CssPartName[])('gives the native control of %s no empty class', async (part) => {
        const tag = part === 'select' ? 'select' : 'input'
        const template = `<b-${part.replace('.input', '')} />`
        for (const adapters of [[], [() => undefined]]) {
            expect(
                show(template, ...adapters)
                    .get(tag)
                    .attributes(),
            ).not.toHaveProperty('class')
            wrapper!.unmount()
        }
        const html = show(template, ({ name }) => (name === part ? 'x' : undefined))
        expect(html.get(tag).classes()).toEqual(['x'])
    })

    it('keeps a class of the app on a native select', async () => {
        const template = `<b-select :compat-fallthrough="false" class="own" />`
        expect(show(template).get('select').classes()).toEqual(['own'])
        wrapper!.unmount()
        expect(
            show(template, () => 'x')
                .get('select')
                .classes(),
        ).toEqual(['own', 'x'])
    })

    it('belongs to an app, and can be changed and turned off', async () => {
        const create = (options: BuefyConfigOptions) => {
            const app = createApp({ template: `<b-button />` })
            app.use(Buefy, options)
            return { app, host: document.createElement('div') }
        }
        const one = create({ cssAdapter: defineCssAdapter(() => 'one') })
        const two = create({})
        one.app.mount(one.host)
        two.app.mount(two.host)
        expect(one.host.querySelector('button')!.className).toBe('one')
        expect(two.host.querySelector('button')!.className).toBe('button')
        one.app.unmount()
        two.app.unmount()

        const three = create({ cssAdapter: defineCssAdapter(() => 'one') })
        three.app.config.globalProperties.$buefy.config.setOptions({ cssAdapter: null })
        three.app.mount(three.host)
        expect(three.host.querySelector('button')!.className).toBe('button')
        three.app.unmount()
    })

    it('asks the adapters of a list until one has an answer', () => {
        const asked: string[] = []
        const answerWith =
            (name: string, answer: ReturnType<CssAdapterFunction>): CssAdapterFunction =>
            () => {
                asked.push(name)
                return answer
            }
        const none = [answerWith('a', undefined), answerWith('b', null)]
        const classesWith = (...adapters: CssAdapterFunction[]) => {
            asked.length = 0
            const html = show('<b-button />', ...adapters)
            const { className } = html.element
            html.unmount()
            return className
        }
        expect(classesWith(...none, answerWith('c', 'x'), answerWith('d', 'y'))).toBe('x')
        expect(asked).toEqual(['a', 'b', 'c'])
        // these are answers too: no classes
        expect(classesWith(answerWith('a', ''), answerWith('b', 'y'))).toBe('')
        expect(classesWith(answerWith('a', []), answerWith('b', 'y'))).toBe('')
        expect(asked).toEqual(['a'])
        expect(classesWith(...none)).toBe('button')
        expect(classesWith()).toBe('button')
    })

    describe('from several places that a tool has merged', () => {
        /** What `defuFn` of `defu` makes of an option, as Nuxt does for an app and its layers. */
        const merge = (own: unknown, layer: unknown): unknown => {
            if (typeof own === 'function') return own(layer)
            return Array.isArray(own) && Array.isArray(layer) ? [...own, ...layer] : own
        }

        const asked: string[] = []
        const named = (name: string) =>
            defineCssAdapter(() => {
                asked.push(name)
                return undefined
            })

        it.each<[string, () => unknown[], string[]]>([
            ['one and one', () => [named('app'), named('layer')], ['app', 'layer']],
            [
                'a list and one',
                () => [[named('app'), named('app 2')], named('layer')],
                ['app', 'app 2', 'layer'],
            ],
            [
                'one and a list',
                () => [named('app'), [named('layer'), named('layer 2')]],
                ['app', 'layer', 'layer 2'],
            ],
            ['two lists', () => [[named('app')], [named('layer')]], ['app', 'layer']],
            [
                'three layers',
                () => [named('app'), named('layer'), [named('base')]],
                ['app', 'layer', 'base'],
            ],
        ])('asks all of them, the app first: %s', (_, places, expected) => {
            asked.length = 0
            const cssAdapter = places().reduce(merge) as BuefyConfigOptions['cssAdapter']
            const page = mount(BButton, { global: { plugins: [[Buefy, { cssAdapter }]] } })
            expect(asked).toEqual(expected)
            expect(page.classes()).toEqual(['button'])
            page.unmount()
        })
    })

    it('makes one list of the option when it is set, and not for each element', () => {
        const app = createApp({})
        const nested = [[adapterX], [undefined, adapterX]] as unknown as typeof adapterX
        app.use(Buefy, { cssAdapter: nested })
        const { config } = app.config.globalProperties.$buefy
        const adapters = config.getOptions().cssAdapter as unknown[]
        expect(adapters.map((adapter) => typeof adapter)).toEqual(['function', 'function'])
        // the result can be set again, as an app does that changes some of the options
        config.setOptions(config.getOptions())
        expect(config.getOptions().cssAdapter).toEqual(adapters)
    })

    it('allows empty places in a list', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const isDark = false as boolean
        const cssAdapter = [undefined, null, isDark && adapterX, adapterX]
        const page = mount(BButton, { global: { plugins: [[Buefy, { cssAdapter }]] } })
        expect(page.classes()).toEqual(['x'])
        expect(warn).not.toHaveBeenCalled()
        page.unmount()
        warn.mockRestore()
    })

    it.each([
        ['a plain function', () => 'y'],
        ['a text', 'y'],
        ['an object', {}],
        ['an object that looks like one', { isCssAdapter: true }],
        ['a list with a plain function', [() => 'y', adapterX]],
    ])('warns about %s, and does not use it', (_, wrong) => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const options = { cssAdapter: wrong } as BuefyConfigOptions
        const page = mount(BButton, { global: { plugins: [[Buefy, options]] } })
        // one that is wrong doesn't take the others away
        expect(page.classes()).toEqual([Array.isArray(wrong) ? 'x' : 'button'])
        expect(warn).toHaveBeenCalledTimes(1)
        expect(warn).toHaveBeenCalledWith(expect.stringContaining('`defineCssAdapter()`'))
        page.unmount()
        warn.mockRestore()
    })

    it('reaches what code opens', async () => {
        const app = createApp({ template: '<i />' })
        app.use(Buefy, { cssAdapter: defineCssAdapter(({ name }) => `part-${name}`) })
        app.mount(document.createElement('div'))
        const modal = app.config.globalProperties.$buefy.modal.open('Text')
        await nextTick()
        expect(document.querySelector('.part-modal')).not.toBeNull()
        modal.close()
        app.unmount()
    })
})

describe('an example adapter for a button and an input', () => {
    it('gives all classes of a button', () => {
        const html = show(
            `<b-button type="is-danger" size="is-small" outlined expanded class="mt-4">Delete</b-button>`,
            tailwindLikeAdapter,
        )
        expect(html.classes()).toEqual(
            'inline-flex items-center border h-8 text-xs border-red-600 text-red-700 rounded-md w-full mt-4'.split(
                ' ',
            ),
        )
    })

    it('gives the space for the icons of an input', () => {
        const html = show(
            `<b-field type="is-danger"><b-input icon="home" custom-class="font-mono" /></b-field>`,
            tailwindLikeAdapter,
        )
        expect(html.find('input').classes()).toEqual(
            'block w-full border ps-10 pe-10 h-10 text-base border-red-600 rounded-md font-mono'.split(
                ' ',
            ),
        )
        // the other components still have the classes of Buefy
        expect(html.find('.field').exists()).toBe(true)
    })
})

// Checked by `npm run type-check`
describe('the types of the cssAdapter option', () => {
    it('know the state of each part', () => {
        const adapter: CssAdapterFunction = ({ name, state }) => {
            switch (name) {
                case 'button':
                    expectTypeOf(state).toEqualTypeOf<CssPartStates['button']>()
                    // @ts-expect-error a button has no side
                    return state.side
                case 'input.icon':
                    expectTypeOf(state.side).toEqualTypeOf<'left' | 'right'>()
                    return state.side
                // @ts-expect-error no such part
                case 'buton':
                    return ''
            }
        }
        const options: BuefyConfigOptions = { cssAdapter: defineCssAdapter(adapter) }
        // @ts-expect-error a plain function
        const plain: BuefyConfigOptions = { cssAdapter: adapter }
        // @ts-expect-error not a class
        const wrong: CssAdapterFunction = () => 1
        expect([options, plain, wrong, BuefyOptions]).toBeDefined()
    })

    it('have names for what many parts share', () => {
        const getLook = ({ type = 'plain' }: CssColor, size: CssSize = 'normal') =>
            `${type} ${size}`
        const adapter: CssAdapterFunction = ({ name, state }) =>
            name === 'button' || name === 'input' ? getLook(state, state.size) : undefined
        expect(show('<b-button type="is-info" />', adapter).classes()).toEqual(['info', 'normal'])
    })

    it('allow a map with a function for each part', () => {
        type PartMap = { [Name in CssPartName]?: (part: CssPart<Name>) => string }
        const map: PartMap = {
            button: ({ state }) => (state.loading ? 'busy' : ''),
            // @ts-expect-error no such state
            input: ({ state }) => state.side,
            // @ts-expect-error no such part
            inputs: () => '',
        }
        const look = <Name extends CssPartName>(part: CssPart<Name>) =>
            map[part.name as Name]?.(part)
        const adapter: CssAdapterFunction = (part) => look(part)
        expect(show('<b-button loading />', adapter).classes()).toEqual(['busy'])
    })
})

describe('the elements that hold the notices', () => {
    const open = (options: object, cssAdapter?: CssAdapterFunction) => {
        const app = createApp({ render: () => null })
        app.use(Buefy, { cssAdapter: cssAdapter && defineCssAdapter(cssAdapter) })
        app.mount(document.createElement('div'))
        app.config.globalProperties.$buefy.toast.open({ message: 'Text', queue: false, ...options })
    }
    const adapter: CssAdapterFunction = ({ name, state }) =>
        name === 'notices' ? `box at-${state.position}` : undefined
    const classes = () => Array.from(document.querySelectorAll('.notices'), (el) => el.className)

    afterEach(() => {
        vi.useRealTimers()
        document.body.innerHTML = ''
    })

    it('keep the names by which the next notice finds them', async () => {
        vi.useFakeTimers()
        open({}, () => '')
        open({}, () => '')
        await nextTick()
        expect(classes()).toEqual(['notices is-top', 'notices is-bottom'])
        expect(document.querySelectorAll('.notices.is-top > *')).toHaveLength(2)
        vi.runAllTimers()
        expect(classes()).toEqual([])
    })

    it('get the classes of each app that uses them', () => {
        vi.useFakeTimers()
        open({})
        expect(classes()).toEqual(['notices is-top', 'notices is-bottom'])
        open({}, adapter)
        const both = ['notices is-top box at-top', 'notices is-bottom box at-bottom']
        expect(classes()).toEqual(both)
        open({})
        open({}, adapter)
        expect(classes()).toEqual(both)
        vi.runAllTimers()
    })
})

// What a component itself can forget. `cssStates.ts` has to have every part and every state.
describe('the types for components', () => {
    it('find a wrong part, and a detail that is missing', () => {
        const vm = { $: { appContext: createApp({}).use(Buefy)._context } as never, buefyClass }
        expect(vm.buefyClass('dropdown.menu', 'a')).toBe('a')
        expect(vm.buefyClass('dropdown', 'a', true)).toBe('a')
        // @ts-expect-error no such part
        expect(vm.buefyClass('dropdown.mneu', 'a')).toBe('a')
        // @ts-expect-error `cssStates.ts` needs to know which of the two elements it is
        expect(vm.buefyClass('dropdown', 'a')).toBe('a')
        // @ts-expect-error this part has no detail
        expect(vm.buefyClass('dropdown.menu', 'a', true)).toBe('a')
        expect(getRootPartAttrs(vm, 'input.icon', 'a', 'left')).toEqual({ class: 'a' })
        // @ts-expect-error the side is missing
        expect(getRootPartAttrs(vm, 'input.icon', 'a')).toEqual({ class: 'a' })
    })
})
