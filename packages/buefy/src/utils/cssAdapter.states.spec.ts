import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, nextTick } from 'vue'
import type { App } from 'vue'

import Buefy, { defineCssAdapter } from '../index'
import type {
    CssAdapter,
    CssAdapterFunction,
    CssPartName,
    CssPartStates,
    IconAdapter,
} from '../index'
import type { CssAdapterRunner } from './cssAdapter'
import { cssStates } from './cssStates'

/*
 * What an adapter is told about each part. `cssAdapter.parts.spec.ts` finds a class that no state
 * stands for, but not a state that is wrong.
 */

interface Case {
    part: CssPartName
    template: string
    /** One for each element that is this part, in the order of the page. Other keys don't matter. */
    expected: object[]
    /** What brings the components into a state that no prop has. */
    use?: () => unknown
}
const cases: Case[] = []

type Expected<Name extends CssPartName> = Partial<CssPartStates[Name]>
const when = <Name extends CssPartName>(
    part: Name,
    template: string,
    expected: Expected<Name> | Expected<Name>[],
    use?: Case['use'],
) => cases.push({ part, template, expected: Array.isArray(expected) ? expected : [expected], use })

/**
 * Each state with the attribute that turns it on. All others have to stay `false`, or one could
 * have the value of another.
 */
const oneByOne = <Name extends CssPartName>(
    part: Name,
    attributes: Partial<Record<keyof CssPartStates[Name], string>>,
    getTemplate: (attribute: string) => string,
) => {
    const names = Object.keys(attributes) as (keyof CssPartStates[Name])[]
    for (const on of [undefined, ...names]) {
        const expected = Object.fromEntries(names.map((name) => [name, name === on]))
        when(part, getTemplate(on ? attributes[on]! : ''), expected as Expected<Name>)
    }
}

const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!
const send = (selector: string, event: Event) => () => $(selector).dispatchEvent(event)
const focus = () => $('input').focus()
const click = () => $('[aria-haspopup]').click()
/** Fires the events that a finger causes. */
const tap = () => {
    for (const name of ['touchstart', 'touchend']) {
        $('[aria-haspopup]').dispatchEvent(new Event(name, { cancelable: true }))
    }
}
const pressDown = (times: number) => async () => {
    focus()
    for (let i = 0; i < times; i++) {
        await nextTick()
        send('input', new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))()
    }
}

const color = `type="is-primary is-light" size="is-small"`
const colored = { type: 'primary', tone: 'light', size: 'small' } as const

oneByOne(
    'button',
    {
        rounded: 'rounded',
        loading: 'loading',
        outlined: 'outlined',
        expanded: 'expanded',
        inverted: 'inverted',
        focused: 'focused',
        active: 'active',
        hovered: 'hovered',
        selected: 'selected',
    },
    (attribute) => `<b-button ${attribute} />`,
)
when('button', `<b-button ${color} />`, colored)

oneByOne(
    'icon',
    { stroke: 'icon="lines"', spinning: 'meaning="loading"' },
    (attribute) => `<b-icon ${attribute || 'icon="shape"'} />`,
)
when('icon', `<b-icon icon="home" ${color} />`, { ...colored, stroke: false, spinning: false })

oneByOne(
    'field',
    { horizontal: 'horizontal', expanded: 'expanded' },
    (attribute) => `<b-field label="Name" ${attribute} />`,
)
when('field', `<b-field label="Name" />`, {
    labelPosition: undefined,
    hasNumberinput: false,
    numberinputCompact: false,
})
when('field', `<b-field label="Name" label-position="inside" />`, { labelPosition: 'inside' })
when('field', `<b-field label="Name" label-position="on-border" />`, { labelPosition: 'on-border' })
when('field', `<b-field><b-numberinput size="is-large" /></b-field>`, {
    hasNumberinput: true,
    numberinputSize: 'large',
    numberinputCompact: false,
})
when('field', `<b-field><b-numberinput controls-position="compact" /></b-field>`, {
    hasNumberinput: true,
    numberinputSize: undefined,
    numberinputCompact: true,
})
when('field.label-column', `<b-field horizontal label="Name"><b-input /></b-field>`, {
    size: 'normal',
})
oneByOne(
    'field.label',
    { horizontal: 'horizontal' },
    (attribute) => `<b-field label="Name" ${attribute} />`,
)
oneByOne(
    'field.body',
    { horizontal: 'horizontal' },
    (attribute) => `<b-field ${attribute || 'grouped'}><b-input /></b-field>`,
)
const two = '<b-input /><b-input />'
when('field.group', `<b-field>${two}</b-field>`, {
    grouped: false,
    addons: true,
    wrap: false,
    position: undefined,
})
when('field.group', `<b-field grouped>${two}</b-field>`, {
    grouped: true,
    addons: false,
    wrap: false,
})
when('field.group', `<b-field group-multiline :addons="false">${two}</b-field>`, {
    grouped: false,
    addons: false,
    wrap: true,
})
when('field.group', `<b-field position="is-centered">${two}</b-field>`, { position: 'centered' })
when('field.group', `<b-field><b-numberinput size="is-large" /><b-input /></b-field>`, {
    horizontal: false,
    expanded: false,
    hasNumberinput: true,
    numberinputSize: 'large',
    numberinputCompact: false,
})
when('field.group', `<b-field><b-numberinput controls-position="compact" /><b-input /></b-field>`, {
    numberinputCompact: true,
})
when('field.group', `<b-field>${two}</b-field>`, { hasNumberinput: false })
when('field.message', `<b-field type="is-danger is-light" message="Wrong" />`, {
    type: 'danger',
    tone: 'light',
})

oneByOne(
    'input.control',
    { expanded: 'expanded', hasIconLeft: 'icon="home"', hasIconRight: 'icon-right="home"' },
    (attribute) => `<b-input ${attribute} size="is-small" />`,
)
when('input.control', `<b-input size="is-small" />`, {
    size: 'small',
    loading: false,
    hasMessage: false,
})
// its place is the one of the right icon
when('input.control', `<b-input loading />`, { loading: true, hasIconRight: true })
when('input.control', `<b-field message="Hint"><b-input /></b-field>`, {
    loading: false,
    hasMessage: true,
})
oneByOne(
    'input',
    {
        rounded: 'rounded',
        multiline: 'type="textarea"',
        hasIconLeft: 'icon="home"',
        hasIconRight: 'icon-right="home"',
    },
    (attribute) => `<b-input ${attribute} />`,
)
when('input', `<b-field type="is-danger is-light"><b-input size="is-small" /></b-field>`, {
    type: 'danger',
    tone: 'light',
    size: 'small',
})
when('input.icon', `<b-input icon="home" icon-right="home" icon-right-clickable />`, [
    { side: 'left', clickable: false },
    { side: 'right', clickable: true },
])
when('input.icon', `<b-input icon="home" icon-clickable icon-right="home" />`, [
    { side: 'left', clickable: true },
    { side: 'right', clickable: false },
])
when('input.icon', `<b-input icon="shape" icon-right="lines" size="is-large" />`, [
    { side: 'left', stroke: false, size: 'medium', controlSize: 'large' },
    { side: 'right', stroke: true, size: 'medium', controlSize: 'large' },
])
when('input.icon', `<b-input icon-right="loading" icon-right-type="is-info is-light" />`, {
    spinning: true,
    type: 'info',
    tone: 'light',
})
when('input.icon', `<b-input icon-right="lines" />`, { spinning: false })
when('input.counter', `<b-input maxlength="9" />`, { visible: false })
when('input.counter', `<b-input maxlength="9" />`, { visible: true }, focus)

oneByOne(
    'select.control',
    { expanded: 'expanded', hasIconLeft: 'icon="home"' },
    (attribute) => `<b-select ${attribute} />`,
)
for (const name of ['select.box', 'select'] as const) {
    oneByOne(
        name,
        {
            expanded: 'expanded',
            loading: 'loading',
            rounded: 'rounded',
            multiple: 'multiple :model-value="[]"',
            empty: ':model-value="null"',
            hasIconLeft: 'icon="home"',
        },
        (attribute) =>
            `<b-select ${attribute} ${attribute.includes('model') ? '' : ':model-value="1"'} />`,
    )
    when(name, `<b-field type="is-danger is-light"><b-select size="is-small" /></b-field>`, {
        type: 'danger',
        tone: 'light',
        size: 'small',
    })
}
when('select.icon', `<b-select icon="lines" size="is-large" />`, {
    side: 'left',
    size: 'medium',
    controlSize: 'large',
    stroke: true,
    spinning: false,
})
when('select.icon', `<b-select icon="shape" />`, { stroke: false })

oneByOne(
    'checkbox',
    { checked: ':model-value="true"' },
    (attribute) => `<b-checkbox ${attribute} />`,
)
when('checkbox', `<b-checkbox size="is-small" />`, { size: 'small' })
oneByOne(
    'checkbox.check',
    { checked: ':model-value="true"', indeterminate: 'indeterminate' },
    (attribute) => `<b-checkbox ${attribute} />`,
)
when('checkbox.check', `<b-checkbox type="is-info is-light" />`, { type: 'info', tone: 'light' })
oneByOne(
    'radio',
    { checked: 'model-value="a"' },
    (attribute) => `<b-radio native-value="a" ${attribute} />`,
)
when('radio', `<b-radio size="is-small" />`, { size: 'small' })
oneByOne(
    'radio.check',
    { checked: 'model-value="a"' },
    (attribute) => `<b-radio native-value="a" ${attribute} />`,
)
when('radio.check', `<b-radio type="is-info is-light" />`, { type: 'info', tone: 'light' })

oneByOne(
    'switch',
    {
        rounded: 'rounded',
        outlined: 'outlined',
        leftLabel: 'left-label',
        checked: ':model-value="true"',
    },
    (attribute) => `<b-switch ${attribute} ${attribute === 'rounded' ? '' : ':rounded="false"'} />`,
)
when('switch', `<b-switch size="is-small" />`, { size: 'small' })
oneByOne(
    'switch.check',
    { checked: ':model-value="true"' },
    (attribute) => `<b-switch ${attribute} />`,
)
when('switch.check', `<b-switch type="is-info is-light" passive-type="is-danger is-dark" />`, {
    type: 'info',
    tone: 'light',
    passiveType: 'danger',
    passiveTone: 'dark',
    pressed: false,
})
// a new event each time, because Vue ignores one that is older than the component
const hold = () => $('label').dispatchEvent(new MouseEvent('mousedown'))
when('switch.check', `<b-switch>On</b-switch>`, { checked: false, pressed: true }, hold)
when('switch.check', `<b-switch disabled />`, { pressed: false }, hold)

oneByOne(
    'switch.input',
    { rounded: 'rounded', outlined: 'outlined' },
    (attribute) => `<b-switch ${attribute} ${attribute === 'rounded' ? '' : ':rounded="false"'} />`,
)
when(
    'switch.input',
    `<b-switch type="is-info is-light" passive-type="is-danger" size="is-small" />`,
    {
        type: 'info',
        tone: 'light',
        passiveType: 'danger',
        size: 'small',
    },
)
for (const name of ['checkbox', 'radio', 'checkbox-button', 'radio-button'] as const) {
    when(`${name}.input`, `<b-${name} type="is-info is-light" size="is-small" />`, {
        type: 'info',
        tone: 'light',
        size: 'small',
    })
}

for (const name of ['checkbox-button', 'radio-button'] as const) {
    const getTemplate = (attribute: string) =>
        `<b-${name} native-value="a" :model-value="[]" ${attribute} />`.replace(
            /:model-value="\[\]"(?=.*model)/,
            '',
        )
    oneByOne(`${name}.control`, { expanded: 'expanded' }, getTemplate)
    oneByOne(
        name,
        {
            checked: name === 'radio-button' ? 'model-value="a"' : `:model-value="['a']"`,
        },
        getTemplate,
    )
    when(name, getTemplate(`type="is-info is-light" size="is-small"`), {
        type: 'info',
        tone: 'light',
        size: 'small',
        focused: false,
    })
    when(name, getTemplate(''), { focused: true, checked: false }, focus)
}

oneByOne(
    'numberinput',
    { expanded: 'expanded', compact: 'controls-position="compact"' },
    (attribute) => `<b-numberinput ${attribute} />`,
)
when('numberinput.control', `<b-numberinput />`, [{ operation: 'minus' }, { operation: 'plus' }])
when('numberinput.button', `<b-numberinput :model-value="1" ${color} />`, [
    { ...colored, operation: 'minus', rounded: false, disabled: false },
    { ...colored, operation: 'plus', rounded: false, disabled: false },
])
when('numberinput.button', `<b-numberinput :model-value="1" :min="1" controls-rounded />`, [
    { operation: 'minus', rounded: true, disabled: true },
    { operation: 'plus', rounded: true, disabled: false },
])

const dropdown = (attributes: string) =>
    `<b-dropdown :mobile-modal="false" ${attributes}><b-dropdown-item /></b-dropdown>`
const closed = {
    open: false,
    touchEnabled: false,
    inline: false,
    mobileModal: false,
    inBody: false,
}
oneByOne(
    'dropdown',
    { disabled: 'disabled', expanded: 'expanded', hoverable: `:triggers="['hover']"` },
    dropdown,
)
when('dropdown', dropdown(''), { ...closed, position: undefined })
when('dropdown', dropdown('position="is-top-left"'), { ...closed, position: 'top-left' })
when('dropdown', `<b-dropdown mobile-modal />`, { ...closed, mobileModal: true })
when('dropdown', dropdown('inline'), { ...closed, inline: true, open: true })
when('dropdown', dropdown(''), { ...closed, open: true }, click)
when('dropdown', dropdown(`:triggers="['hover']"`), { open: true, touchEnabled: true }, tap)
when('dropdown', dropdown('append-to-body'), [closed, { ...closed, inBody: true }])
oneByOne('dropdown.trigger', { disabled: 'disabled' }, dropdown)
when('dropdown.trigger', dropdown(''), { open: false })
when('dropdown.trigger', dropdown(''), { open: true }, click)
when('dropdown.background', `<b-dropdown mobile-modal />`, { open: false })
when('dropdown.background', `<b-dropdown mobile-modal />`, { open: true }, click)
const closedMenu = {
    open: false,
    inline: false,
    expanded: false,
    mobileModal: false,
    inBody: false,
}
when('dropdown.menu', dropdown(''), { ...closedMenu, position: undefined })
when('dropdown.menu', dropdown(''), { ...closedMenu, open: true }, click)
when('dropdown.menu', dropdown('inline'), { ...closedMenu, open: true, inline: true })
when('dropdown.menu', dropdown('expanded'), { ...closedMenu, expanded: true })
when('dropdown.menu', `<b-dropdown mobile-modal />`, { ...closedMenu, mobileModal: true })
when('dropdown.menu', dropdown('append-to-body'), { ...closedMenu, inBody: true })
when('dropdown.menu', dropdown('position="is-top-left"'), { position: 'top-left' })
oneByOne('dropdown.content', { scrollable: 'scrollable' }, dropdown)
oneByOne(
    'dropdown.item',
    {
        selected: 'value="a"',
        disabled: 'disabled',
        paddingless: 'paddingless',
        custom: 'custom',
        hasLink: 'has-link',
    },
    (attribute) => `<b-dropdown model-value="a"><b-dropdown-item ${attribute} /></b-dropdown>`,
)
when('dropdown.item', dropdown('disabled'), { disabled: true })
// a separator also works outside of a dropdown
when('dropdown.divider', `<b-dropdown-item separator />`, {})

oneByOne('autocomplete', { expanded: 'expanded' }, (attribute) => `<b-autocomplete ${attribute} />`)
when('autocomplete', `<b-autocomplete append-to-body />`, [{ inBody: false }, { inBody: true }])
oneByOne(
    'autocomplete.menu',
    { inBody: 'append-to-body' },
    (attribute) => `<b-autocomplete ${attribute} />`,
)
when('autocomplete.menu', `<b-autocomplete />`, { position: 'bottom' })
when('autocomplete.menu', `<b-autocomplete dropdown-position="top" />`, { position: 'top' })
when('autocomplete.menu', `<b-autocomplete />`, { open: false })
// nothing to show
when('autocomplete.menu', `<b-autocomplete open-on-focus />`, { open: false }, focus)
when('autocomplete.menu', `<b-autocomplete :data="['a']" open-on-focus />`, { open: true }, focus)
when(
    'autocomplete',
    `<b-autocomplete :data="['a']" open-on-focus append-to-body />`,
    [
        { open: true, inBody: false },
        { open: true, inBody: true },
    ],
    focus,
)
when(
    'autocomplete',
    `<b-autocomplete :data="['a']" open-on-focus append-to-body />`,
    [
        { open: false, inBody: false },
        { open: false, inBody: true },
    ],
    async () => {
        focus()
        await nextTick()
        send('input', new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }))()
    },
)
const list = (attributes: string) =>
    `<b-autocomplete :data="['a', 'b']" open-on-focus ${attributes}>
        <template #header>H</template><template #footer>F</template>
    </b-autocomplete>`
for (const name of ['header', 'footer'] as const) {
    oneByOne(`autocomplete.${name}`, { selectable: `selectable-${name}` }, list)
}
const selectable = 'selectable-header selectable-footer'
const [off, on] = [{ highlighted: false }, { highlighted: true }]
when('autocomplete.header', list(selectable), off)
when('autocomplete.header', list(selectable), on, pressDown(1))
when('autocomplete.option', list(selectable), [off, off], pressDown(1))
when('autocomplete.option', list(selectable), [off, on], pressDown(3))
when('autocomplete.footer', list(selectable), off, pressDown(3))
when('autocomplete.footer', list(selectable), on, pressDown(4))

/*
 * More parts of a component at once, where the cases above don't show all of them in each state.
 * One expected state is enough, because the others are compared with it.
 */
when(
    'field.label',
    `<b-field label="Name" label-position="inside" message="Hint" expanded>
        <b-numberinput size="is-large" controls-position="compact" />
    </b-field>`,
    {
        labelPosition: 'inside',
        expanded: true,
        hasNumberinput: true,
        numberinputSize: 'large',
        numberinputCompact: true,
    },
)
when('field.label-column', `<b-field horizontal label="Name" expanded><b-input /></b-field>`, {
    expanded: true,
})
oneByOne(
    'input.counter',
    {
        rounded: 'rounded',
        multiline: 'type="textarea"',
        expanded: 'expanded',
        loading: 'loading icon-right="home"',
        hasIconLeft: 'icon="home"',
    },
    (attribute) => `<b-input maxlength="9" ${attribute} />`,
)
when(
    'input.counter',
    `<b-field type="is-danger is-light" message="Hint"><b-input maxlength="9" size="is-small" /></b-field>`,
    { type: 'danger', tone: 'light', size: 'small', hasMessage: true, hasIconRight: true },
)
when('select.icon', `<b-field type="is-info is-light"><b-select icon="loading" /></b-field>`, {
    spinning: false,
})
oneByOne(
    'switch.label',
    {
        rounded: 'rounded',
        outlined: 'outlined',
        leftLabel: 'left-label',
        checked: ':model-value="true"',
    },
    (attribute) =>
        `<b-switch ${attribute} ${attribute === 'rounded' ? '' : ':rounded="false"'}>On</b-switch>`,
)
when(
    'switch.label',
    `<b-switch type="is-info is-light" passive-type="is-danger is-dark" size="is-small">On</b-switch>`,
    { type: 'info', tone: 'light', passiveType: 'danger', passiveTone: 'dark', size: 'small' },
)
const phoneMenu = (attributes: string) => `<b-dropdown mobile-modal ${attributes} />`
oneByOne(
    'dropdown.background',
    {
        disabled: 'disabled',
        expanded: 'expanded',
        hoverable: `:triggers="['hover']"`,
        scrollable: 'scrollable',
    },
    phoneMenu,
)
when('dropdown.background', phoneMenu('position="is-top-left"'), { position: 'top-left' })
when('dropdown.background', phoneMenu(`:triggers="['hover']"`), { touchEnabled: true }, tap)
const groups = `:data="[{ name: 'A', items: ['a'] }]" group-field="name" group-options="items"`
for (const [part, data] of [
    ['autocomplete.group', groups],
    ['autocomplete.group-label', groups],
    ['autocomplete.empty', ''],
] as const) {
    const getTemplate = (attribute: string) =>
        `<b-autocomplete ${data} open-on-focus ${attribute}>
            <template #header>H</template><template #footer>F</template>
            <template #empty>Nothing</template>
        </b-autocomplete>`
    oneByOne(part, { expanded: 'expanded' }, getTemplate)
    when(part, getTemplate(''), { open: false, position: 'bottom' })
    when(part, getTemplate('dropdown-position="top"'), { open: true, position: 'top' }, focus)
}
when('autocomplete.option', list('expanded'), [{ expanded: true }, { expanded: true }])

let app: App | undefined
const open = (props: object) => () => app!.config.globalProperties.$buefy.modal.open(props)
oneByOne(
    'modal',
    { fullScreen: 'full-screen' },
    (attribute) => `<b-modal model-value ${attribute} />`,
)
when('modal', `<b-modal model-value />`, { inContainer: false })
when('modal', `<div id="box" />`, { inContainer: true }, open({ content: 'A', container: '#box' }))
oneByOne(
    'modal.content',
    { fullScreen: 'full-screen', hasCard: 'has-modal-card' },
    (attribute) => `<b-modal model-value ${attribute} />`,
)

/** The states that only some parts of a component have. A case has to show them for each part. */
const ownStates: { [Name in CssPartName]?: (keyof CssPartStates[Name])[] } = {
    'field.label-column': ['size'],
    'field.group': ['grouped', 'addons', 'wrap', 'position'],
    'field.message': ['type', 'tone'],
    'input.icon': ['side', 'clickable', 'controlSize'],
    'input.counter': ['visible'],
    'select.icon': ['side', 'controlSize'],
    'numberinput.control': ['operation'],
    'numberinput.button': ['operation', 'disabled'],
    dropdown: ['inBody'],
    'dropdown.menu': ['inBody'],
    autocomplete: ['inBody'],
    'autocomplete.menu': ['inBody'],
    'autocomplete.header': ['highlighted', 'selectable'],
    'autocomplete.option': ['highlighted'],
    'autocomplete.footer': ['highlighted', 'selectable'],
}

/** Where the other states of a part come from. One case for each of them is enough. */
const sourceOf = (part: CssPartName) => {
    if (part === 'input.icon' || part === 'select.icon') return 'icon'
    // a body has only one state
    if (part === 'dropdown.item' || part === 'field.body') return part
    return part.split('.')[0]
}

/** What no case can show for a part. */
const impossible: string[] = [
    // only a horizontal field has the column
    'field.label-column horizontal: false',
    'field.label-column labelPosition: a text',
    // a field that is horizontal from the start passes its controls on to other fields
    'field.label-column hasNumberinput: true',
    'field.label-column numberinputSize: a text',
    'field.label-column numberinputCompact: true',
    // the field around it has these
    'field.group horizontal: true',
    'field.group expanded: true',
    'field.group labelPosition: a text',
    // the message of a horizontal field is in another field, next to its control
    'field.message horizontal: true',
    // a select gives its icon no color, and has no icon that loads
    'select.icon type: a text',
    'select.icon tone: a text',
    'select.icon spinning: true',
    // they aren't there then
    'dropdown.trigger inline: true',
    'dropdown.background inline: true',
    'dropdown.background mobileModal: false',
]

/** A line for each value of each state that a case has to show. */
const getLines = (part: CssPartName, state: object, both = false) =>
    Object.entries(state).flatMap(([key, value]) => {
        const isOwn = (ownStates[part] as string[] | undefined)?.includes(key)
        const kinds =
            typeof value !== 'boolean' ? [value && 'a text'] : both ? [true, false] : [value]
        return kinds.map((kind) => `${isOwn ? part : sourceOf(part)} ${key}: ${kind}`)
    })

interface Told {
    /** The component that asked. */
    vm: object
    name: CssPartName
    state: Record<string, unknown>
}
const told: Told[] = []
let asking: object
/** The class on each element leads to what the adapter was told last about it. */
const remember: CssAdapterFunction = ({ name, state }) =>
    `state-${told.push({ vm: asking, name, state: { ...state } }) - 1}`
/** An adapter isn't told which component asks, so this looks before the adapter gets its part. */
const [run] = defineCssAdapter(remember) as unknown as CssAdapterRunner[]
const cssAdapter = Object.assign(
    (...[vm, ...rest]: Parameters<CssAdapterRunner>) => {
        asking = vm
        return run(vm, ...rest)
    },
    { isCssAdapter: true },
) as unknown as CssAdapter

/** Only for some icons, so that the others are drawn as without this option. */
const icons: IconAdapter = ({ name, meaning }) =>
    ['lines', 'shape'].includes(name) || meaning === 'loading'
        ? { use: '#icon', stroke: name === 'lines' }
        : undefined

/** Shows a case, and gives what the adapter was told about each element of the page. */
const show = async ({ template, use }: Case) => {
    vi.useFakeTimers()
    app = createApp({ template })
    app.use(Buefy, { cssAdapter, icons })
    app.config.warnHandler = (message) => {
        throw new Error(message)
    }
    app.mount(document.body.appendChild(document.createElement('div')))
    await nextTick()
    await use?.()
    vi.runOnlyPendingTimers()
    await nextTick()
    await nextTick()
    return Array.from(document.body.querySelectorAll('[class*="state-"]'), ({ classList }) =>
        Array.from(classList, (name) => told[Number(name.replace('state-', ''))]),
    )
        .flat()
        .filter(Boolean)
}
const statesOf = (found: Told[], part: CssPartName) =>
    found.filter(({ name }) => name === part).map(({ state }) => state)

/** What all parts of a component have to be told the same. */
const getShared = ({ name, state }: Told) =>
    Object.fromEntries(
        Object.entries(state).filter(
            ([key]) => !(ownStates[name] as string[] | undefined)?.includes(key),
        ),
    )

const clean = () => {
    app?.unmount()
    app = undefined
    told.length = 0
    document.body.innerHTML = ''
    vi.useRealTimers()
}
afterEach(clean)

describe('the states of the cssAdapter option', () => {
    it.each(cases)('$part: $template $expected', async (item) => {
        const found = await show(item)
        expect(statesOf(found, item.part)).toMatchObject(item.expected)
        for (const one of found) {
            const others = found.filter(
                ({ vm, name }) => vm === one.vm && sourceOf(name) === sourceOf(one.name),
            )
            for (const other of others) {
                expect(getShared(one), `${one.name} and ${other.name}`).toEqual(getShared(other))
            }
        }
    })

    it('are all in the cases, with both values if they are yes or no', async () => {
        const shown = new Set(
            cases.flatMap(({ part, expected }) =>
                expected.flatMap((state) => getLines(part, state)),
            ),
        )
        const needed = new Set<string>()
        for (const item of cases) {
            for (const line of getLines(
                item.part,
                statesOf(await show(item), item.part)[0],
                true,
            )) {
                needed.add(line.replace(': undefined', ': a text'))
            }
            clean()
        }
        expect([...needed].filter((line) => !shown.has(line))).toEqual([])
    })

    // the first test compares them, but only if they are on the page
    it('are shown for each part, with both values if they are yes or no', async () => {
        const shown = new Set<string>()
        const needed = new Set<string>(Object.keys(cssStates))
        for (const item of cases) {
            for (const { name, state } of await show(item)) {
                shown.add(name)
                for (const [key, value] of Object.entries(state)) {
                    const isText = typeof value !== 'boolean'
                    if (!isText || value) shown.add(`${name} ${key}: ${isText ? 'a text' : value}`)
                    for (const kind of isText ? ['a text'] : [true, false]) {
                        needed.add(`${name} ${key}: ${kind}`)
                    }
                }
            }
            clean()
        }
        const missing = [...needed].filter((line) => !shown.has(line))
        // equal, so that an entry goes once a part can show it after all
        expect(missing.sort()).toEqual(impossible.sort())
    })
})
