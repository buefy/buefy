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
import { dragRow } from '../../test-adapters/drag-row'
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

for (const part of ['badge', 'badge.mark'] as const) {
    oneByOne(
        part,
        { rounded: 'rounded', dot: 'dot' },
        (attribute) => `<b-badge value="3" ${attribute} />`,
    )
    when(part, `<b-badge value="3" ${color} position="is-bottom-left" />`, {
        ...colored,
        position: 'bottom-left',
    })
}

for (const part of ['breadcrumb', 'breadcrumb.list'] as const) {
    when(
        part,
        `<b-breadcrumb align="is-centered" separator="has-arrow-separator" size="is-small" />`,
        { position: 'centered', separator: 'arrow', size: 'small' },
    )
    when(part, `<b-breadcrumb />`, { position: 'left', separator: undefined, size: 'medium' })
}
for (const part of ['breadcrumb.item', 'breadcrumb.link'] as const) {
    oneByOne(part, { active: 'active' }, (attribute) => `<b-breadcrumb-item ${attribute} />`)
}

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

const image = (attributes: string) =>
    `<b-image src="/a.png" placeholder="/b.png" :lazy="false" ${attributes} />`
for (const part of ['image', 'image.img', 'image.placeholder'] as const) {
    oneByOne(part, { rounded: 'rounded', ratioInStyle: 'ratio="7by3"' }, image)
    when(part, image(''), { responsive: true, ratio: undefined })
    when(part, image(':responsive="false"'), { responsive: false })
    when(part, image('ratio="16by9"'), { ratio: '16by9', ratioInStyle: false })
    when(part, image('ratio="7by3"'), { ratio: '7by3', ratioInStyle: true })
    when(part, image('ratio="wide"'), { ratio: undefined, ratioInStyle: false })
}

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

const date = (day: number, month = 8) => `new Date(2026, ${month}, ${day}, 10, 30)`
/** All parts of a clockpicker. */
const clock = (attributes: string) =>
    `<b-clockpicker hour-format="12" :model-value="${date(16)}" ${attributes}><p /></b-clockpicker>`
oneByOne('clockpicker', { expanded: 'expanded', inline: 'inline' }, clock)
when('clockpicker', clock(color), colored)
// for the parts that only an inline one has
when('clockpicker.title', clock(`inline expanded ${color}`), { ...colored, inline: true })
when('clockpicker.button', clock(''), [
    { unit: 'hour', selected: true },
    { unit: 'minute', selected: false },
    { unit: 'period', selected: true },
    { unit: 'period', selected: false },
])
const clock24 = `<b-clockpicker hour-format="24" :model-value="${date(16)}" :min-time="${date(16)}" />`
when('clockpicker.number', clock24, [
    // 12 hours outside and 12 inside, from midnight on
    ...Array.from({ length: 24 }, (_, hour) => ({ selected: hour === 10, disabled: hour < 10 })),
])

const colors = (attributes: string) =>
    `<b-colorpicker alpha ${attributes}>
        <template #header>H</template>
    </b-colorpicker>`
oneByOne(
    'colorpicker',
    { expanded: 'expanded', inline: 'inline', horizontal: 'horizontal-color-picker' },
    colors,
)
when('colorpicker', colors('size="is-small"'), { size: 'small', representation: 'triangle' })
const square = 'representation="square"'
when('colorpicker.square', colors(square), { representation: 'square' })
when('colorpicker.square', colors(`${square} size="is-small" expanded horizontal-color-picker`), {
    size: 'small',
    expanded: true,
    horizontal: true,
})
when('colorpicker.square', colors(`${square} inline`), { inline: true })
oneByOne('colorpicker.panel', { horizontal: 'horizontal-color-picker' }, colors)

const events = `:events="[{ date: ${date(16)}, type: 'is-info is-light' }]"`
/** All parts of a datepicker, in a month that has each kind of day. */
const calendar = (attributes: string) =>
    `<b-datepicker :focused-date="${date(1)}" ${attributes}><p /></b-datepicker>`
const months = (attributes: string) => calendar(`type="month" ${attributes}`)
for (const getTemplate of [calendar, months]) {
    const full = (attribute: string) => getTemplate(`show-week-number ${events} ${attribute}`)
    oneByOne(
        'datepicker',
        { expanded: 'expanded', inline: 'inline', horizontal: 'horizontal-time-picker' },
        full,
    )
    when('datepicker', full('size="is-small"'), { size: 'small', indicators: 'dots' })
    when('datepicker', full('indicators="bars"'), { indicators: 'bars', hasEvents: true })
    when('datepicker', getTemplate('show-week-number'), { hasEvents: false })
}
oneByOne('datepicker.panel', { horizontal: 'horizontal-time-picker' }, calendar)
when('datepicker.navigation-button', calendar(''), [
    { direction: 'previous' },
    { direction: 'next' },
])
when('datepicker.navigation-icon', calendar('size="is-small"'), [
    { direction: 'previous', controlSize: 'small', size: undefined },
    { direction: 'next', controlSize: 'small', size: undefined },
])
when('datepicker.navigation-icon', calendar('icon-prev="lines"'), [
    { stroke: true },
    { stroke: false },
])
const weeks = Array.from({ length: 6 })
when(
    'datepicker.week-number',
    calendar('show-week-number'),
    weeks.map(() => ({ clickable: false })),
)
when(
    'datepicker.week-number',
    calendar('show-week-number week-number-clickable'),
    weeks.map(() => ({ clickable: true })),
)

interface Cell {
    /** The attributes of the datepicker. */
    attributes: string
    /** The state of each cell that isn't as all others. */
    special: Record<number, Partial<CssPartStates['datepicker.month']>>
    use?: Case['use']
}
const plainCell = {
    selected: false,
    rangeStart: false,
    rangeMiddle: false,
    rangeEnd: false,
    hoveredRange: false,
    hoveredRangeStart: false,
    hoveredRangeMiddle: false,
    hoveredRangeEnd: false,
    today: false,
    disabled: false,
    hasEvent: false,
}
/** A date for a cell, which is a day of September or a month of 2026. */
const cellTests = (getDate: (index: number) => string): Cell[] => {
    // the arrows have no text
    const cells = () =>
        Array.from(document.querySelectorAll<HTMLElement>('[role="button"]')).filter((element) =>
            element.textContent.trim(),
        )
    const hover = (from: number, to: number) => async () => {
        cells()[from].click()
        await nextTick()
        cells()[to].dispatchEvent(new MouseEvent('mouseenter'))
    }
    const hovered = {
        3: { hoveredRange: true, hoveredRangeStart: true },
        4: { hoveredRange: true, hoveredRangeMiddle: true },
        5: { hoveredRange: true, hoveredRangeEnd: true },
    }
    return [
        { attributes: `:model-value="${getDate(3)}"`, special: { 3: { selected: true } } },
        {
            attributes: `range :model-value="[${getDate(3)}, ${getDate(5)}]"`,
            special: {
                3: { selected: true, rangeStart: true },
                4: { selected: true, rangeMiddle: true },
                5: { selected: true, rangeEnd: true },
            },
        },
        { attributes: 'range', special: hovered, use: hover(3, 5) },
        { attributes: 'range', special: hovered, use: hover(5, 3) },
        { attributes: `:date-creator="() => ${getDate(4)}"`, special: { 4: { today: true } } },
        {
            attributes: `:min-date="${getDate(2)}"`,
            special: { 0: { disabled: true }, 1: { disabled: true } },
        },
        { attributes: `:events="[${getDate(4)}]"`, special: { 4: { hasEvent: true } } },
    ]
}
// September 2026 starts on the third day of the first of six weeks
const daysOf = (special: Cell['special']) =>
    Array.from({ length: 42 }, (_, index) => {
        const otherMonth = index < 2 || index > 31
        return otherMonth
            ? { otherMonth, visible: true }
            : { ...plainCell, otherMonth, visible: true, ...special[index - 2] }
    })
for (const { attributes, special, use } of cellTests(
    (index) => `new Date(2026, 8, ${index + 1})`,
)) {
    when('datepicker.day', calendar(attributes), daysOf(special), use)
}
for (const { attributes, special, use } of cellTests((index) => `new Date(2026, ${index}, 1)`)) {
    when(
        'datepicker.month',
        months(attributes),
        Array.from({ length: 12 }, (_, index) => ({ ...plainCell, ...special[index] })),
        use,
    )
}

const nearby = (state: Partial<CssPartStates['datepicker.day']>) =>
    daysOf({}).map(({ otherMonth }) => ({ otherMonth, ...(otherMonth && state) }))
when(
    'datepicker.day',
    calendar(':nearby-month-days="false"'),
    nearby({ visible: false, nearbySelectable: false }),
)
when(
    'datepicker.day',
    calendar('nearby-selectable-month-days'),
    nearby({ visible: true, nearbySelectable: true, disabled: false }),
)
for (const getTemplate of [calendar, months]) {
    when('datepicker.event', getTemplate(events), { type: 'info', tone: 'light', selected: false })
    when('datepicker.event', getTemplate(`${events} :model-value="${date(16)}"`), {
        selected: true,
    })
}

const dateAndTime = (attributes: string) =>
    `<b-datetimepicker ${attributes}>
        <template #left>L</template><template #right>R</template>
    </b-datetimepicker>`
oneByOne(
    'datetimepicker.row',
    { expanded: 'expanded', inline: 'inline', horizontal: 'horizontal-time-picker' },
    dateAndTime,
)
when('datetimepicker.row', dateAndTime('size="is-small"'), { size: 'small' })
when('datetimepicker.item', dateAndTime(''), [
    { side: 'left' },
    { side: undefined },
    { side: 'right' },
])

const time = (attributes: string) =>
    `<b-timepicker enable-seconds hour-format="12" ${attributes}><p /></b-timepicker>`
oneByOne('timepicker', { expanded: 'expanded', inline: 'inline' }, time)
when('timepicker', time('size="is-small"'), { size: 'small' })
when('timepicker.select', time('size="is-small"'), [
    { unit: 'hour', timepickerSize: 'small', size: undefined },
    { unit: 'minute', timepickerSize: 'small' },
    { unit: 'second', timepickerSize: 'small' },
    { unit: 'period', timepickerSize: 'small' },
])

/*
 * Navigation. All parts of a component with the same states are in one page, where the first test
 * compares them with each other.
 */
const collapseWith = (attributes: string) =>
    `<b-collapse ${attributes}><template #trigger>A</template>B</b-collapse>`
when('collapse', collapseWith(''), { open: true, position: 'top' })
when('collapse', collapseWith(':model-value="false"'), { open: false })
when('collapse', collapseWith('position="is-bottom"'), { position: 'bottom' })

const menuWith = (attributes: string, listAttributes = '') =>
    `<b-menu><b-menu-list label="A" ${listAttributes}>
        <b-menu-item label="B" ${attributes}><i /></b-menu-item>
    </b-menu-list></b-menu>`
when('menu', menuWith(''), {})
oneByOne('menu.list', { hasIcon: 'icon="home"' }, (attribute) => menuWith('', attribute))
oneByOne(
    'menu.item',
    { open: 'expanded', selected: 'model-value', disabled: 'disabled', hasIcon: 'icon="home"' },
    menuWith,
)
when('menu.item', menuWith('size="is-large"'), { size: 'large' })

const navbarWith = (attributes: string) =>
    `<b-navbar ${attributes}><template #brand>A</template><template #start>B</template></b-navbar>`
for (const name of ['navbar', 'navbar.burger'] as const) {
    oneByOne(
        name,
        {
            open: 'model-value',
            transparent: 'transparent',
            centered: 'centered',
            spaced: 'spaced',
            shadow: 'shadow',
        },
        navbarWith,
    )
    when(name, navbarWith('type="is-dark is-light"'), { type: 'dark', tone: 'light' })
    when(name, navbarWith(''), { fixed: undefined })
    when(name, navbarWith('fixed-top'), { fixed: 'top' })
    when(name, navbarWith('fixed-bottom'), { fixed: 'bottom' })
}
oneByOne('navbar.item', { selected: 'active' }, (attribute) => `<b-navbar-item ${attribute} />`)
const navbarDropdown = (attributes: string) =>
    `<b-navbar><template #end><b-navbar-dropdown label="A" ${attributes}>
        <p><b-navbar-item>B</b-navbar-item></p>
    </b-navbar-dropdown><b-navbar-item>C</b-navbar-item></template></b-navbar>`
when('navbar.item', navbarDropdown(''), [{ inDropdown: true }, { inDropdown: false }])
oneByOne(
    'navbar.dropdown',
    {
        open: 'active',
        hoverable: 'hoverable',
        boxed: 'boxed',
        arrowless: 'arrowless',
        collapsible: 'collapsible',
    },
    navbarDropdown,
)
when('navbar.dropdown', navbarDropdown(''), { side: 'left' })
when('navbar.dropdown', navbarDropdown('right'), { side: 'right' })

const paginationWith = (attributes: string) =>
    `<b-pagination :total="100" :per-page="10" :model-value="5" ${attributes} />`
/** Only the previous and the next button. */
const onePage = (attributes: string) =>
    `<b-pagination :total="20" :per-page="10" ${attributes}><template #default /></b-pagination>`
for (const attribute of ['', 'rounded', 'simple', 'page-input']) {
    const expected = {
        rounded: attribute === 'rounded',
        simple: attribute === 'simple',
        hasInput: attribute === 'page-input',
    }
    when('pagination', paginationWith(attribute), expected)
    when('pagination.button', onePage(attribute), [expected, expected])
}
const look = 'size="is-small" order="is-centered" page-input-position="is-input-left"'
const looks = { size: 'small', position: 'centered', inputPosition: 'left' } as const
when('pagination', paginationWith(look), looks)
when('pagination.button', onePage(look), [looks, looks])
const [page, currentPage] = [{ selected: false }, { selected: true }]
when('pagination.button', `<b-pagination :total="30" :per-page="10" />`, [
    { selected: false, disabled: true, direction: 'previous' },
    { selected: false, disabled: false, direction: 'next' },
    ...[currentPage, page, page].map((item) => ({
        ...item,
        disabled: false,
        direction: undefined,
    })),
])
// the app renders the buttons, also inside of its own components
when(
    'pagination.button',
    `<b-pagination :total="20" :per-page="10" size="is-large">
        <template #previous="{ page }"><b-pagination-button :page="page" /></template>
        <template #default="{ page }"><b-tooltip><b-pagination-button :page="page" /></b-tooltip></template>
        <template #next="{ page }"><b-pagination-button :page="page" disabled /></template>
    </b-pagination>`,
    [
        { size: 'large', direction: 'previous', disabled: true },
        { size: 'large', direction: 'next', disabled: true },
        { size: 'large', direction: undefined, selected: true },
        { size: 'large', direction: undefined, selected: false },
    ],
)
when('pagination.icon', paginationWith('icon-prev="lines" icon-next="shape" size="is-large"'), [
    { direction: 'previous', stroke: true, controlSize: 'large' },
    { direction: 'next', stroke: false, controlSize: 'large' },
])

const sidebarWith = (attributes: string) =>
    `<b-sidebar model-value overlay ${attributes}>A</b-sidebar>`
oneByOne(
    'sidebar',
    {
        fullHeight: 'fullheight',
        fullWidth: 'fullwidth',
        reduced: 'reduce',
        expandOnHover: 'expand-on-hover',
        delayed: ':delay="9"',
    },
    sidebarWith,
)
when('sidebar', sidebarWith('type="is-info is-light"'), {
    type: 'info',
    tone: 'light',
    position: 'fixed',
    side: 'left',
    mobile: undefined,
})
when('sidebar', sidebarWith('position="static" right mobile="hide"'), {
    position: 'static',
    side: 'right',
    mobile: 'hide',
})
when('sidebar', sidebarWith('expand-on-hover-fixed'), { expandFixed: false })
when('sidebar', sidebarWith('expand-on-hover expand-on-hover-fixed'), { expandFixed: true })
const waiting = 'reduce :delay="9"'
when('sidebar', sidebarWith(waiting), { reduced: true, expandOnHover: false })
when('sidebar', sidebarWith(waiting), { reduced: false, expandOnHover: true }, () =>
    document.querySelectorAll('.b-sidebar > *').forEach((element) => {
        element.dispatchEvent(new MouseEvent('mouseenter'))
    }),
)

const stepsWith = (attributes: string, itemAttributes = '') =>
    `<b-steps :model-value="1" ${attributes}>
        <b-step-item label="A" ${itemAttributes} /><b-step-item label="B" /><b-step-item label="C" />
    </b-steps>`
oneByOne('steps', { vertical: 'vertical', rounded: 'rounded', animated: 'animated' }, (attribute) =>
    stepsWith(
        ['rounded', 'animated']
            .filter((name) => name !== attribute)
            .map((name) => `:${name}="false"`)
            .join(' ') + ` ${attribute}`,
    ),
)
when('steps', stepsWith('type="is-info is-light" size="is-small" position="is-right"'), {
    type: 'info',
    tone: 'light',
    size: 'small',
    position: 'right',
    labelPosition: 'bottom',
    mobileMode: 'minimalist',
})
when('steps', stepsWith('label-position="left" mobile-mode="compact"'), {
    labelPosition: 'left',
    mobileMode: 'compact',
})
for (const name of ['item', 'link', 'marker', 'details', 'title'] as const) {
    when(`steps.${name}`, stepsWith(''), [
        { selected: false, completed: true, clickable: true },
        { selected: true, completed: false, clickable: false },
        { selected: false, completed: false, clickable: false },
    ])
    when(
        `steps.${name}`,
        stepsWith('type="is-info"', 'type="is-danger is-light" :clickable="false"'),
        [
            { type: 'danger', tone: 'light', clickable: false },
            { type: 'info', tone: undefined },
            { type: 'info', tone: undefined },
        ],
    )
}
when('steps.navigation-button', stepsWith(''), [
    { direction: 'previous', disabled: false },
    { direction: 'next', disabled: false },
])
when('steps.navigation-button', stepsWith(':model-value="0"').replace(':model-value="1"', ''), [
    { direction: 'previous', disabled: true },
    { direction: 'next', disabled: false },
])
when('steps.navigation-icon', stepsWith('icon-prev="lines" icon-next="shape" size="is-large"'), [
    { direction: 'previous', stroke: true, controlSize: 'large' },
    { direction: 'next', stroke: false, controlSize: 'large' },
])

const tabsWith = (attributes: string) =>
    `<b-tabs ${attributes}>
        <b-tab-item label="A" /><b-tab-item label="B" disabled /><b-tab-item label="C" />
    </b-tabs>`
oneByOne('tabs', { vertical: 'vertical', expanded: 'expanded', multiline: 'multiline' }, tabsWith)
when('tabs', tabsWith('type="is-toggle-rounded" size="is-small" position="is-right"'), {
    variant: 'toggle-rounded',
    size: 'small',
    position: 'right',
})
for (const name of ['tabs.item', 'tabs.link'] as const) {
    when(name, tabsWith(''), [
        { selected: true, disabled: false },
        { selected: false, disabled: true },
        { selected: false, disabled: false },
    ])
}
for (const [name, template] of [
    ['tabs', tabsWith('')],
    ['steps', stepsWith(':model-value="0"').replace(':model-value="1"', '')],
] as const) {
    // the first content comes in, which takes until the next frames
    when(`${name}.content`, template, { transitioning: true })
    when(`${name}.content`, template, { transitioning: false }, async () => {
        vi.runAllTimers()
        await nextTick()
    })
}

const carouselWith = (attributes: string) =>
    `<b-carousel progress :interval="1e6" ${attributes}><b-carousel-item /><b-carousel-item /></b-carousel>`
const enterCarousel = () =>
    document
        .querySelector('.b-carousel-item')!
        .parentElement!.parentElement!.dispatchEvent(new MouseEvent('mouseenter'))
oneByOne('carousel', { overlay: 'overlay' }, carouselWith)
// while it is paused, all its parts are there
when('carousel.pause', carouselWith(''), { overlay: false }, enterCarousel)
when('carousel.pause', carouselWith('overlay'), { overlay: true }, enterCarousel)
when('carousel.progress', carouselWith('progress-type="is-info is-light"'), {
    type: 'info',
    tone: 'light',
})
when(
    'carousel.pause-label',
    carouselWith('pause-info-type="is-info is-light"'),
    { type: 'info', tone: 'light' },
    enterCarousel,
)
when('carousel.arrows', carouselWith(''), { hoverable: true })
when('carousel.arrows', carouselWith(':arrow-hover="false"'), { hoverable: false })
when('carousel.arrow', carouselWith('overlay icon-prev="lines" icon-next="shape"'), [
    { direction: 'previous', stroke: true, overlay: true, hoverable: true },
    { direction: 'next', stroke: false, overlay: true, hoverable: true },
])
const still = { size: 'large', overlay: false, hoverable: false } as const
when('carousel.arrow', carouselWith(':arrow-hover="false" icon-size="is-large"'), [still, still])
oneByOne(
    'carousel.indicators',
    {
        overlay: 'overlay',
        background: 'indicator-background',
        custom: 'indicator-custom',
        inside: 'indicator-inside',
    },
    (attribute) =>
        carouselWith(attribute || ':indicator-inside="false"').replace(
            /(overlay|indicator-background|indicator-custom)>/,
            '$1 :indicator-inside="false">',
        ),
)
when('carousel.indicators', carouselWith('indicator-position="is-top"'), {
    size: 'small',
    position: 'top',
})
for (const name of ['carousel.indicator', 'carousel.indicator-mark'] as const) {
    when(name, carouselWith(':autoplay="false"'), [{ selected: true }, { selected: false }])
}
when('carousel.indicator-mark', carouselWith('indicator-style="is-lines"'), [
    { shape: 'lines' },
    { shape: 'lines' },
])

const carouselListWith = (attributes: string) =>
    `<b-carousel-list :data="[{}, {}, {}]" :items-to-show="1" ${attributes} />`
for (const name of ['carousel-list', 'carousel-list.arrow'] as const) {
    const isArrow = name === 'carousel-list.arrow'
    const list = (...states: Expected<'carousel-list'>[]) => {
        // both arrows have the same states
        return isArrow ? states.flatMap((state) => [state, state]) : states
    }
    const still = { scrolled: false, dragging: false, grayscale: false, translucent: false }
    when(name, carouselListWith(''), list({ ...still, draggable: true, hoverable: true }))
    when(name, carouselListWith(':model-value="1"'), list({ ...still, scrolled: true }))
    when(name, carouselListWith('has-grayscale'), list({ ...still, grayscale: true }))
    when(name, carouselListWith('has-opacity'), list({ ...still, translucent: true }))
    when(
        name,
        carouselListWith(':has-drag="false" :arrow-hover="false"'),
        list({ ...still, draggable: false, hoverable: false }),
    )
    when(name, carouselListWith(''), list({ ...still, dragging: true }), () =>
        $('.b-carousel-slides').dispatchEvent(new MouseEvent('mousedown', { bubbles: true })),
    )
}
when('carousel-list.slide', carouselListWith(':model-value="1"'), [
    { selected: false },
    { selected: true },
    { selected: false },
])
when('carousel-list.arrow', carouselListWith('icon-prev="lines" icon-next="shape"'), [
    { direction: 'previous', stroke: true },
    { direction: 'next', stroke: false },
])
when('carousel-list.arrow', carouselListWith('icon-size="is-large"'), [
    { size: 'large' },
    { size: 'large' },
])

const themes = (attributes: string) =>
    `<b-theme-switcher type="is-info is-light" size="is-small" ${attributes} />`
const themeColor = { type: 'info', tone: 'light' } as const
for (const variant of ['icons', 'toggle', 'swap', 'buttons', 'radio', 'dropdown'] as const) {
    when('theme-switcher', themes(`variant="${variant}"`), {
        ...themeColor,
        size: 'small',
        variant,
    })
}
when('theme-switcher', `<b-theme-switcher>A</b-theme-switcher>`, { variant: undefined })
const themeIcon = { ...themeColor, size: 'small', controlSize: 'large', variant: 'icons' } as const
for (const slot of ['', '<template #icon>A</template>']) {
    when(
        'theme-switcher.icon',
        `<b-theme-switcher type="is-info is-light" size="is-large">${slot}</b-theme-switcher>`,
        [themeIcon, themeIcon, themeIcon],
    )
}

const tooltipWith = (attributes: string) => `<b-tooltip label="A" ${attributes}>B</b-tooltip>`
oneByOne(
    'tooltip',
    { always: 'always', square: 'square', dashed: 'dashed', multiline: 'multilined' },
    tooltipWith,
)
// its position is known once it opens
const point = () =>
    document.querySelectorAll('[class*="state-"]').forEach((element) => {
        element.dispatchEvent(new MouseEvent('mouseenter'))
    })
when(
    'tooltip',
    tooltipWith('type="is-info is-light" size="is-small" position="is-left"'),
    { type: 'info', tone: 'light', size: 'small', position: 'left' },
    point,
)
when(
    'tooltip',
    tooltipWith('append-to-body type="is-info" position="is-left"'),
    [
        { inBody: false, type: 'info', position: 'left' },
        { inBody: true, type: 'info', position: 'left' },
    ],
    point,
)

const treeWith = (attributes: string, node = '') =>
    `<b-tree :data="[{ id: 1, label: 'A', children: [{ id: 2, label: 'B' }], ${node} }]" ${attributes} />`
when('tree', treeWith('size="is-small"'), { size: 'small', selectionMode: 'none' })
when('tree', `<b-tree :data="[]" selection-mode="single" />`, { selectionMode: 'single' })
const lazyTree = (load: string) =>
    `<b-tree :data="[{ id: 1, label: 'A' }]" lazy :load="() => { ${load} }" />`
/** It counts as open before its children are there. */
const opening = (now: 'loading' | 'failed') => ({
    open: true,
    expandable: now === 'failed',
    loading: now === 'loading',
    failed: now === 'failed',
})
const openNode = () => $('.b-tree-node-toggle').click()
for (const name of ['tree.node', 'tree.toggle-icon', 'tree.icon', 'tree.error-icon'] as const) {
    const still = {
        open: false,
        selected: false,
        disabled: false,
        loading: false,
        expandable: true,
    }
    if (name !== 'tree.error-icon') {
        const shown = name === 'tree.node' ? [{}, {}] : name === 'tree.icon' ? [{}, {}] : [{}]
        const first = (state: Expected<'tree.toggle-icon'>) =>
            shown.map((_, i) => (i ? {} : state)) as Expected<typeof name>[]
        when(name, treeWith(''), { ...still, failed: false, selectionMode: 'none' })
        when(name, treeWith('default-expand-all'), first({ ...still, open: true }))
        when(name, treeWith('selection-mode="single" :selected="1"'), {
            ...still,
            selected: true,
            selectionMode: 'single',
        })
        when(name, treeWith('', 'disabled: true'), { ...still, disabled: true })
        when(name, lazyTree('return { then() {} }'), opening('loading'), openNode)
    }
    when(name, lazyTree(`throw Error('No')`), opening('failed'), openNode)
    if (name === 'tree.node') continue
    when(
        name,
        lazyTree(`throw Error('No')`).replace('lazy', 'size="is-large" lazy'),
        { controlSize: 'large' },
        openNode,
    )
}
when('tree.node', treeWith('size="is-small"'), { size: 'small' })
for (const name of ['tree.node', 'tree.icon'] as const) {
    when(name, `<b-tree :data="[{ id: 1, label: 'A' }]" />`, { expandable: false })
}

// what is only there together with something else
when('pagination.input', paginationWith(`rounded page-input ${look}`), {
    ...looks,
    rounded: true,
    hasInput: true,
})
when('pagination.info', paginationWith(`simple rounded page-input ${look}`), {
    ...looks,
    simple: true,
    rounded: true,
    hasInput: true,
})
const hovers = 'reduce expand-on-hover expand-on-hover-fixed :delay="9" mobile="hide"'
when('sidebar.close', sidebarWith(`fullwidth fullheight type="is-info is-light" ${hovers}`), {
    fullWidth: true,
    reduced: true,
})
const spinning = 'icon-prev="loading" icon-next="shape"'
for (const [name, template] of [
    ['pagination.icon', paginationWith(spinning)],
    ['steps.navigation-icon', stepsWith(spinning)],
    ['carousel.arrow', carouselWith(spinning)],
    ['carousel-list.arrow', carouselListWith(spinning)],
] as const) {
    when(name, template, [{ spinning: true }, { spinning: false }])
}
when(
    'theme-switcher.icon',
    `<b-theme-switcher :themes="['lines', 'shape'].map((icon) => ({ value: icon, label: icon, icon }))" />`,
    [
        { stroke: true, spinning: false },
        { stroke: false, spinning: false },
    ],
)
when('tree.empty', `<b-tree :data="[]" size="is-small" />`, { size: 'small' })
const selectedNode = 'selection-mode="single" :selected="1" size="is-small"'
when('tree.children', treeWith(`${selectedNode} default-expand-all`), { selected: true })
when('tree.children', treeWith('default-expand-all', 'disabled: true'), { disabled: true })
const failing = lazyTree(`throw Error('No')`)
for (const name of ['tree.error', 'tree.error-icon'] as const) {
    when(
        name,
        failing.replace('lazy', `${selectedNode} lazy`),
        { selected: true, selectionMode: 'single' },
        openNode,
    )
    when(name, failing, { open: false, selected: false, disabled: false }, async () => {
        openNode()
        await vi.advanceTimersByTimeAsync(0)
        openNode()
    })
}
const checkboxes = 'selection-mode="checkbox" size="is-small"'
when('tree.checkbox', treeWith(checkboxes), { selectionMode: 'checkbox', open: false })
when('tree.checkbox', treeWith(checkboxes, 'disabled: true'), { disabled: true })
when('tree.checkbox', `<b-tree :data="[{ id: 1, label: 'A' }]" ${checkboxes} />`, {
    expandable: false,
})
when('tree.checkbox', failing.replace('lazy', `${checkboxes} lazy`), { failed: true }, openNode)
when(
    'tree.checkbox',
    lazyTree('return { then() {} }').replace('lazy', `${checkboxes} lazy`),
    { loading: true },
    openNode,
)

let app: App | undefined
type Opener = 'loading' | 'modal' | 'notification' | 'snackbar' | 'toast'
const openAs =
    (kind: Opener, ...all: object[]) =>
    () =>
        all.forEach((props) => app!.config.globalProperties.$buefy[kind].open(props))
const open = (props: object) => openAs('modal', props)

for (const part of ['loading', 'loading.background', 'loading.icon'] as const) {
    when(part, `<b-loading model-value />`, { fullPage: true })
    when(part, `<b-loading model-value :is-full-page="false" />`, { fullPage: false })
}
// in the container that it gets, it can't cover the page
when('loading', `<div id="box" />`, { fullPage: false }, () =>
    openAs('loading', { container: $('#box') })(),
)

for (const kind of ['message', 'notification'] as const) {
    const notice = (attributes: string) =>
        `<b-${kind} title="Title" message="Text" has-icon icon="shape" progress-bar :duration="10000" ${attributes} />`
    const names = ['close', 'row', 'icon-column', 'content'] as const
    for (const part of [kind, ...names.map((name) => `${kind}.${name}` as const)]) {
        if (!part.endsWith('.close')) {
            when(part, notice(':closable="false"'), { closable: false, type: undefined })
        }
        when(part, notice(`type="is-danger is-light" size="is-small" position="is-top"`), {
            closable: true,
            type: 'danger',
            tone: 'light',
        })
    }
    when(`${kind}.icon`, notice(`type="is-info is-light" icon-size="is-small"`), {
        type: 'info',
        tone: 'light',
        size: 'small',
        stroke: false,
        spinning: false,
    })
    when(`${kind}.icon`, notice(`icon="lines"`).replace('icon="shape"', ''), { stroke: true })
    when(`${kind}.progress`, notice(`type="is-info is-light"`), {
        type: 'info',
        tone: 'light',
        rounded: false,
        moreThanHalf: true,
        hasBars: false,
    })
    // after a second, which is the whole time
    when(`${kind}.progress`, notice(':duration="2000"').replace(':duration="10000"', ''), {
        moreThanHalf: false,
    })
}
for (const part of ['message', 'message.header', 'message.body'] as const) {
    when(part, `<b-message title="A" size="is-small" :closable="false">B</b-message>`, {
        size: 'small',
        closable: false,
    })
}
when('notification', `<b-notification position="is-top-right" />`, { position: 'top-right' })
when('notification.text', `<b-notification message="A" position="is-top" :closable="false" />`, {
    position: 'top',
    closable: false,
})
when('notification', `<b-notification />`, { position: undefined })

const notices = (position: string) => ({
    message: 'Text',
    type: 'is-info is-light',
    position,
    cancelText: 'Cancel',
    actionText: 'Undo',
})
const noticeColored = { type: 'info', tone: 'light' } as const
for (const kind of ['notification', 'snackbar', 'toast'] as const) {
    when(
        kind,
        `<i />`,
        { ...noticeColored, position: 'bottom-left' },
        openAs(kind, notices('is-bottom-left')),
    )
}
when(
    'snackbar.text',
    `<i />`,
    { ...noticeColored, position: 'top' },
    openAs('snackbar', notices('is-top')),
)
for (const part of ['snackbar.action', 'snackbar.button'] as const) {
    when(
        part,
        `<i />`,
        [{ cancel: true }, { cancel: false }],
        openAs('snackbar', notices('is-top')),
    )
}
when(
    'notices',
    `<div id="box" />`,
    [
        { position: 'top', inContainer: true },
        { position: 'bottom', inContainer: true },
        { position: 'top', inContainer: false },
        { position: 'bottom', inContainer: false },
    ],
    openAs(
        'toast',
        { ...notices('is-top'), container: '#box', queue: false },
        { ...notices('is-top'), queue: false },
    ),
)

const bars = `<template #bar><b-progress-bar :value="20" show-value /></template>`
const progress = (attributes: string) =>
    `<b-progress ${attributes.includes('bars') ? '' : 'show-value'} ${attributes.replace('bars', '')}>${attributes.includes('bars') ? bars : ''}</b-progress>`
for (const part of ['progress', 'progress.native', 'progress.value'] as const) {
    when(part, progress(`:value="60" ${color}`), {
        ...colored,
        rounded: true,
        moreThanHalf: true,
        hasBars: false,
    })
    when(part, progress(':value="40" :rounded="false"'), { rounded: false, moreThanHalf: false })
    when(part, progress(''), { moreThanHalf: false })
}
when('progress', progress('bars'), { hasBars: true })
for (const part of ['progress.bar', 'progress.bar-value'] as const) {
    when(part, progress(`bars ${color}`), { ...colored, rounded: true })
    when(part, progress('bars :rounded="false"'), { rounded: false })
}
when(
    'progress.bar',
    `<b-progress type="is-info"><template #bar><b-progress-bar type="is-danger" /></template></b-progress>`,
    { type: 'danger' },
)

for (const part of ['skeleton', 'skeleton.item'] as const) {
    when(part, `<b-skeleton size="is-small" position="is-centered" />`, {
        size: 'small',
        position: 'centered',
        animated: true,
        rounded: true,
    })
    when(part, `<b-skeleton :animated="false" />`, {
        animated: false,
        rounded: true,
        position: undefined,
    })
    when(part, `<b-skeleton :rounded="false" />`, { animated: true, rounded: false })
}

const tagColor = `${color} close-type="is-danger is-dark"`
const tagColored = { ...colored, closeType: 'danger', closeTone: 'dark' } as const
for (const part of ['tag', 'tag.text', 'tag.close', 'tag.group'] as const) {
    // the parts that are only there with these
    const always = {
        tag: '',
        'tag.text': '',
        'tag.close': 'closable',
        'tag.group': 'closable attached',
    }
    const getTemplate = (attribute: string) => `<b-tag ${always[part]} ${attribute}>A</b-tag>`
    oneByOne(
        part,
        {
            rounded: 'rounded',
            disabled: 'disabled',
            ellipsis: 'ellipsis',
            hasCloseIcon: 'close-icon="home"',
        },
        getTemplate,
    )
    when(part, getTemplate(tagColor), {
        ...tagColored,
        closable: !!always[part],
        attached: part === 'tag.group',
    })
}
for (const part of ['tag', 'tag.text', 'tag.close'] as const) {
    when(part, `<b-tag closable attached />`, { closable: true, attached: true })
}
// without a close button, there is nothing to attach
when('tag', `<b-tag attached />`, { closable: false, attached: false })
oneByOne('taglist', { attached: 'attached' }, (attribute) => `<b-taglist ${attribute} />`)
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

const cellStates = Object.keys(plainCell) as (keyof typeof plainCell)[]
const ownOfStep: (keyof CssPartStates['steps.item'])[] = [
    ...(['type', 'tone', 'selected', 'completed', 'clickable'] as const),
]
const ownOfTreeIcon: (keyof CssPartStates['tree.icon'])[] = [
    ...(['controlSize', 'selectionMode', 'open', 'selected'] as const),
    ...(['disabled', 'loading', 'failed', 'expandable'] as const),
]

/** The attributes of a case, and the others of its template that they don't set. */
const withDefaults = (attributes: string, ...defaults: string[]) => {
    const isSet = (attribute: string) => ` ${attributes}`.includes(` ${attribute.split('=')[0]}=`)
    return [attributes, ...defaults.filter((attribute) => !isSet(attribute))].join(' ')
}

oneByOne(
    'dialog',
    { hasTitle: 'title="A"', hasIcon: 'has-icon' },
    (attribute) => `<b-dialog model-value ${attribute} />`,
)
when('dialog', `<b-dialog model-value ${color} />`, {
    ...colored,
    inContainer: false,
    invalid: false,
})
const everyPartOfDialog = (attributes: string) =>
    `<b-dialog model-value title="A" has-icon has-input ${attributes} />`
when('dialog.footer', everyPartOfDialog(`container="#app" ${color}`), {
    ...colored,
    inContainer: true,
})
// jsdom finds the field invalid, which shows its message
when(
    'dialog.error',
    everyPartOfDialog(`icon="home" :input-attrs="{ required: true }"`),
    { invalid: true },
    () => $('footer button:last-of-type').click(),
)
for (const [attributes, expected] of [
    ['icon="lines" type="is-info is-light"', { type: 'info', tone: 'light', stroke: true }],
    ['icon="shape"', { stroke: false, spinning: false, size: 'large' }],
] as const) {
    when('dialog.icon', everyPartOfDialog(attributes), expected)
}
when('dialog.error', `<b-dialog model-value has-input />`, { hasTitle: false, hasIcon: false })
when('dialog.icon-box', `<b-dialog model-value has-icon icon="home" size="is-small" />`, {
    hasTitle: false,
    size: 'small',
})
when('dialog.icon-box', `<b-dialog model-value has-icon icon="home" container="#app" />`, {
    inContainer: true,
})
when(
    'dialog.button',
    `<b-dialog model-value :close-on-confirm="false"
        :confirm-callback="(text, dialog) => dialog.startLoading()" />`,
    [{ loading: false }, { loading: true }],
    () => $('footer button:last-of-type').click(),
)
when('dialog.button', `<b-dialog model-value type="is-info is-light" size="is-small" />`, [
    { action: 'cancel', dialogSize: 'small', size: undefined, type: undefined },
    { action: 'confirm', dialogSize: 'small', size: undefined, type: 'info', tone: 'light' },
])

const otpinput = (attributes: string) => `<b-otpinput :length="3" ${attributes} />`
oneByOne('otpinput', { rounded: 'rounded', expanded: 'expanded', loading: 'loading' }, otpinput)
when('otpinput', `<b-field type="is-danger is-light"><b-otpinput size="is-small" /></b-field>`, {
    type: 'danger',
    tone: 'light',
    size: 'small',
})
const cell = { filled: false, focused: false, selected: false, caretAfter: false }
const select = (start: number, end: number) => async () => {
    focus()
    document.querySelector('input')!.setSelectionRange(start, end)
    document.dispatchEvent(new Event('selectionchange'))
    await nextTick()
}
when('otpinput.cell', otpinput('model-value="1"'), [{ ...cell, filled: true }, cell, cell])
when(
    'otpinput.cell',
    otpinput('model-value="1"'),
    [{ ...cell, filled: true }, { ...cell, focused: true }, cell],
    select(1, 1),
)
when(
    'otpinput.cell',
    otpinput('model-value="12"'),
    [{ ...cell, filled: true, selected: true }, { ...cell, filled: true, selected: true }, cell],
    select(0, 2),
)
when(
    'otpinput.cell',
    otpinput('model-value="123"'),
    [{ focused: false }, { focused: false }, { focused: true, caretAfter: true }],
    select(3, 3),
)

const rate = (attributes: string) =>
    `<b-rate :max="3" :model-value="1.5" disabled show-score ${withDefaults(attributes, 'icon="shape"')} />`
oneByOne(
    'rate',
    { disabled: 'disabled', spaced: 'spaced', rtl: 'rtl' },
    (attribute) => `<b-rate show-score ${attribute} />`,
)
for (const name of ['rate', 'rate.half'] as const) {
    when(name, rate('size="is-small" spaced rtl'), { size: 'small', spaced: true, rtl: true })
    when(name, rate(''), { disabled: true, spaced: false, rtl: false })
}
when('rate.item', `<b-rate :max="2" :model-value="1" />`, [
    { disabled: false, filled: true, half: false },
    { disabled: false, filled: false, half: false },
])
const stars = [
    { filled: true, half: false },
    { filled: false, half: true },
    { filled: false, half: false },
]
when('rate.item', rate(''), stars)
when('rate.icon', rate('size="is-small"'), stars)
const lines = { stroke: true, size: 'small' } as const
const shape = { stroke: false, spinning: false }
when('rate.icon', rate('icon="lines" size="is-small"'), [lines, lines, lines])
when('rate.icon', rate(''), [shape, shape, shape])
when('rate.half-icon', rate('icon="lines" size="is-small"'), lines)
when('rate.half-icon', rate(''), shape)

const slider = (attributes: string) =>
    `<b-slider ${withDefaults(attributes, ':model-value="50"')}>
        <b-slider-tick :value="0">A</b-slider-tick><b-slider-tick :value="20">B</b-slider-tick>
    </b-slider>`
const pressThumb = () =>
    $('[role="slider"]').dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
oneByOne(
    'slider',
    { rounded: 'rounded', disabled: 'disabled', biggerFocus: 'bigger-slider-focus' },
    slider,
)
when('slider', slider(color), colored)
when('slider', slider(''), { dragging: false })
when('slider', slider(''), { dragging: true }, pressThumb)
for (const name of ['slider.thumb-box', 'slider.thumb'] as const) {
    when(name, slider(':model-value="[20, 60]" indicator'), [
        { dragged: false, hasIndicator: true },
        { dragged: false, hasIndicator: true },
    ])
    when(
        name,
        slider(':model-value="[20, 60]"'),
        [
            { dragged: true, hasIndicator: false },
            { dragged: false, hasIndicator: false },
        ],
        pressThumb,
    )
}
for (const name of ['slider.tick', 'slider.tick-label'] as const) {
    when(name, slider(''), [{ visible: false }, { visible: true }])
}

/** With an element for each part, apart from the ones that exclude each other. */
const table = (attributes: string, columns = '') => `
    <b-table paginated caption="C" checkable detailed detail-key="id" :opened-detailed="[1]" draggable
        ${withDefaults(attributes, `:data="[{ id: 1, a: 'A' }, { id: 2, a: 'B' }]"`, 'sort-icon="shape"')}>
        ${columns}
        <b-table-column field="a" label="A" sortable searchable subheading="S" v-slot="{ row }">
            {{ row.a }}
        </b-table-column>
        <template #footer>F</template>
    </b-table>`
const column = (attributes: string) =>
    `<b-table-column field="b" label="B" searchable subheading="S" ${attributes}>B</b-table-column>`
const tableLooks = {
    bordered: 'bordered',
    striped: 'striped',
    narrowed: 'narrowed',
    hoverable: 'hoverable',
    cardLayout: 'card-layout',
    scrollable: 'scrollable',
}
const tableStates = { ...tableLooks, sortMultiple: 'sort-multiple' }
oneByOne('table', tableStates, (attribute) => table(`:mobile-cards="false" ${attribute}`))
oneByOne('table.empty-row', tableStates, (attribute) =>
    table(`:data="[]" :mobile-cards="false" ${attribute}`),
)
when('table.empty-row', table(':data="[]" sticky-header'), { stickyHeader: true })
when('table', table('focusable'), { hoverable: true })
when('table', table(':mobile-cards="false"'), { mobileCards: false, stickyHeader: false })
when('table', table('mobile-cards'), { mobileCards: true, stickyHeader: false })
when('table', table('sticky-header'), { stickyHeader: true })
when('table.table', table(''), { empty: false })
when('table.table', table(':data="[]"'), { empty: true })
when('table.caption', table(''), { visible: true })
when('table.caption', table(':show-caption="false"'), { visible: false })

const columns =
    column('numeric') +
    column('centered') +
    column('sticky width="40"') +
    column('header-selectable')
const [plain, ...sides] = [{}, { numeric: true }, { centered: true }, { sticky: true }].map(
    (side) => ({ numeric: false, centered: false, sticky: false, ...side }),
)
for (const name of [
    'table.header-cell',
    'table.header-content',
    'table.subheading-cell',
    'table.subheading-content',
    'table.search-cell',
    'table.search-content',
] as const) {
    when(name, table('', columns), [...sides, plain, plain])
}
when('table.cell', table('', columns), [...sides, plain, plain, ...sides, plain, plain])
for (const name of ['table.header-cell', 'table.header-content'] as const) {
    when(name, table('default-sort="a"', column('') + column('sortable')), [
        { sortable: false, selectable: true, sorted: false },
        { sortable: true, selectable: false, sorted: false },
        { sortable: true, selectable: false, sorted: true },
    ])
    when(name, table('', column('sortable header-selectable')), [
        { sortable: true, selectable: true, sorted: false },
        { sortable: true, selectable: false, sorted: false },
    ])
}
when('table.sort-icon', table('default-sort="a"', column('numeric sortable')), [
    { desc: false, visible: false, numeric: true, stroke: false, spinning: false },
    { desc: false, visible: true, numeric: false },
])
when('table.sort-icon', table(`:default-sort="['a', 'desc']"`), { desc: true, visible: true })
const order = `backend-sorting sort-multiple :sort-multiple-data="[{ field: 'b', order: 'asc' }, { field: 'a', order: 'desc' }]"`
oneByOne('table.multi-sort', tableLooks, (attribute) => table(`${order} ${attribute}`))
when('table.multi-sort', table(`${order} sticky-header`), { stickyHeader: true })
when('table.multi-sort', table(`${order} :mobile-cards="false"`), { mobileCards: false })
when('table.multi-sort-icon', table(order, column('sortable')), [{ desc: false }, { desc: true }])
when('table.checkbox-cell', table('sticky-checkbox'), [
    { sticky: true, header: true },
    { sticky: true, header: false },
    { sticky: true, header: false },
])
when('table.checkbox-cell', table(''), [
    { sticky: false, header: true },
    { sticky: false, header: false },
    { sticky: false, header: false },
])
when(
    'table.row',
    `<b-table v-for="rows in [[{ a: 1 }, { a: 2 }, { a: 3 }, { a: 4 }]]" :data="rows" checkable
        :columns="[{ field: 'a' }]" :selected="rows[1]" :checked-rows="[rows[1], rows[2]]" />`,
    [
        { selected: false, checked: false },
        { selected: true, checked: true },
        { selected: false, checked: true },
        { selected: false, checked: false },
    ],
)
const drag = () => dragRow($('tbody tr[draggable]'))
for (const [name, attribute] of [['', ''], ...Object.entries(tableStates)]) {
    const attributes = `:mobile-cards="false" ${attribute}`
    when('table.drag-table', table(attributes), name ? { [name]: true } : {}, drag)
}
when('table.drag-table', table('sticky-header'), { stickyHeader: true, mobileCards: true }, drag)
when('table.toggle-icon', table(''), [{ open: true }, { open: false }])
for (const name of [
    'table.sort-icon',
    'table.multi-sort-icon',
    'table.mobile-sort-icon',
] as const) {
    const getTemplate = (attributes: string) =>
        table(`${name === 'table.multi-sort-icon' ? order : ''} ${attributes}`)
    when(name, getTemplate('sort-icon="lines" sort-icon-size="is-small"'), {
        stroke: true,
        size: 'small',
    })
    when(name, getTemplate('sort-icon="loading"'), { spinning: true })
    when(name, getTemplate(''), { stroke: false, spinning: false })
}
when('table.toggle-icon', table('detail-icon="lines"'), [
    { open: true, stroke: true, spinning: false },
    { open: false, stroke: true, spinning: false },
])
when('table.toggle-icon', table('detail-icon="loading"'), [
    { stroke: false, spinning: true },
    { stroke: false, spinning: true },
])
for (const name of ['', '-start', '-end', '-item'] as const)
    when(`table.pagination${name}`, table(''), {})
for (const name of ['', '-group', '-control'] as const) {
    when(`table.mobile-sort${name}`, table(order), { sortMultiple: true })
    when(`table.mobile-sort${name}`, table(''), { sortMultiple: false })
}
when('table.mobile-sort-button', table(''), { sortMultiple: false })
when('table.mobile-sort-button', table(order), [{ sortMultiple: true }, { sortMultiple: true }])
when('table.mobile-sort-icon', table('default-sort="a"'), { desc: false })
when('table.mobile-sort-icon', table(`:default-sort="['a', 'desc']"`), { desc: true })

const taginput = (attributes: string) =>
    `<b-taginput :maxtags="2" ${withDefaults(attributes, `:model-value="['a']"`)} />`
oneByOne('taginput', { expanded: 'expanded' }, taginput)
when('taginput', `<b-field type="is-danger is-light">${taginput('size="is-large"')}</b-field>`, {
    type: 'danger',
    tone: 'light',
    size: 'large',
})
when('taginput', taginput(''), { focused: false, hasInput: true })
when('taginput', taginput(`:model-value="['a', 'b']"`), { hasInput: false })
when('taginput', taginput(''), { focused: true }, focus)
const suggesting = (attributes: string) =>
    taginput(`autocomplete :data="['b']" open-on-focus ${attributes}`)
when('taginput.autocomplete', suggesting('size="is-large"'), { controlSize: 'large', open: false })
when('taginput.autocomplete', suggesting(''), { open: true, expanded: false }, focus)
when('taginput.autocomplete', suggesting('dropdown-position="top"'), { position: 'top' })

const upload = (attributes: string) => `<b-upload ${attributes} />`
oneByOne(
    'upload',
    {
        rounded: 'rounded',
        expanded: 'expanded',
        loading: 'loading',
        dragDrop: 'drag-drop',
    },
    upload,
)
when('upload', upload('type="is-info is-light"'), { type: 'info', tone: 'light', hovered: false })
oneByOne(
    'upload.dropzone',
    { rounded: 'rounded', expanded: 'expanded', loading: 'loading' },
    (attribute) => upload(`drag-drop ${attribute}`),
)
when('upload.dropzone', upload('drag-drop type="is-info is-light"'), {
    type: 'info',
    tone: 'light',
})
when('upload.dropzone', upload('drag-drop'), { hovered: false })
when('upload.dropzone', upload('drag-drop'), { hovered: true }, () =>
    $('label > div').dispatchEvent(new MouseEvent('mouseover', { bubbles: true })),
)

const sidesOfCells = ['numeric', 'centered', 'sticky'] as ('numeric' | 'centered' | 'sticky')[]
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
    notices: ['position'],
    'message.icon': ['type', 'tone'],
    'notification.icon': ['type', 'tone'],
    'snackbar.action': ['cancel'],
    'snackbar.button': ['cancel'],
    dropdown: ['inBody'],
    'dropdown.menu': ['inBody'],
    autocomplete: ['inBody'],
    'autocomplete.menu': ['inBody'],
    'autocomplete.header': ['highlighted', 'selectable'],
    'autocomplete.option': ['highlighted'],
    'autocomplete.footer': ['highlighted', 'selectable'],
    'clockpicker.button': ['unit', 'selected'],
    'clockpicker.number': ['selected', 'disabled'],
    'colorpicker.panel': ['horizontal'],
    'datepicker.panel': ['horizontal'],
    'datepicker.navigation-button': ['direction'],
    'datepicker.navigation-icon': ['direction', 'controlSize'],
    'datepicker.week-number': ['clickable'],
    'datepicker.day': [...cellStates, 'otherMonth', 'visible', 'nearbySelectable'],
    'datepicker.month': cellStates,
    'datepicker.event': ['type', 'tone', 'selected'],
    'datetimepicker.item': ['side'],
    'timepicker.select': ['unit', 'timepickerSize'],
    'carousel.progress': ['type', 'tone'],
    'carousel.arrows': ['hoverable'],
    'carousel.arrow': ['direction', 'overlay', 'hoverable'],
    'carousel.pause-label': ['type', 'tone'],
    'carousel.indicator': ['selected'],
    'carousel.indicator-mark': ['selected', 'shape'],
    'carousel-list.slide': ['selected'],
    'carousel-list.arrow': [
        ...(['direction', 'scrolled', 'draggable', 'dragging'] as const),
        ...(['grayscale', 'translucent', 'hoverable'] as const),
    ],
    'navbar.burger': [
        ...(['type', 'tone', 'open', 'transparent', 'fixed'] as const),
        ...(['centered', 'spaced', 'shadow'] as const),
    ],
    'pagination.button': [
        ...(['selected', 'disabled', 'direction', 'size', 'rounded'] as const),
        ...(['simple', 'position', 'hasInput', 'inputPosition'] as const),
    ],
    'pagination.icon': ['direction', 'controlSize'],
    'steps.item': ownOfStep,
    'steps.link': ownOfStep,
    'steps.marker': ownOfStep,
    'steps.details': ownOfStep,
    'steps.title': ownOfStep,
    'steps.content': ['transitioning'],
    'steps.navigation-button': ['direction', 'disabled'],
    'steps.navigation-icon': ['direction', 'controlSize'],
    'tabs.item': ['selected', 'disabled'],
    'tabs.link': ['selected', 'disabled'],
    'tabs.content': ['transitioning'],
    'theme-switcher.icon': ['controlSize', 'variant'],
    tooltip: ['inBody'],
    'tree.toggle-icon': ownOfTreeIcon,
    'tree.icon': ownOfTreeIcon,
    'tree.error-icon': ownOfTreeIcon,
    'dialog.button': ['action', 'dialogSize'],
    'otpinput.cell': ['filled', 'focused', 'selected', 'caretAfter'],
    'rate.item': ['filled', 'half'],
    'rate.icon': ['filled', 'half'],
    'slider.thumb-box': ['dragged', 'hasIndicator'],
    'slider.thumb': ['dragged', 'hasIndicator'],
    'slider.tick': ['visible'],
    'slider.tick-label': ['visible'],
    'table.table': ['empty'],
    'table.caption': ['visible'],
    'table.header-cell': [...sidesOfCells, 'sortable', 'selectable', 'sorted'],
    'table.header-content': [...sidesOfCells, 'sortable', 'selectable', 'sorted'],
    'table.sort-icon': ['desc', 'visible', 'numeric'],
    'table.multi-sort-icon': ['desc'],
    'table.subheading-cell': sidesOfCells,
    'table.subheading-content': sidesOfCells,
    'table.search-cell': sidesOfCells,
    'table.search-content': sidesOfCells,
    'table.checkbox-cell': ['sticky', 'header'],
    'table.row': ['selected', 'checked'],
    'table.toggle-icon': ['open'],
    'table.cell': sidesOfCells,
    'table.mobile-sort-icon': ['desc'],
    'taginput.autocomplete': ['controlSize'],
}

/** Where the other states of a part come from. One case for each of them is enough. */
const sourceOf = (part: CssPartName) => {
    if (/[.-](icon|arrow)$/.test(part) && part !== 'loading.icon') return 'icon'
    if (part === 'message.progress' || part === 'notification.progress') return 'progress'
    // these components don't know the states of the one around them
    if (part.startsWith('breadcrumb.') && part !== 'breadcrumb.list') return 'breadcrumb.item'
    if (part.startsWith('progress.bar')) return 'progress.bar'
    if (/^(colorpicker|datepicker|timepicker).panel$/.test(part)) return 'dropdown.item'
    if (part === 'colorpicker.fields' || part === 'timepicker.fields') return 'field'
    if (part === 'timepicker.select') return 'select'
    if (part === 'dialog.button') return 'button'
    if (part === 'taginput.autocomplete') return 'autocomplete'
    // components of their own in a table
    if (/^table\.(mobile-sort|pagination)/.test(part)) return part.slice(0, 15)
    // a body has only one state
    if (['dropdown.item', 'field.body', 'navbar.item', 'menu'].includes(part)) return part
    if (part === 'menu.label') return 'menu.list'
    if (/^menu.(link|submenu)$/.test(part)) return 'menu.item'
    if (part.startsWith('navbar.dropdown')) return 'navbar.dropdown'
    if (part.startsWith('carousel.indicator')) return 'carousel.indicators'
    if (/^tree.(?!empty)/.test(part)) return 'tree.node'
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
    // a message sets none of these for its icon and its progress
    ...['message', 'notification'].flatMap((name) => [
        `${name}.icon spinning: true`,
        `${name}.progress rounded: true`,
        `${name}.progress size: a text`,
        `${name}.progress hasBars: true`,
    ]),
    // they aren't there then
    'message.close closable: false',
    'notification.close closable: false',
    'progress.native hasBars: true',
    'progress.value hasBars: true',
    'tag.close closable: false',
    'tag.group closable: false',
    'tag.group attached: false',
    'dropdown.trigger inline: true',
    'dropdown.background inline: true',
    'dropdown.background mobileModal: false',
    'clockpicker.header inline: false',
    'clockpicker.title inline: false',
    'colorpicker.value inline: true',
    'datepicker.events hasEvents: false',
    'datepicker.event hasEvents: false',
    // a picker sets no other prop of a component that is a part of it
    ...['colorpicker', 'datepicker', 'timepicker'].flatMap((name) => [
        `${name}.panel custom: false`,
        `${name}.panel disabled: true`,
        `${name}.panel hasLink: true`,
        `${name}.panel paddingless: true`,
        `${name}.panel selected: true`,
    ]),
    'datepicker.navigation-icon size: a text',
    'datepicker.navigation-icon tone: a text',
    'datepicker.navigation-icon spinning: true',
    ...['colorpicker', 'timepicker'].flatMap((name) => [
        `${name}.fields expanded: true`,
        `${name}.fields horizontal: true`,
        `${name}.fields labelPosition: a text`,
        `${name}.fields hasNumberinput: true`,
        `${name}.fields numberinputSize: a text`,
        `${name}.fields numberinputCompact: true`,
    ]),
    'timepicker.select expanded: true',
    'timepicker.select hasIconLeft: true',
    'timepicker.select loading: true',
    'timepicker.select multiple: true',
    'timepicker.select rounded: true',
    'timepicker.select size: a text',
    'timepicker.select type: a text',
    'timepicker.select tone: a text',
    'pagination.input hasInput: false',
    'pagination.info simple: false',
    'pagination.list simple: true',
    'pagination.ellipsis simple: true',
    'sidebar.close fullWidth: false',
    ...['children open: false', 'children expandable: false'].map((line) => `tree.${line}`),
    // these components give their icons no color, and most of them no size
    ...['carousel.arrow', 'carousel-list.arrow', 'pagination.icon', 'steps.navigation-icon']
        .concat('tree.toggle-icon', 'tree.icon')
        .flatMap((name) => [`${name} type: a text`, `${name} tone: a text`]),
    ...['pagination.icon', 'steps.navigation-icon', 'tree.toggle-icon', 'tree.icon'].map(
        (name) => `${name} size: a text`,
    ),
    // an app can't choose these icons, and the switcher has none that loads
    'theme-switcher.icon spinning: true',
    'tree.toggle-icon stroke: true',
    'tree.icon stroke: true',
    'tree.icon spinning: true',
    ...['tone: a text', 'size: a text', 'stroke: true', 'spinning: true'].map(
        (line) => `tree.error-icon ${line}`,
    ),
    // it is checked instead
    'tree.checkbox selected: true',
    // only what people can open fails, and only until they try again
    ...['tree.error', 'tree.error-icon'].flatMap((name) => [
        `${name} disabled: true`,
        `${name} expandable: false`,
        `${name} failed: false`,
        `${name} loading: true`,
    ]),
    // children that are there are loaded
    'tree.children failed: true',
    'tree.children loading: true',
    'dialog.header hasTitle: false',
    'dialog.title hasTitle: false',
    'dialog.icon-box hasIcon: false',
    'rate.half disabled: false',
    'table.multi-sort sortMultiple: false',
    'table.multi-sort-remove sortMultiple: false',
    'upload.dropzone dragDrop: false',
    // icons that have no color, can't load, or have no size
    ...['rate', 'rate.half', 'table.mobile-sort', 'table.multi-sort', 'table.sort', 'table.toggle']
        .map((name) => (name === 'rate' ? 'rate.icon' : `${name}-icon`))
        .flatMap((name) => [`${name} type: a text`, `${name} tone: a text`]),
    'dialog.icon spinning: true',
    'rate.icon spinning: true',
    'rate.half-icon spinning: true',
    'table.toggle-icon size: a text',
    // a dialog doesn't set them on its buttons, and a taginput not on its autocomplete
    ...[
        'active',
        'expanded',
        'focused',
        'hovered',
        'inverted',
        'outlined',
        'rounded',
        'selected',
    ].map((state) => `dialog.button ${state}: true`),
    'dialog.button size: a text',
    'taginput.autocomplete expanded: true',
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

/** What two parts of a component have to be told the same. */
const getShared = ({ state }: Told, ...parts: CssPartName[]) =>
    Object.fromEntries(
        Object.entries(state).filter(
            ([key]) =>
                !parts.some((name) => (ownStates[name] as string[] | undefined)?.includes(key)),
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
                const names = [one.name, other.name] as const
                const shared = getShared(other, ...names)
                expect({ names, ...getShared(one, ...names) }).toEqual({ names, ...shared })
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
        const missing = [...needed].filter((line) => !shown.has(line) && !impossible.includes(line))
        expect(missing).toEqual([])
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
