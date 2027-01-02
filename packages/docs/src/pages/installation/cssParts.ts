import type { CssPartName, CssPartStates } from 'buefy'

/** The parts that stand for all states of their component. */
type Shared =
    | 'button'
    | 'icon'
    | 'field'
    | 'input'
    | 'select'
    | 'checkbox'
    | 'radio'
    | 'switch'
    | 'checkbox-button'
    | 'radio-button'
    | 'numberinput'
    | 'dropdown.content'
    | 'dropdown.item'
    | 'autocomplete.content'
    | 'modal'

/** What a state means. Empty if its name says it: it is then `true` or `false`. */
type Texts<Name extends CssPartName> = Record<keyof CssPartStates[Name], string>

const color = {
    type: 'Such as <code>primary</code>',
    tone: '<code>light</code>, <code>dark</code>',
}
const size = '<code>small</code>, <code>normal</code>, <code>medium</code>, <code>large</code>'

/** TypeScript reports a state that is missing here. */
const states: { [Name in Shared]: Texts<Name> } = {
    button: {
        ...color,
        size,
        rounded: '',
        loading: '',
        outlined: '',
        expanded: '',
        inverted: '',
        focused: '',
        active: '',
        hovered: '',
        selected: '',
    },
    icon: {
        ...color,
        size,
        stroke: 'The icon is drawn with lines, so don’t fill it',
        spinning: 'It shows that something is loading, so let it turn',
    },
    field: {
        horizontal: '',
        expanded: '',
        labelPosition: '<code>inside</code>, <code>on-border</code>, or nothing for above',
        hasNumberinput: 'A number input is right inside',
        numberinputSize: 'The size of that number input',
        numberinputCompact: 'The buttons of that number input are attached to it',
    },
    input: {
        ...color,
        size,
        rounded: '',
        multiline: 'It is a <code>textarea</code>',
        expanded: '',
        loading: '',
        hasIconLeft: '',
        hasIconRight: 'Also for the icon of the status, and while it is loading',
        hasMessage: 'The field around it shows a message',
    },
    select: {
        ...color,
        size,
        expanded: '',
        loading: '',
        multiple: '',
        rounded: '',
        empty: 'Nothing is selected',
        hasIconLeft: '',
    },
    checkbox: { ...color, size, checked: '', indeterminate: '' },
    radio: { ...color, size, checked: 'Follows <code>v-model</code>' },
    switch: {
        ...color,
        passiveType: 'The color while it is off',
        passiveTone: 'The second name of <code>passiveType</code>, like <code>tone</code>',
        size,
        rounded: '',
        outlined: '',
        leftLabel: 'The label is on the left',
        checked: '',
        pressed: '',
    },
    'checkbox-button': { ...color, size, expanded: '', focused: '', checked: '' },
    'radio-button': { ...color, size, expanded: '', focused: '', checked: '' },
    numberinput: {
        ...color,
        size,
        rounded: 'The buttons are round',
        expanded: '',
        compact: 'The buttons are attached to the input',
    },
    'dropdown.content': {
        open: 'The menu is open, or <code>inline</code>',
        disabled: '',
        expanded: '',
        hoverable: '',
        touchEnabled: 'A tap or a key opened a menu that is <code>hoverable</code>',
        inline: '',
        mobileModal: 'Opens as a modal on phones. Also <code>true</code> on a wide screen',
        scrollable: '',
        position:
            '<code>top-right</code>, <code>top-left</code>, <code>bottom-left</code>, <code>bottom-right</code>',
    },
    'dropdown.item': {
        selected: '',
        disabled: '',
        paddingless: '',
        custom: 'Not something to choose, but for example a search field',
        hasLink: 'A link inside gets the focus',
    },
    'autocomplete.content': {
        open: 'The list is there',
        expanded: '',
        position: '<code>top</code>, <code>bottom</code>',
    },
    modal: {
        fullScreen: '',
        inContainer: 'It covers an element, and not the page',
        hasCard: 'The app puts a card inside',
    },
}

const inBody = 'With <code>append-to-body</code>: it is in the body'
const controlSize = 'The size of the control. <code>size</code> is the one of the icon'
const highlighted = 'Reached with the arrow keys or the pointer'
const label = 'The text next to it'
const native = 'The native input'
const button = 'The button, which is a <code>label</code>'
const around = 'Around the button'

/** TypeScript reports a part that is missing here. */
const parts: {
    [Name in CssPartName]: [
        from: Shared | undefined,
        what: string,
        /** The states that only this part has. */
        own?: Partial<Texts<Name>>,
    ]
} = {
    button: ['button', 'The whole button'],
    icon: ['icon', 'The box around an icon'],
    field: ['field', 'The whole field'],
    'field.label-column': [
        'field',
        'The column with the label, if the field is horizontal',
        { size: 'Lines the label up with its control' },
    ],
    'field.label': ['field', 'The label'],
    'field.body': [undefined, 'Around the controls', { horizontal: '' }],
    'field.group': [
        'field',
        'Around several controls, inside of the body',
        {
            grouped: 'With a gap between the controls',
            addons: 'The controls are attached to each other',
            wrap: 'They go on in the next line',
            position: '<code>centered</code>, <code>right</code>',
        },
    ],
    'field.message': ['field', 'The message below', color],
    'input.control': ['input', 'Around the input and its icons'],
    input: ['input', 'The native <code>input</code> or <code>textarea</code>'],
    'input.icon': [
        'icon',
        'An icon in the input',
        { side: '<code>left</code>, <code>right</code>', clickable: '', controlSize },
    ],
    'input.counter': ['input', 'How many characters are used', { visible: '' }],
    'select.control': ['select', 'Around everything'],
    'select.box': ['select', 'Right around the <code>select</code>, for example for the arrow'],
    select: ['select', 'The native <code>select</code>'],
    'select.icon': ['icon', 'The icon in the select', { side: '<code>left</code>', controlSize }],
    checkbox: ['checkbox', 'The <code>label</code> around everything'],
    'checkbox.input': ['checkbox', native],
    'checkbox.check': ['checkbox', 'The box that people see'],
    'checkbox.label': ['checkbox', label],
    radio: ['radio', 'The <code>label</code> around everything'],
    'radio.input': ['radio', native],
    'radio.check': ['radio', 'The circle that people see'],
    'radio.label': ['radio', label],
    switch: ['switch', 'The <code>label</code> around everything'],
    'switch.input': ['switch', native],
    'switch.check': ['switch', 'The switch that people see'],
    'switch.label': ['switch', label],
    'checkbox-button.control': ['checkbox-button', around],
    'checkbox-button': ['checkbox-button', button],
    'checkbox-button.input': ['checkbox-button', native],
    'radio-button.control': ['radio-button', around],
    'radio-button': ['radio-button', button],
    'radio-button.input': ['radio-button', native],
    numberinput: ['numberinput', 'Around the input and its buttons'],
    'numberinput.control': [
        'numberinput',
        'Around a button',
        { operation: '<code>plus</code>, <code>minus</code>' },
    ],
    'numberinput.button': [
        'numberinput',
        'A button',
        { operation: '<code>plus</code>, <code>minus</code>', disabled: 'Also at the limit' },
    ],
    dropdown: ['dropdown.content', 'The whole dropdown', { inBody }],
    'dropdown.trigger': ['dropdown.content', 'Around the trigger'],
    'dropdown.background': ['dropdown.content', 'Covers the page behind the menu, on phones'],
    'dropdown.menu': ['dropdown.content', 'What opens', { inBody }],
    'dropdown.content': ['dropdown.content', 'The box with the items'],
    'dropdown.item': ['dropdown.item', 'An item'],
    'dropdown.divider': [undefined, 'A line between items'],
    autocomplete: ['autocomplete.content', 'The whole autocomplete', { inBody }],
    'autocomplete.menu': ['autocomplete.content', 'What opens', { inBody }],
    'autocomplete.content': ['autocomplete.content', 'The box that scrolls'],
    'autocomplete.header': [
        'autocomplete.content',
        'The <code>header</code> slot',
        { highlighted, selectable: '' },
    ],
    'autocomplete.group': ['autocomplete.content', 'Around the name of a group'],
    'autocomplete.group-label': ['autocomplete.content', 'The name of a group'],
    'autocomplete.option': ['autocomplete.content', 'An option', { highlighted }],
    'autocomplete.empty': ['autocomplete.content', 'What shows if nothing is found'],
    'autocomplete.footer': [
        'autocomplete.content',
        'The <code>footer</code> slot',
        { highlighted, selectable: '' },
    ],
    modal: ['modal', 'The whole modal'],
    'modal.background': ['modal', 'Covers what is behind it'],
    'modal.content': ['modal', 'The box with the content'],
    'modal.close': ['modal', 'The close button'],
}

const toList = (texts: object) => Object.entries(texts) as [name: string, text: string][]

export const partRows = Object.entries(parts).map(([name, [from, what, own = {}]]) => ({
    name,
    what,
    from,
    own: toList(own),
}))

export const stateRows = Object.entries(states).map(([name, texts]) => ({
    name,
    /** The parts that get these states. */
    parts: partRows.filter(({ from }) => from === name).map((part) => part.name),
    states: toList(texts),
}))
