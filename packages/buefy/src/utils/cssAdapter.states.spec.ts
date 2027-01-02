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
}

/** Where the other states of a part come from. One case for each of them is enough. */
const sourceOf = (part: CssPartName) => {
    if (/[.-]icon$/.test(part) && part !== 'loading.icon') return 'icon'
    if (part === 'message.progress' || part === 'notification.progress') return 'progress'
    // these components don't know the states of the one around them
    if (part.startsWith('breadcrumb.') && part !== 'breadcrumb.list') return 'breadcrumb.item'
    if (part.startsWith('progress.bar')) return 'progress.bar'
    if (part.endsWith('.panel') && part !== 'clockpicker.panel') return 'dropdown.item'
    if (part === 'colorpicker.fields' || part === 'timepicker.fields') return 'field'
    if (part === 'timepicker.select') return 'select'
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
