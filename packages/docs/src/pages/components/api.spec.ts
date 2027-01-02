/**
 * Keeps the API tables of the docs in sync with the library: props and events in
 * both directions, literal defaults, types, required props, the config options
 * and the navigation.
 */
import { describe, expect, it } from 'vitest'
import * as buefy from 'buefy'

import config from '../../../../buefy/src/utils/config'
import constructorOptions from '../installation/api/constructor-options'
import routes from '../../data/routes.json'
import menu from '../../data/menu.json?raw'
import router from '../../router/index.ts?raw'

interface Row {
    name: string
    description?: string
    type?: string
    values?: string
    default?: string
    required?: boolean
}

interface Section {
    title?: string
    props?: Row[]
    events?: Row[]
}

interface PropDefinition {
    type?: unknown
    default?: unknown
    required?: boolean
}

interface Component {
    extends?: Component
    mixins?: Component[]
    props?: string[] | Record<string, unknown>
    emits?: string[] | Record<string, unknown>
}

/**
 * Differences that are on purpose. Each key is the start of a reported line.
 * An entry that no longer matches anything fails the test, so remove it then.
 */
const allowed: Record<string, string> = {
    'BDialog prop programmatic': 'Set by $buefy.dialog, not by users',
    'BDialog prop hasInput': 'Set by $buefy.dialog.prompt()',
    'BDialog prop confirmCallback': 'Set from the onConfirm option of $buefy.dialog',
    'BDialog prop cancelCallback': 'Set from the onCancel option of $buefy.dialog',
    'BDialog prop onConfirm': 'An option of $buefy.dialog, which is what the page shows',
    'BDialog prop onCancel': 'An option of $buefy.dialog, which is what the page shows',
    'BDialog prop canCancel default': 'The page shows what $buefy.dialog passes for each method',
    'BTree prop fields default': 'The prop is empty, the cell shows the names it is merged with',
    'BModal prop cancelCallback': 'Set from the onCancel option of $buefy.modal',
    'BModal prop onCancel': 'An option of $buefy.modal.open()',
    'BNotification prop message type': 'open() also takes VNodes, which go in the default slot',
    'BNotification prop queue': 'An option of $buefy.notification.open()',
    'BNotification prop indefinite': 'An option of $buefy.notification.open()',
    'BNotification prop pauseOnHover': 'An option of $buefy.notification.open()',
    'BNotification prop container': 'An option of $buefy.notification.open()',
    'BSnackbar prop type default': '$buefy.snackbar.open() uses is-success',
    'BSnackbar prop queue default': '$buefy.snackbar.open() passes defaultNoticeQueue',
    'BSnackbar prop position default': '$buefy.snackbar.open() passes defaultSnackbarPosition',
    'BToast prop queue default': 'Toasts queue unless the config says otherwise',
    'BTaginput prop readonly': 'Reaches the input as an attribute',
    'BTaginput prop selectOnClickOutside':
        'Taginput reads it from the attributes and passes it on to Autocomplete',
    'BOtpinput prop icon': 'Inherited from form-element mixin but not used by this component',
    'BOtpinput prop iconPack': 'Inherited from form-element mixin but not used by this component',
    'BOtpinput prop maxlength': 'Inherited from form-element mixin but length controls the code',
    'BOtpinput prop locale': 'Inherited from form-element mixin but not used by this component',
    'BOtpinput prop statusIcon': 'Inherited from form-element mixin but not used by this component',
    'BIcon prop both': 'Used by Buefy only, by its comment',
    'BIcon prop cssPart': 'Used by Buefy only, for an icon that is a part of an input or select',
    'BField prop cssPart': 'Used by Buefy only, for the field that it adds inside',
    'BDropdownItem prop cssPart': 'Used by Buefy only, for the panel of a picker',
    'BPaginationButton prop cssPart':
        'Used by Buefy only, for the previous and next button of a pagination',
    'BProgress prop cssPart':
        'Used by Buefy only, for the bar of a message or notification that closes itself',
    'BSelect prop cssPart': 'Used by Buefy only, for the selects of a timepicker',
    'BButton prop cssPart': 'Used by Buefy only, for the buttons of a dialog',
    'BAutocomplete prop cssPart': 'Used by Buefy only, for the input of a taginput',
    'BUpload prop name': 'A native attribute of the file input',
    'BUpload prop required': 'A native attribute of the file input',
    'BUpload prop modelValue type': 'Object and Function are not values that users pass',
    'BTable event filters-event-[filters-event]':
        'The event name comes from the filters-event prop',
}

/** Listeners of these reach an element, so a component doesn't declare them. */
const nativeEvents = ['change', 'click', 'input', 'mouseenter', 'mouseleave']

/** Section titles that don't follow the `B<Page><Title>` or `B<Title>` pattern. */
const sectionNames: Record<string, string> = {
    'steps Item': 'BStepItem',
    'tabs Item': 'BTabItem',
}

const components = Object.fromEntries(
    Object.entries(buefy as Record<string, unknown>).filter(([name]) => /^B[A-Z]/.test(name)),
) as Record<string, Component>

const pages = import.meta.glob<Section[]>('./*/api/*.ts', { eager: true, import: 'default' })

const pascal = (text: string) =>
    text.replace(/(^|[\s-])([a-z])/g, (_, __, letter) => letter.toUpperCase())
const camel = (text: string) => text.replace(/-([a-z0-9])/g, (_, letter) => letter.toUpperCase())
const strip = (html = '') =>
    (new DOMParser().parseFromString(html, 'text/html').body.textContent ?? '')
        .replace(/\s+/g, ' ')
        .trim()
/** `Array<string>` without the part in angle brackets. */
const withoutGenerics = (type: string) =>
    type
        .split('<')
        .map((part, index) => (index ? part.slice(part.indexOf('>') + 1) : part))
        .join('')

/** Own props and emits together with those of `extends` and the mixins. */
function collect(
    component: Component,
    api = { props: {} as Record<string, PropDefinition>, emits: new Set<string>() },
) {
    if (component.extends) collect(component.extends, api)
    component.mixins?.forEach((mixin) => collect(mixin, api))
    const { props = {}, emits = [] } = component
    if (Array.isArray(props)) {
        props.forEach((name) => (api.props[name] = {}))
    } else {
        for (const [name, definition] of Object.entries(props)) {
            const isType = typeof definition === 'function' || Array.isArray(definition)
            api.props[name] = isType ? { type: definition } : ((definition ?? {}) as PropDefinition)
        }
    }
    ;(Array.isArray(emits) ? emits : Object.keys(emits)).forEach((event) => api.emits.add(event))
    return api
}

const typeNames = (type: unknown): string[] =>
    [type]
        .flat()
        .filter((each) => typeof each === 'function')
        .map((each) => (each as { name: string }).name.toLowerCase())

const docTypeNames = (text = '') =>
    withoutGenerics(strip(text))
        .replace(/\(.*?\)/g, '')
        .split(':')[0]
        .replace(/ of \w+/g, '')
        .replace(/\w+\[\]/g, 'Array')
        .split(/[\s,|/]+/)
        .map((name) => name.toLowerCase())
        .filter((name) => name && name !== 'null')
        .map((name) => ({ func: 'function', bool: 'boolean' })[name] ?? name)

/** Without quotes and spaces, so that JavaScript and JSON are written alike. */
const compact = (text: string) => strip(text).replace(/['"`\s]/g, '')

/** The value as the tables write it, or `undefined` when it can't be compared. */
function written(value: unknown): string | undefined {
    if (value === null || value === undefined || value === '') return undefined
    if (typeof value === 'function') return undefined
    return compact(typeof value === 'object' ? JSON.stringify(value) : String(value))
}

function literalDefault(definition: PropDefinition): string | undefined {
    const types = typeNames(definition.type)
    let value = definition.default
    if (value === undefined) return types[0] === 'boolean' ? 'false' : undefined
    if (typeof value === 'function') {
        if (types.includes('function')) return undefined
        try {
            value = value({})
        } catch {
            return undefined
        }
    }
    return written(value)
}

/**
 * A default cell is right when one of its `<code>` parts, or the whole text, is
 * the value. A cell that only names config options is accepted too.
 */
function saysDefault(cell = '', value: string) {
    const parts = [...cell.matchAll(/<code>(.*?)<\/code>/g)].map((match) => compact(match[1]))
    const values = parts.filter((part) => !(part in config))
    if (parts.length && !values.length) return true
    return values.includes(value) || compact(cell) === value
}

/** The source of each component, to see what it does with a prop. */
const sources = Object.values(
    import.meta.glob<string>('../../../../buefy/src/components/*/*.vue', {
        eager: true,
        query: '?raw',
        import: 'default',
    }),
)

/**
 * Whether the component's own file reads the prop: `this.prop` in the script,
 * or its name in an expression of the template.
 */
function uses(component: string, prop: string) {
    const source = sources.find((each) => each.includes(`name: '${component}',`))
    if (!source) throw new Error(`No source file of ${component}`)
    const [template, script = ''] = source.split('<script')
    const expressions = [...template.matchAll(/(?:\s(?:[:@#]|v-)[^\s=]*="([^"]*)"|{{(.*?)}})/gs)]
        .map((match) => (match[1] ?? match[2]).replace(/'[^']*'/g, ''))
        .join('\n')
    return (
        new RegExp(`\\bthis\\.${prop}\\b`).test(script) ||
        new RegExp(`(?<![.\\w-])${prop}(?![\\w:-])`).test(expressions)
    )
}

const problems: Record<'props' | 'events' | 'config' | 'navigation', string[]> = {
    props: [],
    events: [],
    config: [],
    navigation: [],
}

const documented = new Set<string>()

for (const [file, sections] of Object.entries(pages)) {
    const page = file.split('/')[1]
    const parent =
        'B' + pascal((routes as Record<string, any>)[`documentation/${page}`]?.title ?? page)
    for (const section of sections) {
        const title = section.title && pascal(section.title).replace(/\s/g, '')
        const name = !title
            ? parent
            : (sectionNames[`${page} ${section.title}`] ??
              [parent + title, 'B' + title].find((each) => each in components))
        if (!name || !(name in components)) {
            // Tables of helpers and programmatic APIs have no component
            if (section.props) problems.props.push(`${page} ${section.title}: no component`)
            continue
        }
        documented.add(name)
        const api = collect(components[name])

        const rows = new Map<string, Row>()
        for (const row of section.props ?? []) {
            for (const each of strip(row.name).split(/\s*[/,]\s*/)) {
                if (each.startsWith('Any ')) continue
                const prop = camel(each.replace(/^v-model:/, '').replace(/^v-model$/, 'modelValue'))
                if (rows.has(prop)) problems.props.push(`${name} prop ${prop}: listed twice`)
                rows.set(prop, row)
            }
        }
        for (const [prop, definition] of Object.entries(api.props)) {
            const id = `${name} prop ${prop}`
            const row = rows.get(prop)
            if (!row) {
                problems.props.push(`${id}: not in the table`)
                continue
            }
            const types = typeNames(definition.type)
            const written = docTypeNames(row.type)
            const same =
                !types.length ||
                written.includes('any') ||
                (types.every((type) => written.includes(type)) &&
                    written.every((type) => types.includes(type)))
            if (!same) {
                problems.props.push(`${id} type: ${types.join(', ')} but says ${row.type}`)
            }
            const dead = /^(Deprecated: )?has no effect/i.test(strip(row.description))
            if (dead && uses(name, prop)) {
                problems.props.push(`${id}: marked as without effect, but the component uses it`)
            }
            const value = literalDefault(definition)
            if (value !== undefined && !saysDefault(row.default, value)) {
                problems.props.push(`${id} default: ${value} but says ${row.default}`)
            }
            const text = `${row.description} ${row.values} ${row.default}`
            if (definition.required && !row.required && !/required/i.test(text)) {
                problems.props.push(`${id} required: the row doesn't say so`)
            }
        }
        for (const prop of rows.keys()) {
            if (!(prop in api.props))
                problems.props.push(`${name} prop ${prop}: not in the library`)
        }

        const events = new Set(
            (section.events ?? [])
                .flatMap((row) => strip(row.name).split(/\s*[/,]\s*/))
                .filter((event) => !event.startsWith('Any ')),
        )
        const emits = new Map([...api.emits].map((event) => [camel(event), event]))
        for (const [key, event] of emits) {
            if (![...events].some((each) => camel(each) === key)) {
                problems.events.push(`${name} event ${event}: not in the table`)
            }
        }
        for (const event of events) {
            if (!emits.has(camel(event)) && !nativeEvents.includes(event)) {
                problems.events.push(`${name} event ${event}: not in the library`)
            }
        }
    }
}

const options = new Map(
    (constructorOptions as unknown as { props: Row[] }[])
        .flatMap((section) => section.props)
        .map((row) => [strip(row.name), row]),
)
for (const [key, value] of Object.entries(config)) {
    const row = options.get(key)
    if (!row) {
        problems.config.push(`option ${key}: not on the constructor options page`)
        continue
    }
    const literal = written(value)
    if (literal !== undefined && !saysDefault(row.default, literal)) {
        problems.config.push(`option ${key} default: ${value} but says ${row.default}`)
    }
}
for (const key of options.keys()) {
    if (!(key in config)) problems.config.push(`option ${key}: not in the library`)
}

for (const page of new Set(Object.keys(pages).map((file) => file.split('/')[1]))) {
    const route = `documentation/${page}`
    if (!(route in routes)) problems.navigation.push(`page ${page}: not in routes.json`)
    if (!menu.includes(`"${route}"`)) problems.navigation.push(`page ${page}: not in menu.json`)
    if (!router.includes(`components/${page}/`)) {
        problems.navigation.push(`page ${page}: not in the router`)
    }
}
for (const name of Object.keys(components)) {
    if (!documented.has(name)) problems.navigation.push(`${name}: no API table`)
}

const unexplained = (lines: string[]) =>
    lines.filter((line) => !Object.keys(allowed).some((key) => line.startsWith(key + ':')))

describe('API tables', () => {
    it('list the props of each component with their types and defaults', () => {
        expect(unexplained(problems.props)).toEqual([])
    })

    it('list the events of each component', () => {
        expect(unexplained(problems.events)).toEqual([])
    })

    it('list every config option with its default', () => {
        expect(unexplained(problems.config)).toEqual([])
    })

    it('are reachable through the navigation', () => {
        expect(unexplained(problems.navigation)).toEqual([])
    })

    it('have no allowed difference that is gone', () => {
        const lines = Object.values(problems).flat()
        const stale = Object.keys(allowed).filter(
            (key) => !lines.some((line) => line.startsWith(key + ':')),
        )
        expect(stale).toEqual([])
    })
})
