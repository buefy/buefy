import fs from 'node:fs'
import path from 'node:path'

import { afterEach, beforeEach, describe, expect, expectTypeOf, it } from 'vitest'
import { createApp, h, nextTick } from 'vue'
import type { App, Component } from 'vue'
import { babelParse, parse } from 'vue/compiler-sfc'

import Buefy, * as exported from '../index'
import type { BuefyConfigOptions, BuefyTextOptions, BuefyTexts } from '../index'
import config from './config'
import { englishTexts, fillText, textsOf } from './texts'
import { part } from '../../test-adapters/parts'

/** A copy, because installed apps change the options. */
const defaults = { ...config }

type Texts = Record<string, Record<string, string>>

/** All names of texts, such as `dialog.confirm`. */
const keys = Object.entries(englishTexts as unknown as Texts).flatMap(([group, texts]) =>
    Object.keys(texts).map((key) => `${group}.${key}`),
)

const english = (name: string) => {
    const [group, key] = name.split('.')
    return (englishTexts as unknown as Texts)[group][key]
}

/** A language in which each text is its own name, in brackets, and still has its values. */
const marked = (language = ''): BuefyTexts => {
    const texts: Texts = {}
    for (const name of keys) {
        const [group, key] = name.split('.')
        const values = english(name).match(/\{\w+\}/g) ?? []
        ;(texts[group] ??= {})[key] = [`[${language}${name}]`, ...values].join(' ')
    }
    return texts as unknown as BuefyTexts
}

/** Together, these show every text. Add a new text here. */
const templates = [
    `<b-autocomplete clearable model-value="A" />`,
    `<b-carousel :interval="1e6" ref="carousel"><b-carousel-item>A</b-carousel-item></b-carousel>`,
    `<b-clockpicker />`,
    `<b-colorpicker inline alpha />`,
    `<b-colorpicker inline representation="square" />`,
    `<b-datepicker inline />`,
    `<b-datepicker inline type="month" />`,
    `<b-input type="password" password-reveal />`,
    `<b-message title="A">A</b-message>`,
    `<b-modal model-value>A</b-modal>`,
    `<b-navbar />`,
    `<b-notification>A</b-notification>`,
    `<b-numberinput />`,
    `<b-pagination page-input />`,
    `<b-pagination simple :total="30" :per-page="10" :model-value="2" />`,
    `<b-pagination simple :total="30" :per-page="1" :model-value="2" />`,
    `<b-sidebar model-value fullwidth />`,
    `<b-steps><b-step-item label="A">A</b-step-item></b-steps>`,
    `<b-table :data="[{ a: 1 }]" :columns="columns" checkable detailed detail-key="a" sort-multiple :sort-multiple-data="[{ field: 'a', order: 'asc' }]" />`,
    `<b-table ref="table" scrollable />`,
    `<b-tag closable>A</b-tag>`,
    `<b-tag closable attached>A</b-tag>`,
    `<b-theme-switcher />`,
    `<b-theme-switcher variant="dropdown" />`,
    `<b-timepicker inline enable-seconds hour-format="12" />`,
    `<b-tree :data="[]" />`,
]

/** The older options for a single text. Each new one also needs a text in `BuefyTexts`. */
const options: Record<string, string> = {
    defaultDialogConfirmText: 'dialog.confirm',
    defaultDialogCancelText: 'dialog.cancel',
    defaultClockpickerHoursLabel: 'clockpicker.hours',
    defaultClockpickerMinutesLabel: 'clockpicker.minutes',
    defaultPaginationAriaLabel: 'pagination.label',
    defaultPaginationAriaNextLabel: 'pagination.next',
    defaultPaginationAriaPreviousLabel: 'pagination.previous',
    defaultThemeSwitcherLabel: 'themeSwitcher.label',
    defaultThemeSwitcherLightLabel: 'themeSwitcher.light',
    defaultThemeSwitcherDarkLabel: 'themeSwitcher.dark',
    defaultThemeSwitcherSystemLabel: 'themeSwitcher.system',
}

describe('texts', () => {
    let apps: App[]

    const install = (config: BuefyConfigOptions, root: Component) => {
        const app = createApp(root).use(Buefy, config)
        apps.push(app)
        const el = document.createElement('div')
        document.body.append(el)
        const vm = app.mount(el)
        return { app, el, vm }
    }

    /** The page with everything that has a text, in one app. */
    const showAll = async (config: BuefyConfigOptions) => {
        const { app, vm } = install(config, {
            data: () => ({
                columns: [{ field: 'a', label: 'Name', sortable: true, searchable: true }],
            }),
            template: `<div>${templates.join('')}</div>`,
        })
        ;(vm.$refs.carousel as { isPause: boolean }).isPause = true
        // no table is too wide in jsdom, which has no layout
        ;(vm.$refs.table as InstanceType<typeof exported.BTable>).$data._needsScrollStop = true
        const { $buefy } = app.config.globalProperties
        $buefy.dialog.confirm({ message: 'A' })
        // a timer that closes it could run after the tests
        $buefy.snackbar.open({ message: 'A', indefinite: true })
        await nextTick()
        await nextTick()
        return document.body.innerHTML.replace(/&amp;/g, '&')
    }

    beforeEach(() => {
        apps = []
    })

    afterEach(() => {
        apps.forEach((app) => app.unmount())
        document.body.innerHTML = ''
    })

    it('can all be changed with the option', async () => {
        const html = await showAll({ texts: marked() })
        expect(keys.filter((name) => !html.includes(`[${name}]`))).toEqual([])
        expect(html).toContain('[pagination.items] 11 20 30')
        expect(html).toContain('[pagination.item] 2 30')
        expect(html).toContain('[table.search] Name')
        // the cell of the row comes after it
        expect(html).toMatch(/<span id="b-table-\d+-before" hidden="">\[table\.checkRow\]<\/span>/)
        expect(html).toContain('[themeSwitcher.button] [themeSwitcher.label]')
    })

    it('stay English for each one that is missing', async () => {
        const texts = { dialog: { confirm: 'Ja' }, carousel: { pause: undefined } }
        const html = await showAll({ texts })
        expect(html).toMatch(/>\s*Ja\s*</)
        expect(html).toMatch(/>\s*Cancel\s*</)
        expect(html).toMatch(/>\s*Pause\s*</)
        expect(html).toMatch(/>\s*11-20 \/ 30\s*</)
        expect(html).toContain('aria-label="Color theme: Match system theme"')
    })

    it('can be empty', () => {
        const { el } = install(
            { texts: { tree: { empty: '' } } },
            { template: `<b-tree :data="[]" />` },
        )
        expect(el.querySelector('.b-tree-empty')!.textContent!.trim()).toBe('')
    })

    describe('the order', () => {
        const BDialog = (props: object = {}) => h(exported.BDialog, { modelValue: true, ...props })
        const confirmText = async (config: BuefyConfigOptions, props?: object) => {
            install(config, { render: () => BDialog(props) })
            await nextTick()
            return Array.from(document.querySelectorAll(`${part('dialog')} button`)).pop()!
                .textContent
        }
        const texts = { dialog: { confirm: 'text' } }

        it.each([
            ['a prop', 'prop', { texts, defaultDialogConfirmText: 'option' }, 'prop'],
            [
                'the older option',
                undefined,
                { texts, defaultDialogConfirmText: 'option' },
                'option',
            ],
            ['the text', undefined, { texts }, 'text'],
            ['English', undefined, {}, 'OK'],
        ])('starts with %s', async (_, prop, config, expected) => {
            const text = await confirmText(config, prop ? { confirmText: prop } : {})
            expect(text?.trim()).toBe(expected)
        })

        it.each(
            Object.entries(options).flatMap(([option, name]) => [
                [option, null, name],
                [option, undefined, name],
            ]),
        )('skips %s if it is %s', async (option, value, name) => {
            const html = await showAll({ texts: marked(), [option!]: value })
            expect(html).toContain(`[${name}]`)
        })

        it.each(Object.entries(options))('lets %s win', async (option, name) => {
            const html = await showAll({ texts: marked(), [option]: 'My own' })
            expect(html).toContain('My own')
            expect(html).not.toContain(`[${name}]`)
        })
    })

    it('name only what Buefy draws itself, not what an app puts in a slot', () => {
        const slot = (name: string) =>
            `<template #${name}="{ page }"><b-pagination-button :page="page">Own</b-pagination-button></template>`
        const { el } = install(
            {},
            {
                template: `<b-pagination :total="60" :model-value="2">${slot('previous')}${slot('next')}</b-pagination>`,
            },
        )
        const own = Array.from(el.querySelectorAll('a')).filter((a) => a.textContent === 'Own')
        expect(own.map((a) => a.getAttribute('aria-label'))).toEqual([null, null])
    })

    it('leave a pagination with a title its own name', () => {
        const nameOf = (attrs: string) => {
            const { el } = install({}, { template: `<b-pagination ${attrs} />` })
            return el.querySelector('nav')!.getAttribute('aria-label')
        }
        expect(nameOf('title="Orders"')).toBeNull()
        expect(nameOf('title="Orders" aria-label="Pages"')).toBe('Pages')
        expect(nameOf('title=""')).toBe('Pagination')
    })

    it.each([
        ['a prop', { props: { texts: { default: null } } }],
        ['data', { data: () => ({ texts: null }) }],
        ['setup()', { setup: () => ({ texts: null }) }],
    ])('stay apart from `texts` that an app adds with %s', (_, own) => {
        const OwnTag = { extends: exported.BTag, ...own } as Component
        const { el } = install(
            {},
            { components: { OwnTag }, template: `<own-tag closable>A</own-tag>` },
        )
        expect(el.querySelector(part('tag.close'))!.getAttribute('aria-label')).toBe('Remove')
    })

    it.each([
        ['b-carousel', 'aria-next-label'],
        ['b-carousel', 'aria-previous-label'],
        ['b-carousel-list', 'aria-next-label'],
        ['b-carousel-list', 'aria-previous-label'],
        [`b-table checkable :columns="[{ field: 'a' }]"`, 'aria-check-all-label'],
        ['b-tag closable', 'aria-close-label'],
        ['b-message title="A"', 'aria-close-label'],
        ['b-notification', 'aria-close-label'],
        ['b-steps', 'aria-next-label'],
        ['b-steps', 'aria-previous-label'],
        ['b-datepicker inline', 'aria-next-label'],
        ['b-datepicker inline', 'aria-previous-label'],
        ['b-numberinput', 'aria-plus-label'],
        ['b-numberinput', 'aria-minus-label'],
        ['b-pagination', 'aria-next-label'],
        ['b-pagination', 'aria-previous-label'],
        ['b-pagination', 'aria-label'],
    ])('of <%s> lose to %s', (tag, prop) => {
        const { el } = install({ texts: marked() }, { template: `<${tag} ${prop}="Mine" />` })
        expect(el.querySelectorAll('[aria-label="Mine"]')).toHaveLength(1)
    })

    it('belong to one app', async () => {
        const [first, second] = ['nl:', 'fr:'].map((language) =>
            install({ texts: marked(language) }, { template: `<b-navbar /><b-tree :data="[]" />` }),
        )
        expect(first.el.innerHTML).toContain('[nl:navbar.label]')
        expect(first.el.innerHTML).toContain('[nl:tree.empty]')
        expect(first.el.innerHTML).not.toContain('[fr:')
        expect(second.el.innerHTML).toContain('[fr:navbar.label]')
        expect(second.el.innerHTML).not.toContain('[nl:')
        second.app.config.globalProperties.$buefy.dialog.alert('A')
        await nextTick()
        expect(document.querySelector(part('dialog'))!.textContent).toContain('[fr:dialog.confirm]')
    })

    describe('changed while the app runs', () => {
        it('apply to new components, and to all of them with a new key', async () => {
            const { app, el, vm } = install(
                { texts: marked('nl:') },
                {
                    data: () => ({ language: 'nl', isMore: false }),
                    template: `<div :key="language"><b-tree :data="[]" /><b-navbar v-if="isMore" /></div>`,
                },
            )
            const data = vm as unknown as { language: string; isMore: boolean }
            app.config.globalProperties.$buefy.config.setOptions({ texts: marked('fr:') })
            data.isMore = true
            await nextTick()
            expect(el.innerHTML).toContain('[nl:tree.empty]')
            expect(el.innerHTML).toContain('[fr:navbar.label]')
            data.language = 'fr'
            await nextTick()
            expect(el.innerHTML).toContain('[fr:tree.empty]')
            expect(el.innerHTML).not.toContain('[nl:')
        })

        it('go back to English with the English texts', () => {
            const { app } = install({ texts: marked() }, { render: () => null })
            const { config } = app.config.globalProperties.$buefy
            config.setOptions({ texts: { tree: { empty: 'Leer' } } })
            expect(config.getOptions().texts).toEqual({ ...marked(), tree: { empty: 'Leer' } })
            config.setOptions({ texts: englishTexts })
            expect(config.getOptions().texts).toEqual(englishTexts)
        })
    })

    it('can be sent as JSON', () => {
        expect(JSON.parse(JSON.stringify(englishTexts))).toEqual(englishTexts)
        expect(keys.map(english).filter((text) => typeof text !== 'string' || !text)).toEqual([])
    })

    it('are not changed by a component', () => {
        const texts = textsOf({ texts: null }, 'tree', englishTexts.tree)
        expect(texts).toEqual(englishTexts.tree)
        expect(texts).not.toBe(englishTexts.tree)
    })

    it('are filled in, in any order', () => {
        const values = { first: 0, last: '{first}' }
        expect(fillText('{last} {first} {first} {other}', values)).toBe('{first} 0 0 {other}')
        expect(fillText('{constructor} {first}', values)).toBe('{constructor} 0')
    })

    it('have types that find mistakes in a language', () => {
        expectTypeOf<typeof englishTexts>().toEqualTypeOf<BuefyTexts>()
        const { tree, ...rest } = englishTexts
        // @ts-expect-error a group is missing
        const noGroup: BuefyTexts = rest
        // @ts-expect-error a text is missing
        const noText: BuefyTexts = { ...rest, tree: {} }
        // @ts-expect-error a misspelled text
        const wrongText: BuefyTexts = { ...rest, tree: { ...tree, emtpy: '' } }
        // @ts-expect-error a misspelled text, also for only some of them
        const wrongOption: BuefyTextOptions = { tree: { emtpy: '' } }
        const some: BuefyConfigOptions = { texts: { tree: { empty: '' } } }
        expect([noGroup, noText, wrongText, wrongOption, some]).toHaveLength(5)
    })
})

/** What the tests below find, but isn't a text: the line from the message, such as `BTag.size: A b`. */
const allowed: string[] = [
    // deprecated: a dialog has no close button, so nobody sees it
    'BDialog.closeButtonAriaLabel: close',
]

/**
 * These fail when Buefy gets a text that an app can't translate.
 *
 * @remarks
 * They read the templates, the defaults of props and the names of options. Scripts aren't checked,
 * apart from an `'aria-label'` in a render function, so they miss a text in a method or a computed
 * property.
 */
describe('a new text', () => {
    /** The problems, with what to do about them in the message of the failed test. */
    const explain = (found: string[]) => {
        const problems = found.filter((line) => !allowed.includes(line))
        if (problems.length > 0) {
            problems.push(
                'Add each text to `BuefyTexts` in src/utils/texts.ts and read it with `textsOf()`.',
                'If it is not a text, add its line to `allowed` in src/utils/texts.spec.ts.',
            )
        }
        return problems
    }
    const isText = (text: string) => /\p{L}/u.test(text)
    /** Attributes, props and options that hold a text. */
    const textName = /(text|label|title|placeholder|alt|description)$/i
    /**
     * The strings that an expression can result in. Skips comments, arguments of functions, objects
     * and what it only compares.
     */
    const stringsIn = (code: string): string[] => {
        interface Expression {
            type: string
            value?: unknown
            operator?: string
            quasis?: { value: { raw: string } }[]
            [part: string]: unknown
        }
        const results = (node: Expression): string[] => {
            const from = (...parts: string[]) =>
                parts.flatMap((part) => results(node[part] as Expression))
            switch (node.type) {
                case 'StringLiteral':
                    return [node.value as string]
                case 'TemplateLiteral':
                    return node.quasis!.map(({ value }) => value.raw)
                case 'ConditionalExpression':
                    return from('consequent', 'alternate')
                case 'LogicalExpression':
                    return from('left', 'right')
                case 'BinaryExpression':
                    return node.operator === '+' ? from('left', 'right') : []
                case 'TSAsExpression':
                case 'TSNonNullExpression':
                    return from('expression')
                default:
                    return []
            }
        }
        const { program } = babelParse(`(${code}\n)`, { plugins: ['typescript'] })
        const [statement] = program.body as unknown as { expression: Expression }[]
        return results(statement.expression)
    }

    interface Node {
        type: number
        name?: string
        content?: string | { content: string }
        value?: { content: string }
        arg?: { content: string }
        exp?: { content: string }
        props?: Node[]
        children?: Node[]
    }
    const [TEXT, INTERPOLATION, ATTRIBUTE, DIRECTIVE] = [2, 5, 6, 7]

    const fixedTexts = (node: Node): string[] => {
        const own = () => {
            if (node.type === TEXT) return [node.content as string]
            if (node.type === INTERPOLATION) {
                return stringsIn((node.content as { content: string }).content)
            }
            if (node.type === ATTRIBUTE && textName.test(node.name!)) {
                return [node.value?.content ?? '']
            }
            // slots and events have an argument too, but never hold a text
            const isBinding = node.type === DIRECTIVE && node.name === 'bind'
            if (isBinding && textName.test(node.arg?.content ?? '')) {
                return stringsIn(node.exp?.content ?? '')
            }
            return []
        }
        const inside = [...(node.props ?? []), ...(node.children ?? [])]
        return [...own().filter(isText), ...inside.flatMap(fixedTexts)]
    }
    const templateTexts = (source: string) => {
        const { ast } = parse(source).descriptor.template ?? {}
        return ast ? fixedTexts(ast as unknown as Node) : []
    }

    const folder = path.resolve(import.meta.dirname, '..')
    const files = (fs.readdirSync(folder, { recursive: true }) as string[]).filter(
        (file) => /\.(vue|ts)$/.test(file) && !/\.spec\.ts$/.test(file),
    )
    const read = (file: string) => fs.readFileSync(path.join(folder, file), 'utf8')

    it('is found in a template', () => {
        const found = templateTexts(
            `<template><a title="A" :aria-label="b ? 'B' : c">C {{ d ?? 'D' }} {{ e }} 1</a></template>`,
        )
        expect(found.map((text) => text.trim())).toEqual(['A', 'B', 'C', 'D'])
    })

    it('is not found in code of a template', () => {
        const found = templateTexts(
            `<template><!-- A --><a #label="{ l = 'M' }" @update:label="n = 1; o('P')" :title="/* it's B */ c('D')" :label="{ title: 'is-4' }" :alt="e === 'F' ? g['H'] : i">{{ j('K') }}</a></template>`,
        )
        expect(found).toEqual([])
    })

    it('is not in a template', () => {
        const components = files.filter((file) => file.endsWith('.vue'))
        expect(components.length).toBeGreaterThan(50)
        const found = components.flatMap((file) =>
            templateTexts(read(file)).map((text) => `${file}: ${text.trim()}`),
        )
        expect(explain(found)).toEqual([])
    })

    it('is not a fixed `aria-label` in a render function', () => {
        const found = files.flatMap((file) =>
            Array.from(
                read(file).matchAll(/^(?!\s*(?:\/\/|\*|\/\*)).*['"]aria-label['"]: ['"`]\w.*/gm),
                ([line]) => `${file}: ${line.trim()}`,
            ),
        )
        expect(explain(found)).toEqual([])
    })

    it('is not the default of a prop', () => {
        type Props = Record<string, { type?: unknown; default?: unknown } | null>
        type Options = { name?: string; props?: Props; mixins?: Options[]; extends?: Options }
        const propsOf = ({ props, mixins = [], extends: base }: Options): Props =>
            Object.assign({}, base && propsOf(base), ...mixins.map(propsOf), props)
        const known = Object.values(marked()).flatMap((texts) => Object.values(texts))
        const found: string[] = []
        const app = createApp({
            // the defaults look for the app of the current component
            setup() {
                for (const [name, component] of Object.entries(exported)) {
                    if (!/^B[A-Z]/.test(name)) continue
                    for (const [prop, options] of Object.entries(propsOf(component as Options))) {
                        const { type, default: value } = options ?? {}
                        if (![type].flat().includes(String)) continue
                        const text = typeof value === 'function' ? value() : value
                        if (typeof text !== 'string' || known.includes(text)) continue
                        // others are names, such as `is-primary`
                        if (textName.test(prop) ? isText(text) : /\p{Lu}|\s/u.test(text)) {
                            found.push(`${name}.${prop}: ${text}`)
                        }
                    }
                }
                return () => null
            },
        })
        app.use(Buefy, { texts: marked() }).mount(document.createElement('div'))
        app.unmount()
        expect(explain(found)).toEqual([])
    })

    it('is not only an option of its own', () => {
        const names = Object.keys(defaults).filter((name) => /(Text|Label)$/.test(name))
        expect(explain(names.filter((name) => !(name in options)))).toEqual([])
        for (const [option, name] of Object.entries(options)) {
            expect(keys).toContain(name)
            // `BThemeSwitcher` compares the two
            const value = (defaults as unknown as Record<string, unknown>)[option]
            expect([null, english(name)]).toContain(value)
        }
    })
})
