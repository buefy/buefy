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
import type { CssPartDetails, CssRootPartName } from './cssAdapter'
import type { CssPartName, CssPartStates } from './cssParts'
import { isChecked, looseEqual } from './looseEqual'

/*
 * Where a part gets its state from. `cssParts.ts` says which states there are, and only their types
 * are public. To add one, add it there first: TypeScript then asks for it here.
 *
 * It isn't in the components, because only apps with an adapter load it.
 */

type Vm<Component extends abstract new (...args: never) => unknown> = InstanceType<Component>

const button = (vm: Vm<typeof BButton>) => ({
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

const icon = (vm: Vm<typeof BIcon>) => ({
    type: vm.type,
    size: vm.size,
    stroke: !!vm.iconDrawn?.stroke,
    spinning: !!vm.iconDrawn?.spinning,
})

const field = (vm: Vm<typeof BField>) => ({
    horizontal: vm.horizontal,
    expanded: vm.expanded,
    labelPosition: vm.hasLabel && !vm.horizontal ? vm.labelPosition : undefined,
    hasNumberinput: !!vm.$data._numberinput,
    numberinputSize: vm.$data._numberinput?.size,
    numberinputCompact: vm.$data._numberinput?.controlsPosition === 'compact',
})

const input = (vm: Vm<typeof BInput>) => ({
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

const select = (vm: Vm<typeof BSelect>) => ({
    type: vm.statusType,
    size: vm.size,
    expanded: vm.expanded,
    loading: vm.loading,
    multiple: vm.multiple,
    rounded: vm.rounded,
    empty: vm.selected === null,
    hasIconLeft: !!vm.icon,
})

const checkbox = (vm: Vm<typeof BCheckbox>) => ({
    type: vm.type,
    size: vm.size,
    checked: vm.isChecked,
    indeterminate: vm.indeterminate,
})

const radio = (vm: Vm<typeof BRadio>) => ({
    type: vm.type,
    size: vm.size,
    checked: looseEqual(vm.newValue, vm.nativeValue),
})

const switchState = (vm: Vm<typeof BSwitch>) => ({
    type: vm.type,
    passiveType: vm.passiveType,
    size: vm.size,
    rounded: vm.rounded,
    outlined: vm.outlined,
    leftLabel: vm.leftLabel,
    checked: isChecked(vm.newValue, vm.nativeValue, vm.trueValue),
    pressed: vm.isMouseDown && !vm.disabled,
})

const checkboxButton = (vm: Vm<typeof BCheckboxButton>) => ({
    type: vm.type,
    size: vm.size,
    expanded: vm.expanded,
    focused: vm.isFocused,
    checked: vm.checked,
})

const radioButton = (vm: Vm<typeof BRadioButton>) => ({
    type: vm.type,
    size: vm.size,
    expanded: vm.expanded,
    focused: vm.isFocused,
    checked: vm.isSelected,
})

const numberinput = (vm: Vm<typeof BNumberinput>) => ({
    type: vm.type,
    size: vm.size,
    rounded: vm.controlsRounded,
    expanded: vm.expanded,
    compact: vm.controlsPosition === 'compact',
})

const dropdown = (vm: Vm<typeof BDropdown>) => ({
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

const dropdownItem = (vm: Vm<typeof BDropdownItem>) => ({
    selected: vm.isActive,
    disabled: !!vm.ariaDisabled,
    paddingless: vm.paddingless,
    custom: vm.custom,
    hasLink: vm.hasLink,
})

const autocomplete = (vm: Vm<typeof BAutocomplete>) => ({ expanded: vm.expanded })

const modal = (vm: Vm<typeof BModal>) => ({
    fullScreen: vm.fullScreen,
    inContainer: vm.isInContainer,
    hasCard: vm.hasModalCard,
})

/** Values as the components have them: a text or an object of classes is still one. */
type RawState<State> = {
    [Key in Exclude<keyof State, 'tone'>]: State[Key] extends boolean ? boolean : unknown
}

/**
 * The state of each part.
 *
 * @remarks
 * `vm` is the component that asks. For a part that is the root of another component of Buefy, that
 * is the one inside, and `outer` is the one around it.
 *
 * `vm` is `never` here, so that each function has to say which component it reads from. Otherwise it
 * would be `any`, and nothing would find a misspelled name. TypeScript can't check that this is the
 * component that asks, because the type of a component would depend on itself then.
 * `cssAdapter.states.spec.ts` does.
 */
export const cssStates: {
    [Name in CssPartName]: (
        vm: never,
        detail: Name extends keyof CssPartDetails ? CssPartDetails[Name] : never,
        outer: Name extends CssRootPartName ? never : undefined,
    ) => RawState<CssPartStates[Name]>
} = {
    button,
    icon,
    field,
    'field.label-column': (vm: Vm<typeof BField>) => ({ ...field(vm), size: vm.fieldLabelSize }),
    'field.label': field,
    'field.body': (vm: Vm<typeof BField> | Vm<typeof BFieldBody>) => ({
        // BFieldBody is only there in a horizontal field
        horizontal: 'horizontal' in vm ? vm.horizontal : true,
    }),
    'field.group': (vm: Vm<typeof BField>, _, outer: Vm<typeof BField>) => ({
        ...field(vm),
        grouped: outer.grouped,
        addons: !outer.grouped && outer.hasAddons(),
        wrap: outer.groupMultiline,
        position: outer.position?.split('-')[1],
    }),
    'field.message': (vm: Vm<typeof BField>) => ({ ...field(vm), type: vm.newType }),
    'input.control': input,
    input,
    'input.icon': (vm: Vm<typeof BIcon>, side, outer: Vm<typeof BInput>) => ({
        ...icon(vm),
        side,
        clickable:
            side === 'left'
                ? outer.iconClickable
                : outer.passwordReveal || outer.iconRightClickable,
    }),
    'input.counter': (vm: Vm<typeof BInput>) => ({ ...input(vm), visible: !!vm.isFocused }),
    'select.control': select,
    'select.box': select,
    select,
    'select.icon': (vm: Vm<typeof BIcon>) => ({ ...icon(vm), side: 'left' }),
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
    'numberinput.control': (vm: Vm<typeof BNumberinput>, operation) => ({
        ...numberinput(vm),
        operation,
    }),
    'numberinput.button': (vm: Vm<typeof BNumberinput>, operation) => ({
        ...numberinput(vm),
        operation,
        disabled: vm.isDisabled(operation),
    }),
    dropdown: (vm: Vm<typeof BDropdown>, inBody) => ({ ...dropdown(vm), inBody }),
    'dropdown.trigger': dropdown,
    'dropdown.background': dropdown,
    'dropdown.menu': (vm: Vm<typeof BDropdown>) => ({ ...dropdown(vm), inBody: vm.isInBody }),
    'dropdown.content': dropdown,
    'dropdown.item': dropdownItem,
    'dropdown.divider': dropdownItem,
    autocomplete: (vm: Vm<typeof BAutocomplete>, inBody) => ({ ...autocomplete(vm), inBody }),
    'autocomplete.menu': (vm: Vm<typeof BAutocomplete>) => ({
        ...autocomplete(vm),
        position: vm.isOpenedTop ? 'top' : 'bottom',
        inBody: vm.appendToBody,
    }),
    'autocomplete.content': autocomplete,
    'autocomplete.header': (vm: Vm<typeof BAutocomplete>) => ({
        ...autocomplete(vm),
        highlighted: !!vm.headerHovered,
        selectable: vm.selectableHeader,
    }),
    'autocomplete.group': autocomplete,
    'autocomplete.group-label': autocomplete,
    'autocomplete.option': (vm: Vm<typeof BAutocomplete>, highlighted) => ({
        ...autocomplete(vm),
        highlighted,
    }),
    'autocomplete.empty': autocomplete,
    'autocomplete.footer': (vm: Vm<typeof BAutocomplete>) => ({
        ...autocomplete(vm),
        highlighted: !!vm.footerHovered,
        selectable: vm.selectableFooter,
    }),
    modal,
    'modal.background': modal,
    'modal.content': modal,
    'modal.close': modal,
}
