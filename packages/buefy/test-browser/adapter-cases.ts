/**
 * Templates of the components that ask the `cssAdapter` option for their classes, with the props
 * and slots that change these.
 *
 * @remarks
 * `own` is a class of the app. `cssAdapter.parts.spec.ts` checks that it is still there.
 */
export const adapterCases: string[] = []

type Props = Record<string, string[]>

const on = (...names: string[]): Props =>
    Object.fromEntries(names.map((name) => [name, [`:${name}="true"`]]))

/** Each prop alone, each two of them together, and all at once. */
const combine = (props: Props, withPairs: boolean) => {
    const names = Object.keys(props)
    const sets = [names]
    names.forEach((a, index) => {
        sets.push([a])
        if (withPairs) names.slice(index + 1).forEach((b) => sets.push([a, b]))
    })
    return [
        '',
        ...sets.flatMap((set) => {
            const count = Math.max(...set.map((name) => props[name].length))
            return Array.from({ length: count }, (_, i) =>
                set.map((name) => props[name][i % props[name].length]).join(' '),
            )
        }),
    ]
}

const add = (props: Props, getTemplate: (attributes: string) => string) =>
    adapterCases.push(...combine(props, true).map(getTemplate))

/** Without the pairs, which take too long with the many elements of a picker. */
const addPicker = (props: Props, getTemplate: (attributes: string) => string) =>
    adapterCases.push(...combine(props, false).map(getTemplate))

const type = [`type="is-primary"`, `type="is-danger is-light"`]
const size = ['is-small', 'is-medium', 'is-large'].map((name) => `size="${name}"`)
const own = [`class="own"`]
/** What the components for a text or a choice have in common. */
const control = { size, own, icon: [`icon="home"`], ...on('expanded', 'loading', 'rounded') }
const inField = (template: string) =>
    `<b-field type="is-danger" message="Wrong">${template}</b-field>`

add(
    {
        type: [...type, `:type="{ 'is-info': true }"`],
        size,
        own,
        icons: [`icon-left="home" icon-right="home"`],
        tag: [`tag="a"`, `disabled`],
        ...on('rounded', 'loading', 'outlined', 'expanded', 'inverted'),
        ...on('focused', 'active', 'hovered', 'selected'),
    },
    (attributes) => `<b-button ${attributes}>Save</b-button>`,
)
add(
    {
        type: [...type, `:type="{ 'is-info': true }"`],
        size,
        own,
        icon: [`alias="menuDown"`, `meaning="loading"`, `custom-class="own"`],
    },
    (attributes) => `<b-icon icon="home" ${attributes} />`,
)

const fieldProps: Props = {
    label: [`label="Name"`],
    position: [`position="is-centered"`, `position="is-right"`],
    labelPosition: [`label-position="inside"`, `label-position="on-border"`],
    type,
    message: [`message="Wrong"`, `:message="['One', 'Two']"`, `:message="{ Three: true }"`],
    customClass: [`custom-class="own"`],
    own,
    addons: [`:addons="false"`],
    ...on('grouped', 'group-multiline', 'expanded', 'horizontal'),
}
add(
    fieldProps,
    (attributes) => `<b-field ${attributes}><b-input /><b-button>Go</b-button></b-field>`,
)
add(
    fieldProps,
    (attributes) => `<b-field ${attributes}><b-numberinput size="is-small" /></b-field>`,
)
adapterCases.push(
    `<b-field horizontal><template #label>Name</template><template #message>Wrong</template><b-select /></b-field>`,
    `<b-field><template #label>Name</template><template #message>Wrong</template><b-select /></b-field>`,
    ...['is-small', 'is-medium', 'is-large'].flatMap((name) => [
        `<b-field label="Name" label-position="on-border"><b-numberinput size="${name}" /></b-field>`,
        `<b-field label="Name" label-position="on-border"><b-numberinput size="${name}" controls-position="compact" /></b-field>`,
    ]),
)

for (const wrap of [(template: string) => template, inField]) {
    add(
        {
            ...control,
            kind: [`type="textarea"`, `type="password" password-reveal`, `type="number"`],
            maxlength: [`maxlength="5"`],
            iconRight: [
                `icon-right="home"`,
                `icon-right="home" icon-right-clickable icon-right-type="is-info"`,
            ],
            customClass: [`custom-class="own"`],
            ...on('lazy', 'icon-clickable'),
            fallthrough: [`:compat-fallthrough="false"`],
        },
        (attributes) => wrap(`<b-input model-value="a" ${attributes} />`),
    )
    add({ ...control, ...on('multiple'), value: [`model-value="a"`] }, (attributes) =>
        wrap(`<b-select ${attributes}><option value="a">A</option></b-select>`),
    )
}

const checked = { type, size, own, ...on('disabled') }
add(
    { ...checked, value: [`:model-value="true"`], ...on('indeterminate') },
    (attributes) => `<b-checkbox ${attributes}>A</b-checkbox>`,
)
add(
    { ...checked, value: [`model-value="a"`] },
    (attributes) => `<b-radio native-value="a" ${attributes}>A</b-radio>`,
)
add(
    {
        ...checked,
        value: [`:model-value="true"`],
        passiveType: [`passive-type="is-danger"`],
        ...on('rounded', 'outlined', 'left-label'),
    },
    (attributes) => `<b-switch ${attributes}>A</b-switch>`,
)
add(
    { ...checked, value: [`:model-value="['a']"`], ...on('expanded') },
    (attributes) => `<b-checkbox-button native-value="a" ${attributes}>A</b-checkbox-button>`,
)
add(
    { ...checked, value: [`model-value="a"`], ...on('expanded') },
    (attributes) => `<b-radio-button native-value="a" ${attributes}>A</b-radio-button>`,
)
add(
    {
        ...control,
        type,
        alignment: [`controls-alignment="left"`, `controls-alignment="right"`],
        position: [`controls-position="compact"`],
        limit: [`:model-value="3" max="3"`],
        ...on('disabled', 'controls-rounded'),
    },
    (attributes) => `<b-numberinput ${attributes} />`,
)

const items = `
    <b-dropdown-item value="a">A</b-dropdown-item>
    <b-dropdown-item value="b" disabled paddingless class="own">B</b-dropdown-item>
    <b-dropdown-item separator />
    <b-dropdown-item custom>Custom</b-dropdown-item>
    <b-dropdown-item has-link><a href="#a">Link</a></b-dropdown-item>
    <b-dropdown-item has-link disabled paddingless><a href="#b">Link</a></b-dropdown-item>`
add(
    {
        value: [`model-value="a"`, `:model-value="['a']" multiple`],
        position: ['top-right', 'top-left', 'bottom-left', 'auto-right'].map(
            (name) => `position="is-${name}"`,
        ),
        triggers: [`:triggers="['hover']"`],
        role: [`aria-role="menu"`, `aria-role="listbox"`],
        modal: [`:mobile-modal="false"`],
        own,
        ...on('disabled', 'inline', 'scrollable', 'expanded', 'append-to-body'),
    },
    (attributes) =>
        `<b-dropdown ${attributes}><template #trigger><b-button>Open</b-button></template>${items}</b-dropdown>`,
)

const slots = ['header', 'footer', 'empty']
    .map((name) => `<template #${name}>${name}</template>`)
    .join('')
add(
    {
        ...control,
        group: [
            `:data="[{ group: 'G', items: ['a', 'b'] }]" group-field="group" group-options="items"`,
        ],
        empty: [`:data="[]"`],
        position: [`dropdown-position="top"`, `dropdown-position="bottom"`],
        clearable: [`clearable model-value="a"`],
        ...on('append-to-body', 'selectable-header', 'selectable-footer'),
    },
    (attributes) => {
        const data = attributes.includes(':data') ? '' : `:data="['a', 'b']"`
        // an attribute can only be there once
        const unique = attributes.replace(/(:data="\[\{.*?\}\]".*?):data="\[\]"/, '$1')
        return `<b-autocomplete open-on-focus ${data} ${unique}>${slots}</b-autocomplete>`
    },
)

add(
    {
        custom: [`custom-class="own"`, `custom-content-class="own"`],
        own,
        cancel: [`:can-cancel="false"`, `:can-cancel="['x']"`],
        ...on('full-screen', 'has-modal-card'),
    },
    (attributes) => `<b-modal model-value ${attributes}><p>Text</p></b-modal>`,
)

// Snackbar and Toast aren't here, because a server doesn't render them. The specs open them.
add(
    {
        type,
        size,
        own,
        position: ['top-left', 'bottom-right', 'bottom-left'].map(
            (name) => `position="is-${name}"`,
        ),
        ...on('rounded', 'dot'),
    },
    (attributes) => `<b-badge value="3" ${attributes}>Inbox</b-badge>`,
)
add(
    {
        align: [`align="is-centered"`, `align="is-right"`],
        separator: ['arrow', 'bullet', 'dot', 'succeeds'].map(
            (name) => `separator="has-${name}-separator"`,
        ),
        size,
        own,
    },
    (attributes) =>
        `<b-breadcrumb ${attributes}>
            <b-breadcrumb-item href="#a" class="own">A</b-breadcrumb-item>
            <b-breadcrumb-item tag="span" active :compat-fallthrough="false" class="own">B</b-breadcrumb-item>
        </b-breadcrumb>`,
)
add(
    {
        ratio: ['16by9', '2by1', '7by3', 'none'].map((name) => `ratio="${name}"`),
        responsive: [`:responsive="false"`],
        placeholder: [`placeholder="/b.png"`],
        caption: [`caption-first`],
        customClass: [`custom-class="own"`],
        own,
        ...on('rounded'),
    },
    (attributes) =>
        `<b-image src="/a.png" alt="A" :lazy="false" ${attributes}><template #caption>A</template></b-image>`,
)
add(
    { own, page: [`:is-full-page="false"`], ...on('can-cancel') },
    (attributes) => `<b-loading model-value ${attributes} />`,
)
const notice: Props = {
    type: [`type="is-danger"`, `type="is-info is-light"`, `type="is-dark"`],
    size,
    own,
    icon: [`has-icon`, `has-icon icon="home" icon-size="is-small"`],
    closable: [`:closable="false"`],
    message: [`message="Text"`],
    ...on('progress-bar'),
}
for (const slot of ['', 'Text']) {
    add(
        { ...notice, title: [`title="Title"`] },
        (attributes) => `<b-message ${attributes}>${slot}</b-message>`,
    )
    add(
        { ...notice, position: [`position="is-top-right"`, `position="is-bottom"`] },
        (attributes) => `<b-notification ${attributes}>${slot}</b-notification>`,
    )
}
adapterCases.push(`<b-message><template #header>Title</template>Text</b-message>`)
add(
    {
        type: [...type, `:type="{ 'is-info': true }"`],
        size,
        own,
        value: [`:value="40"`, `:value="60"`],
        squared: [`:rounded="false"`],
        name: [`aria-label="Files"`],
        bars: [`has-bars`],
        ...on('show-value'),
    },
    (attributes) =>
        attributes.includes('has-bars')
            ? `<b-progress ${attributes.replace('has-bars', '')}><template #bar>
                <b-progress-bar :value="20" class="own" />
                <b-progress-bar :value="30" type="is-info is-light" show-value />
            </template></b-progress>`
            : `<b-progress ${attributes} />`,
)
add(
    {
        size,
        own,
        position: [`position="is-centered"`, `position="is-right"`],
        circle: [`circle width="20" height="20"`],
        still: [`:animated="false"`],
        square: [`:rounded="false"`],
    },
    (attributes) => `<b-skeleton :count="2" ${attributes} />`,
)
add(
    {
        type: [...type, `:type="{ 'is-info': true }"`],
        size,
        own,
        icon: [`icon="home" icon-type="is-info"`],
        closeType: [`close-type="is-danger"`, `close-type="is-danger is-dark"`],
        closeIcon: [`close-icon="home" close-icon-type="is-info"`],
        ...on('attached', 'closable', 'rounded', 'disabled', 'ellipsis'),
    },
    (attributes) => `<b-tag ${attributes}>A</b-tag>`,
)
add(
    { own, ...on('attached') },
    (attributes) => `<b-taglist ${attributes}><b-tag>A</b-tag><b-tag>B</b-tag></b-taglist>`,
)

const day = (date: number, month = 8) => `new Date(2026, ${month}, ${date}, 10, 30)`
/** What the pickers have in common. */
const pickerProps: Props = {
    size,
    own,
    icon: [`icon="home"`],
    trigger: [`append-to-body`, `expanded`],
    ...on('inline', 'disabled'),
}
const slot = '<p class="own">Slot</p>'

// a fixed day is today, in the month that all of them show
const calendar = `:date-creator="() => ${day(10)}" :focused-date="${day(1)}"`
for (const type of ['', `type="month"`]) {
    const events = `[${day(16)}, { date: ${day(17)}, type: 'is-info is-light' }]`
    addPicker(
        {
            ...pickerProps,
            value: [
                `:model-value="${day(16)}"`,
                `:model-value="[${day(14)}, ${day(18)}]" range`,
                `:model-value="[${day(1, 2)}, ${day(18)}]" range`,
                `:model-value="[${day(14)}, ${day(20)}]" multiple`,
            ],
            events: [`:events="${events}"`, `:events="${events}" indicators="bars"`],
            limits: [
                `:min-date="${day(12)}" :max-date="${day(25)}"`,
                `:min-date="${day(1, 7)}" :unselectable-days-of-week="[3]"`,
            ],
            days: [
                `nearby-month-days`,
                `nearby-month-days nearby-selectable-month-days`,
                `:nearby-month-days="false"`,
                `:nearby-month-days="false" nearby-selectable-month-days`,
            ],
            week: [`show-week-number`, `show-week-number week-number-clickable`],
            ...on('horizontal-time-picker'),
        },
        (attributes) => `<b-datepicker ${calendar} ${type} ${attributes}>${slot}</b-datepicker>`,
    )
}
addPicker(
    {
        ...pickerProps,
        value: [`:model-value="${day(16)}"`],
        time: [`:timepicker="{ enableSeconds: true, hourFormat: '12' }"`],
        ...on('horizontal-time-picker'),
    },
    (attributes) =>
        `<b-datetimepicker ${calendar} ${attributes}>
            <template #left>${slot}</template><template #right>${slot}</template>
        </b-datetimepicker>`,
)
addPicker(
    {
        ...pickerProps,
        value: [`:model-value="${day(16)}"`],
        format: [`hour-format="12"`, `hour-format="24"`],
        ...on('enable-seconds'),
    },
    (attributes) => `<b-timepicker ${attributes}>${slot}</b-timepicker>`,
)
addPicker(
    {
        ...pickerProps,
        type,
        value: [`:model-value="${day(16)}"`],
        format: [`hour-format="12"`, `hour-format="24"`],
        limit: [`:min-time="${day(16)}"`],
    },
    (attributes) => `<b-clockpicker ${attributes}>${slot}</b-clockpicker>`,
)
addPicker(
    {
        ...pickerProps,
        value: [`model-value="#ff8800"`],
        shape: [`representation="square"`],
        ...on('alpha', 'horizontal-color-picker', 'loading'),
    },
    (attributes) =>
        `<b-colorpicker ${attributes}><template #header>${slot}</template></b-colorpicker>`,
)
