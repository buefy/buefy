import { normalizeClass } from 'vue'

import type BAutocomplete from '../components/autocomplete/Autocomplete.vue'
import type BButton from '../components/button/Button.vue'
import type BCheckbox from '../components/checkbox/Checkbox.vue'
import type BCheckboxButton from '../components/checkbox/CheckboxButton.vue'
import type BDropdown from '../components/dropdown/Dropdown.vue'
import type BDropdownItem from '../components/dropdown/DropdownItem.vue'
import type BField from '../components/field/Field.vue'
import type BFieldBody from '../components/field/FieldBody.vue'
import type BIcon from '../components/icon/Icon.vue'
import type BInput from '../components/input/Input.vue'
import type BModal from '../components/modal/Modal.vue'
import type BNumberinput from '../components/numberinput/Numberinput.vue'
import type BRadio from '../components/radio/Radio.vue'
import type BRadioButton from '../components/radio/RadioButton.vue'
import type BSelect from '../components/select/Select.vue'
import type BSwitch from '../components/switch/Switch.vue'
import type { DefinedCssAdapter } from './cssAdapter'
import type { CssAdapter, CssPart, CssPartName, CssPartStates } from './cssParts'
import { isChecked, looseEqual } from './looseEqual'

/** A state as the components have it: a text or an object of classes is still one. */
type RawState<State> = {
    [Key in Exclude<keyof State, 'tone'>]: State[Key] extends boolean ? boolean : unknown
}

type Raw<Name extends CssPartName> = RawState<CssPartStates[Name]>

const button = (vm: InstanceType<typeof BButton>) => ({
    type: vm.type,
    size: vm.size,
    rounded: vm.rounded,
    loading: vm.loading,
    outlined: vm.outlined,
    expanded: vm.expanded,
    inverted: vm.inverted,
    focused: vm.focused,
    active: vm.active,
    hovered: vm.hovered,
    selected: vm.selected,
})

const icon = (vm: InstanceType<typeof BIcon>) => ({
    type: vm.type,
    size: vm.size,
    stroke: !!vm.iconDrawn?.stroke,
    spinning: !!vm.iconDrawn?.spinning,
})

const field = (vm: InstanceType<typeof BField>) => ({
    horizontal: vm.horizontal,
    expanded: vm.expanded,
    labelPosition: vm.hasLabel && !vm.horizontal ? vm.labelPosition : undefined,
    hasNumberinput: !!vm.$data._numberinput,
    numberinputSize: vm.$data._numberinput?.size,
    numberinputCompact: vm.$data._numberinput?.controlsPosition === 'compact',
})

const input = (vm: InstanceType<typeof BInput>) => ({
    type: vm.statusType,
    size: vm.size,
    rounded: vm.rounded,
    multiline: vm.type === 'textarea',
    expanded: vm.expanded,
    loading: vm.loading,
    hasIconLeft: !!vm.icon,
    hasIconRight: !!vm.hasIconRight,
    hasMessage: vm.hasMessage,
})

const select = (vm: InstanceType<typeof BSelect>) => ({
    type: vm.statusType,
    size: vm.size,
    expanded: vm.expanded,
    loading: vm.loading,
    multiple: vm.multiple,
    rounded: vm.rounded,
    empty: vm.selected === null,
    hasIconLeft: !!vm.icon,
})

const checkbox = (vm: InstanceType<typeof BCheckbox>) => ({
    type: vm.type,
    size: vm.size,
    checked: vm.isChecked,
    indeterminate: vm.indeterminate,
})

const radio = (vm: InstanceType<typeof BRadio>) => ({
    type: vm.type,
    size: vm.size,
    checked: looseEqual(vm.newValue, vm.nativeValue),
})

const switchState = (vm: InstanceType<typeof BSwitch>) => ({
    type: vm.type,
    passiveType: vm.passiveType,
    size: vm.size,
    rounded: vm.rounded,
    outlined: vm.outlined,
    leftLabel: vm.leftLabel,
    checked: isChecked(vm.newValue, vm.nativeValue, vm.trueValue),
    pressed: vm.isMouseDown && !vm.disabled,
})

const checkboxButton = (vm: InstanceType<typeof BCheckboxButton>) => ({
    type: vm.type,
    size: vm.size,
    expanded: vm.expanded,
    focused: vm.isFocused,
    checked: vm.checked,
})

const radioButton = (vm: InstanceType<typeof BRadioButton>) => ({
    type: vm.type,
    size: vm.size,
    expanded: vm.expanded,
    focused: vm.isFocused,
    checked: vm.isSelected,
})

const numberinput = (vm: InstanceType<typeof BNumberinput>) => ({
    type: vm.type,
    size: vm.size,
    rounded: vm.controlsRounded,
    expanded: vm.expanded,
    compact: vm.controlsPosition === 'compact',
})

const dropdown = (vm: InstanceType<typeof BDropdown>) => ({
    open: vm.isOpen || vm.inline,
    disabled: vm.disabled,
    expanded: vm.expanded,
    hoverable: vm.hoverable,
    touchEnabled: vm.isTouchEnabled,
    inline: vm.inline,
    mobileModal: vm.isMobileModal,
    scrollable: vm.scrollable,
    position: vm.actualPosition,
})

const dropdownItem = (vm: InstanceType<typeof BDropdownItem>) => ({
    selected: vm.isActive,
    disabled: !!vm.ariaDisabled,
    paddingless: vm.paddingless,
    custom: vm.custom,
    hasLink: vm.hasLink,
})

const autocomplete = (vm: InstanceType<typeof BAutocomplete>) => ({ expanded: vm.expanded })

const modal = (vm: InstanceType<typeof BModal>) => ({
    fullScreen: vm.fullScreen,
    inContainer: vm.isInContainer,
    hasCard: vm.hasModalCard,
})

/**
 * The state of each part. It is here and not in the components, so that only apps with an adapter
 * load it. TypeScript reports a part or a state that is missing.
 *
 * `vm` is the component that asks, `detail` what it passes for one of several elements, and `outer`
 * the component around it if the part is the root of `vm`.
 */
const states: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    [Name in CssPartName]: (vm: any, detail: any, outer: any) => Raw<Name>
} = {
    button,
    icon,
    field,
    'field.label-column': (vm) => ({ ...field(vm), size: vm.fieldLabelSize }),
    'field.label': field,
    'field.body': (vm: InstanceType<typeof BField> | InstanceType<typeof BFieldBody>) => ({
        horizontal: 'horizontal' in vm ? vm.horizontal : true,
    }),
    'field.group': (vm, _, outer: InstanceType<typeof BField>) => ({
        ...field(vm),
        grouped: outer.grouped,
        addons: !outer.grouped && outer.hasAddons(),
        wrap: outer.groupMultiline,
        position: outer.position?.split('-')[1],
    }),
    'field.message': (vm) => ({ ...field(vm), type: vm.newType }),
    'input.control': input,
    input,
    'input.icon': (vm, side, outer: InstanceType<typeof BInput>) => ({
        ...icon(vm),
        side,
        clickable:
            side === 'left'
                ? outer.iconClickable
                : outer.passwordReveal || outer.iconRightClickable,
    }),
    'input.counter': (vm) => ({ ...input(vm), visible: !!vm.isFocused }),
    'select.control': select,
    'select.box': select,
    select,
    'select.icon': (vm) => ({ ...icon(vm), side: 'left' }),
    checkbox,
    'checkbox.input': checkbox,
    'checkbox.check': checkbox,
    'checkbox.label': checkbox,
    radio,
    'radio.input': radio,
    'radio.check': radio,
    'radio.label': radio,
    switch: switchState,
    'switch.input': switchState,
    'switch.check': switchState,
    'switch.label': switchState,
    'checkbox-button': checkboxButton,
    'checkbox-button.control': checkboxButton,
    'checkbox-button.input': checkboxButton,
    'radio-button': radioButton,
    'radio-button.control': radioButton,
    'radio-button.input': radioButton,
    numberinput,
    'numberinput.control': (vm, operation) => ({ ...numberinput(vm), operation }),
    'numberinput.button': (vm, operation) => ({
        ...numberinput(vm),
        operation,
        disabled: vm.isDisabled(operation),
    }),
    dropdown: (vm, inBody) => ({ ...dropdown(vm), inBody: !!inBody }),
    'dropdown.trigger': dropdown,
    'dropdown.background': dropdown,
    'dropdown.menu': (vm) => ({ ...dropdown(vm), inBody: vm.isInBody }),
    'dropdown.content': dropdown,
    'dropdown.item': dropdownItem,
    'dropdown.divider': dropdownItem,
    autocomplete: (vm, inBody) => ({ ...autocomplete(vm), inBody: !!inBody }),
    'autocomplete.menu': (vm) => ({
        ...autocomplete(vm),
        position: vm.isOpenedTop ? 'top' : 'bottom',
        inBody: vm.appendToBody,
    }),
    'autocomplete.content': autocomplete,
    'autocomplete.header': (vm) => ({
        ...autocomplete(vm),
        highlighted: !!vm.headerHovered,
        selectable: vm.selectableHeader,
    }),
    'autocomplete.group': autocomplete,
    'autocomplete.group-label': autocomplete,
    'autocomplete.option': (vm, highlighted) => ({ ...autocomplete(vm), highlighted }),
    'autocomplete.empty': autocomplete,
    'autocomplete.footer': (vm) => ({
        ...autocomplete(vm),
        highlighted: !!vm.footerHovered,
        selectable: vm.selectableFooter,
    }),
    modal,
    'modal.background': modal,
    'modal.content': modal,
    'modal.close': modal,
}

/**
 * No adapter can take these away: every name that starts with `b-`, which is Buefy's own, and
 * `animation-content`, by which a Tooltip finds the modal around it.
 */
const KEPT = /^(b-.+|animation-content)$/

const isTone = (name: string) => name === 'light' || name === 'dark'

function readState(raw: object) {
    const state: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(raw)) {
        if (typeof value === 'boolean') {
            state[key] = value
            continue
        }
        const names = normalizeClass(value)
            .split(/\s+/)
            .map((name) => name.replace(/^is-/, ''))
        // `is-light` alone is a color too
        const main = names.find((name) => !isTone(name)) ?? names[0]
        state[key] = main || undefined
        if (key === 'type') state.tone = names.find((name) => isTone(name) && name !== main)
    }
    return state
}

/**
 * Makes an adapter for the `cssAdapter` option.
 *
 * @example
 * ```ts
 * export const adapter = defineCssAdapter(({ name, state }) => {
 *     if (name === 'button') return ['btn', `btn-${state.type ?? 'secondary'}`]
 *     return undefined
 * })
 * ```
 * @public
 */
export const defineCssAdapter =
    (adapter: CssAdapter): DefinedCssAdapter =>
    (vm, part, classes, detail) => {
        const root = typeof part === 'string' ? undefined : part
        const name = (root?.name ?? part) as CssPartName
        const own = normalizeClass([classes, root?.classes]).split(/\s+/).filter(Boolean)
        const state = readState(states[name](vm, detail ?? root?.detail, root?.vm))
        const answer = adapter({ name, state, classes: own } as unknown as CssPart)
        return answer == null ? undefined : [own.filter((item) => KEPT.test(item)), answer]
    }
