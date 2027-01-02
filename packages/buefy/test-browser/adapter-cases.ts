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
        value: [`:value="40"`, `:value="50"`, `:value="60"`],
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

add(
    { position: [`position="is-bottom"`], own, closed: [`:model-value="false"`] },
    (attributes) =>
        `<b-collapse ${attributes}><template #trigger>Open</template>Content</b-collapse>`,
)

add(
    {
        icon: [`icon="home"`],
        size,
        own,
        link: [`href="#a"`, `:compat-fallthrough="false"`],
        ...on('model-value', 'expanded', 'disabled'),
    },
    (attributes) =>
        `<b-menu><b-menu-list label="Menu" ${attributes.includes('icon') ? 'icon="home"' : ''}>
            <b-menu-item label="A" ${attributes}><b-menu-item label="B" /></b-menu-item>
        </b-menu-list></b-menu>`,
)
adapterCases.push(
    `<b-menu class="own"><b-menu-list><template #label>Menu</template><b-menu-item><template #label>A</template></b-menu-item></b-menu-list></b-menu>`,
)

const navbarItems = `
    <template #brand><b-navbar-item class="own">Brand</b-navbar-item></template>
    <template #start>
        <b-navbar-item active>A</b-navbar-item>
        <b-navbar-item tag="div" class="own"><b-button>B</b-button></b-navbar-item>
    </template>`
add(
    {
        type: [...type, `:type="{ 'is-info': true }"`],
        own,
        fixed: [`fixed-top`, `fixed-bottom`],
        wrapper: [`wrapper-class="own"`],
        burger: [`:mobile-burger="false"`],
        ...on('transparent', 'model-value', 'centered', 'spaced', 'shadow'),
    },
    (attributes) => `<b-navbar ${attributes}>${navbarItems}</b-navbar>`,
)
add(
    {
        own,
        fallthrough: [`:compat-fallthrough="false"`],
        ...on('hoverable', 'active', 'right', 'arrowless', 'boxed', 'collapsible'),
    },
    (attributes) =>
        `<b-navbar><template #end>
            <b-navbar-dropdown label="More" ${attributes}><b-navbar-item>A</b-navbar-item></b-navbar-dropdown>
        </template></b-navbar>`,
)

const pages = `
    <template #previous="{ page }"><b-pagination-button :page="page" class="own">Back</b-pagination-button></template>
    <template #default="{ page }"><b-pagination-button :page="page" tag="button" /></template>
    <template #next="{ page }"><b-pagination-button :page="page" disabled>On</b-pagination-button></template>`
for (const slots of ['', pages]) {
    add(
        {
            size,
            own,
            order: [`order="is-centered"`, `order="is-right"`],
            inputPosition: [
                `page-input-position="is-input-left"`,
                `page-input-position="is-input-right"`,
            ],
            page: [`:model-value="1"`, `:model-value="10"`],
            ...on('simple', 'rounded', 'page-input'),
        },
        (attributes) =>
            `<b-pagination :total="100" :per-page="10" ${attributes.includes('model') ? '' : ':model-value="5"'} ${attributes}>${slots}</b-pagination>`,
    )
}

add(
    {
        type: [...type, `:type="{ 'is-info': true }"`],
        own,
        position: [`position="absolute"`, `position="static"`],
        mobile: ['reduce', 'hide', 'fullwidth'].map((name) => `mobile="${name}"`),
        delay: [`:delay="100"`],
        ...on('overlay', 'fullheight', 'fullwidth', 'right', 'reduce'),
        ...on('expand-on-hover', 'expand-on-hover-fixed'),
    },
    (attributes) => `<b-sidebar model-value ${attributes}>Content</b-sidebar>`,
)

add(
    {
        type: ['is-boxed', 'is-toggle', 'is-toggle-rounded'].map((name) => `type="${name}"`),
        size,
        own,
        position: [`position="is-centered"`, `position="is-right"`],
        destroy: [`destroy-on-hide`, `:animated="false"`],
        ...on('expanded', 'vertical', 'multiline'),
    },
    (attributes) =>
        `<b-tabs ${attributes}>
            <b-tab-item label="A" icon="home" header-class="own">A</b-tab-item>
            <b-tab-item disabled class="own"><template #header>B</template>B</b-tab-item>
            <b-tab-item label="C" :visible="false">C</b-tab-item>
        </b-tabs>`,
)
add(
    {
        type,
        size,
        own,
        position: [`position="is-right"`],
        label: [`label-position="right"`, `label-position="left"`],
        mobile: [`mobile-mode="compact"`, `:mobile-mode="null"`],
        plain: [`:rounded="false"`, `:animated="false"`],
        navigation: [`:has-navigation="false"`],
        ...on('vertical'),
    },
    (attributes) =>
        `<b-steps :model-value="1" ${attributes}>
            <b-step-item label="A" step="1" type="is-success" header-class="own">A</b-step-item>
            <b-step-item label="B" icon="home" clickable>B</b-step-item>
            <b-step-item label="C" class="own">C</b-step-item>
        </b-steps>`,
)

const arrows = {
    arrow: [`:arrow="false"`, `:arrow-hover="false"`],
    iconSize: [`icon-size="is-large"`],
}
add(
    {
        ...arrows,
        own,
        position: [`indicator-position="is-top"`],
        style: [`indicator-style="is-boxes"`, `indicator-style="is-lines"`],
        custom: [`indicator-custom`, `indicator-custom indicator-custom-size="is-medium"`],
        inside: [`:indicator-inside="false"`, `:indicator="false"`],
        progress: [`progress`, `progress progress-type="is-danger"`],
        animated: [`animated="fade"`],
        ...on('overlay', 'indicator-background'),
    },
    (attributes) =>
        `<b-carousel :autoplay="false" ${attributes}>
            <b-carousel-item class="own">A</b-carousel-item><b-carousel-item>B</b-carousel-item>
        </b-carousel>`,
)
adapterCases.push(
    ...['', 'pause-info-type="is-danger is-light"'].map(
        (attributes) =>
            `<b-carousel ${attributes}><b-carousel-item>A</b-carousel-item><b-carousel-item>B</b-carousel-item></b-carousel>`,
    ),
)
add(
    {
        ...arrows,
        own,
        value: [`:model-value="1"`],
        drag: [`:has-drag="false"`],
        ...on('has-grayscale', 'has-opacity', 'as-indicator', 'repeat'),
    },
    (attributes) =>
        `<b-carousel-list :items-to-show="1" :data="[{}, {}, {}]" ${attributes}><template #item>A</template></b-carousel-list>`,
)

for (const slots of ['', '<template #icon>I</template>', '<template #default>A</template>']) {
    add(
        {
            variant: ['toggle', 'swap', 'buttons', 'radio', 'dropdown'].map(
                (name) => `variant="${name}"`,
            ),
            type,
            size,
            own,
            ...on('disabled'),
        },
        (attributes) => `<b-theme-switcher ${attributes}>${slots}</b-theme-switcher>`,
    )
}

add(
    {
        type,
        size,
        own,
        position: ['is-top', 'is-bottom', 'is-left', 'is-right'].map(
            (name) => `position="${name}"`,
        ),
        content: [`content-class="own"`],
        ...on('always', 'square', 'dashed', 'multilined', 'append-to-body'),
    },
    // a copy in the body accepts only one name as the type
    (attributes) =>
        `<b-tooltip label="Help" ${attributes.replace(/ is-light(?=.*append)/, '')}>Text</b-tooltip>`,
)

const nodes = `[{ id: 1, label: 'A', children: [{ id: 2, label: 'B' }] }, { id: 3, label: 'C', disabled: true }]`
add(
    {
        size,
        own,
        mode: [
            `selection-mode="single" :selected="1"`,
            `selection-mode="multiple" :selected="[1]"`,
            `selection-mode="checkbox" :checked-keys="[2]"`,
        ],
        icon: [`lazy :load="() => ({ then() {} })"`],
        ...on('default-expand-all'),
    },
    (attributes) => `<b-tree :data="${nodes}" ${attributes} />`,
)
adapterCases.push(
    `<b-tree :data="[]" class="own" />`,
    `<b-tree :data="${nodes}"><template #icon>I</template><template #default>A</template></b-tree>`,
    `<b-tree :data="[{ id: 1, label: 'A' }]" lazy :load="() => { throw Error('No') }" />`,
)

add(
    {
        type: ['type="is-danger"', 'type="is-info is-light"'],
        size,
        title: [`title="Title"`],
        custom: [`custom-class="own"`, `custom-content-class="own"`],
        container: [`container="body"`],
        icon: [`has-icon`, `has-icon icon="home"`],
        own,
        cancel: [`:can-cancel="false"`],
        input: [`has-input`, `has-input :input-attrs="{ value: 'a', class: 'own' }"`],
    },
    (attributes) => `<b-dialog model-value message="Sure?" ${attributes} />`,
)
adapterCases.push(`<b-dialog model-value title="Title"><b>Own</b> content</b-dialog>`)

add(
    {
        size,
        own,
        value: [`model-value="12"`, `model-value="1234"`],
        fallthrough: [`:compat-fallthrough="false"`],
        ...on('expanded', 'loading', 'rounded', 'disabled', 'readonly'),
    },
    (attributes) => `<b-otpinput :length="4" ${attributes} />`,
)
adapterCases.push(inField('<b-otpinput />'), inField('<b-otpinput disabled expanded />'))

add(
    {
        size,
        own,
        value: [`:model-value="3"`, `:model-value="2.5"`],
        text: [`show-score`, `show-text :texts="['A', 'B', 'C']"`, `custom-text="Votes"`],
        ...on('disabled', 'spaced', 'rtl'),
    },
    (attributes) => `<b-rate ${attributes} />`,
)

add(
    {
        type: ['type="is-danger"', 'type="is-info is-light"'],
        size,
        own,
        value: [`:model-value="40"`, `:model-value="[20, 60]"`],
        tooltip: [`:tooltip="false"`, `tooltip-always tooltip-type="is-info"`],
        ...on('ticks', 'rounded', 'disabled', 'bigger-slider-focus', 'indicator'),
    },
    (attributes) =>
        `<b-slider :step="20" ${attributes}>
            <b-slider-tick :value="0">Min</b-slider-tick><b-slider-tick :value="40" class="own" />
        </b-slider>`,
)

const people = `[{ id: 1, name: 'Ada', age: 36 }, { id: 2, name: 'Alan', age: 41 }]`
/** What a column can have, each in one of them. */
const columnProps = [
    `sortable searchable header-class="own" cell-class="own"`,
    `numeric sortable sticky width="60"`,
    `centered searchable subheading="Sub"`,
    `numeric searchable subheading="Sub" sortable header-selectable`,
    `numeric centered sortable sticky :th-attrs="() => ({ class: 'own' })"`,
    `sticky :td-attrs="() => ({ class: 'own', style: { color: 'red' } })"`,
]
const columnTags = columnProps
    .map(
        (props, index) =>
            `<b-table-column field="${index % 2 ? 'age' : 'name'}" label="C${index}" ${props} v-slot="{ row }">{{ row.name }}</b-table-column>`,
    )
    .join('')
add(
    {
        own,
        style: [`bordered striped narrowed`, `hoverable card-layout`, `focusable`],
        sort: [
            `default-sort="name"`,
            `:default-sort="['age', 'desc']"`,
            `backend-sorting sort-multiple :sort-multiple-data="[{ field: 'name', order: 'desc' }, { field: 'age', order: 'asc' }]"`,
            `sort-multiple default-sort="name"`,
        ],
        check: [
            `checkable`,
            `checkable sticky-checkbox :checked-rows="[people[0]]"`,
            `checkable checkbox-position="right"`,
        ],
        details: [`detailed detail-key="id" :opened-detailed="[1]"`],
        caption: [`caption="People"`, `caption="People" :show-caption="false"`],
        pages: [
            `paginated per-page="1"`,
            `paginated pagination-position="both" pagination-size="is-small" pagination-rounded`,
        ],
        selected: [`:selected="people[1]" :row-class="() => 'own'"`],
        header: [`sticky-header height="100"`, `:show-header="false"`],
        ...on('loading', 'scrollable', 'draggable'),
        phone: [`:mobile-cards="false"`],
    },
    (attributes) =>
        `<b-table v-for="people in [${people}]" :data="people" ${attributes}>
            ${columnTags}<template #detail="{ row }"><p>{{ row.name }}</p></template>
            <template #footer>Footer</template><template #bottom-left>Left</template>
        </b-table>`,
)
adapterCases.push(
    `<b-table :data="[]" hoverable><b-table-column label="A" /><template #empty>Nothing</template></b-table>`,
    `<b-table :data="${people}" :columns="[{ field: 'name' }]" detailed detail-key="id"
        :opened-detailed="[1]" custom-detail-row>
        <template #detail="{ row }"><tr><td colspan="2">{{ row.age }}</td></tr></template>
    </b-table>`,
    `<b-table :data="[]" :columns="[{ field: 'a' }]"><template #footer><td>A</td><td>B</td></template></b-table>`,
    `<b-table :data="${people}" :columns="[
        { field: 'name', label: 'Name', cellClass: 'own', headerClass: 'own', sortable: true, sticky: true },
        { field: 'age', label: 'Age', numeric: true, subheading: 40, searchable: true },
    ]" checkable sticky-checkbox mobile-sort-placeholder="Sort" />`,
)

const tags = `:model-value="['One', 'Two']"`
add(
    {
        ...control,
        type,
        tags: [tags, `${tags} :maxtags="2"`, `${tags} :maxtags="5" maxlength="9"`],
        autocomplete: [`autocomplete :data="['a', 'b']" open-on-focus`],
        counter: [`:has-counter="false"`],
        fallthrough: [`:compat-fallthrough="false"`],
        ...on('attached', 'disabled', 'append-to-body', 'ellipsis'),
    },
    (attributes) => `<b-taginput ${attributes} />`,
)
adapterCases.push(
    inField('<b-taginput />'),
    inField(`<b-taginput ${tags} :maxtags="2" icon="home" size="is-large" />`),
)

add(
    {
        type,
        own,
        fallthrough: [`:compat-fallthrough="false"`],
        ...on('expanded', 'rounded', 'loading', 'disabled', 'drag-drop', 'multiple'),
    },
    (attributes) => `<b-upload ${attributes}><span>Drop</span></b-upload>`,
)
