import type { ComponentPublicInstance } from 'vue'

import type BAutocomplete from '../components/autocomplete/Autocomplete.vue'
import type BBadge from '../components/badge/Badge.vue'
import type BBreadcrumb from '../components/breadcrumb/Breadcrumb.vue'
import type BBreadcrumbItem from '../components/breadcrumb/BreadcrumbItem.vue'
import type BButton from '../components/button/Button.vue'
import type BCheckbox from '../components/checkbox/Checkbox.vue'
import type BCheckboxButton from '../components/checkbox/CheckboxButton.vue'
import type BClockpicker from '../components/clockpicker/Clockpicker.vue'
import type BColorpicker from '../components/colorpicker/Colorpicker.vue'
import type BDatepicker from '../components/datepicker/Datepicker.vue'
import type BDatepickerMonth from '../components/datepicker/DatepickerMonth.vue'
import type BDatepickerTableRow from '../components/datepicker/DatepickerTableRow.vue'
import type BDatetimepicker from '../components/datetimepicker/Datetimepicker.vue'
import type BDialog from '../components/dialog/Dialog.vue'
import type BDropdown from '../components/dropdown/Dropdown.vue'
import type BDropdownItem from '../components/dropdown/DropdownItem.vue'
import type BField from '../components/field/Field.vue'
import type BFieldBody from '../components/field/FieldBody.vue'
import type BIcon from '../components/icon/Icon.vue'
import type BImage from '../components/image/Image.vue'
import type BInput from '../components/input/Input.vue'
import type BLoading from '../components/loading/Loading.vue'
import type BMessage from '../components/message/Message.vue'
import type BModal from '../components/modal/Modal.vue'
import type BNotification from '../components/notification/Notification.vue'
import type BNumberinput from '../components/numberinput/Numberinput.vue'
import type BProgress from '../components/progress/Progress.vue'
import type BProgressBar from '../components/progress/ProgressBar.vue'
import type BOtpinput from '../components/otpinput/Otpinput.vue'
import type BRadio from '../components/radio/Radio.vue'
import type BRadioButton from '../components/radio/RadioButton.vue'
import type BRate from '../components/rate/Rate.vue'
import type BSelect from '../components/select/Select.vue'
import type { SkeletonProps } from '../components/skeleton/Skeleton.vue'
import type BSnackbar from '../components/snackbar/Snackbar.vue'
import type BSlider from '../components/slider/Slider.vue'
import type BSliderThumb from '../components/slider/SliderThumb.vue'
import type BSliderTick from '../components/slider/SliderTick.vue'
import type BSwitch from '../components/switch/Switch.vue'
import type BTag from '../components/tag/Tag.vue'
import type BTaglist from '../components/tag/Taglist.vue'
import type BToast from '../components/toast/Toast.vue'
import type BTimepicker from '../components/timepicker/Timepicker.vue'
import type BCarousel from '../components/carousel/Carousel.vue'
import type BCarouselItem from '../components/carousel/CarouselItem.vue'
import type BCarouselList from '../components/carousel/CarouselList.vue'
import type BCollapse from '../components/collapse/Collapse.vue'
import type BMenu from '../components/menu/Menu.vue'
import type BMenuItem from '../components/menu/MenuItem.vue'
import type BMenuList from '../components/menu/MenuList.vue'
import type BNavbar from '../components/navbar/Navbar.vue'
import type BNavbarDropdown from '../components/navbar/NavbarDropdown.vue'
import type BNavbarItem from '../components/navbar/NavbarItem.vue'
import type BPagination from '../components/pagination/Pagination.vue'
import type BPaginationButton from '../components/pagination/PaginationButton.vue'
import type BSidebar from '../components/sidebar/Sidebar.vue'
import type BSteps from '../components/steps/Steps.vue'
import type BTabItem from '../components/tabs/TabItem.vue'
import type BTabs from '../components/tabs/Tabs.vue'
import type BThemeSwitcher from '../components/themeswitcher/ThemeSwitcher.vue'
import type BTooltip from '../components/tooltip/Tooltip.vue'
import type BTree from '../components/tree/Tree.vue'
import type BTreeNode from '../components/tree/TreeNode.vue'
import type BTable from '../components/table/Table.vue'
import type BTableMobileSort from '../components/table/TableMobileSort.vue'
import type BTablePagination from '../components/table/TablePagination.vue'
import type { ITableColumn } from '../components/table/types'
import type BTaginput from '../components/taginput/Taginput.vue'
import type BUpload from '../components/upload/Upload.vue'
import type { CssPartDetails, CssRootPartName } from './cssAdapter'
import type { CssPartName, CssPartStates } from './cssParts'
import { isChecked, looseEqual } from './looseEqual'

/*
 * Where a part gets its state from. `cssParts.ts` says which states there are, and only their types
 * are public. To add one, add it there first: TypeScript then asks for it here.
 *
 * It isn't in the components, because only apps with an adapter load it.
 */

/** The values of a component that the states of its parts need. */
type Values<
    Component extends abstract new (...args: never) => unknown,
    Name extends keyof InstanceType<Component>,
> = Pick<InstanceType<Component>, Name>

/*
 * A component passes itself, or an object with these values to `useBuefyClass()` if it has a
 * `setup()`: its instance doesn't have them then. Such a component needs an interface here in place
 * of `Values`, because its type would depend on itself otherwise.
 */
type BadgeValues = Values<typeof BBadge, 'type' | 'size' | 'rounded' | 'dot' | 'position'>
type BreadcrumbValues = Values<typeof BBreadcrumb, 'align' | 'separator' | 'size'>
type BreadcrumbItemValues = Values<typeof BBreadcrumbItem, 'active'>
type ButtonValues = Values<
    typeof BButton,
    | 'type'
    | 'size'
    | 'rounded'
    | 'loading'
    | 'outlined'
    | 'expanded'
    | 'inverted'
    | 'focused'
    | 'active'
    | 'hovered'
    | 'selected'
>
type IconValues = Values<typeof BIcon, 'type' | 'size' | 'iconDrawn'>
type ImageValues = Values<
    typeof BImage,
    'responsive' | 'rounded' | 'ratio' | 'hasRatio' | 'figureStyles'
>
type FieldValues = Values<
    typeof BField,
    | 'horizontal'
    | 'expanded'
    | 'hasLabel'
    | 'labelPosition'
    | '$data'
    | 'fieldLabelSize'
    | 'grouped'
    | 'hasAddons'
    | 'groupMultiline'
    | 'position'
    | 'newType'
>
/** It is only there in a horizontal field. The value just tells it from other components. */
type FieldBodyValues = Values<typeof BFieldBody, 'bodyPartClass'>
type InputValues = Values<
    typeof BInput,
    | 'statusType'
    | 'size'
    | 'rounded'
    | 'type'
    | 'expanded'
    | 'loading'
    | 'icon'
    | 'hasIconRight'
    | 'hasMessage'
    | 'iconClickable'
    | 'passwordReveal'
    | 'iconRightClickable'
    | 'isFocused'
>
type SelectValues = Values<
    typeof BSelect,
    'statusType' | 'size' | 'expanded' | 'loading' | 'multiple' | 'rounded' | 'selected' | 'icon'
>
type CheckboxValues = Values<typeof BCheckbox, 'type' | 'size' | 'isChecked' | 'indeterminate'>
type RadioValues = Values<typeof BRadio, 'type' | 'size' | 'newValue' | 'nativeValue'>
type SwitchValues = Values<
    typeof BSwitch,
    | 'type'
    | 'passiveType'
    | 'size'
    | 'rounded'
    | 'outlined'
    | 'leftLabel'
    | 'newValue'
    | 'nativeValue'
    | 'trueValue'
    | 'isMouseDown'
    | 'disabled'
>
export type CheckboxButtonValues = Values<
    typeof BCheckboxButton,
    'type' | 'size' | 'expanded' | 'isFocused' | 'checked'
>
type RadioButtonValues = Values<
    typeof BRadioButton,
    'type' | 'size' | 'expanded' | 'isFocused' | 'isSelected'
>
type NumberinputValues = Values<
    typeof BNumberinput,
    'type' | 'size' | 'controlsRounded' | 'expanded' | 'controlsPosition' | 'isDisabled'
>
type DropdownValues = Values<
    typeof BDropdown,
    | 'isOpen'
    | 'inline'
    | 'disabled'
    | 'expanded'
    | 'hoverable'
    | 'isTouchEnabled'
    | 'isMobileModal'
    | 'scrollable'
    | 'actualPosition'
    | 'isInBody'
>
type DropdownItemValues = Values<
    typeof BDropdownItem,
    'isActive' | 'ariaDisabled' | 'paddingless' | 'custom' | 'hasLink'
>
type AutocompleteValues = Values<
    typeof BAutocomplete,
    | 'isListShown'
    | 'expanded'
    | 'isOpenedTop'
    | 'appendToBody'
    | 'headerHovered'
    | 'selectableHeader'
    | 'footerHovered'
    | 'selectableFooter'
>
type LoadingValues = Values<typeof BLoading, 'displayInFullPage'>
type MessageValues = Values<typeof BMessage, 'type' | 'size' | 'closable'>
type ClockpickerValues = Values<typeof BClockpicker, 'type' | 'size' | 'expanded' | 'inline'>
/*
 * The components inside of a picker have it injected, and its states are theirs too. Vue doesn't
 * give the type of an injected value.
 */
interface ClockpickerFaceValues {
    $clockpicker: unknown
}
type ColorpickerValues = Values<
    typeof BColorpicker,
    'size' | 'expanded' | 'inline' | 'horizontalColorPicker' | 'representation'
>
interface ColorpickerColorsValues {
    $colorpicker: unknown
}
type DatepickerValues = Values<
    typeof BDatepicker,
    'size' | 'expanded' | 'inline' | 'horizontalTimePicker' | 'events' | 'indicators'
>
interface DatepickerTableValues {
    $datepicker: unknown
}
type DatepickerRowValues = DatepickerTableValues &
    Values<
        typeof BDatepickerTableRow,
        'month' | 'nearbySelectableMonthDays' | 'weekNumberClickable' | 'classObject'
    >
type DatepickerMonthValues = DatepickerTableValues & Values<typeof BDatepickerMonth, 'classObject'>
type DatetimepickerValues = Values<
    typeof BDatetimepicker,
    'size' | 'expanded' | 'inline' | 'horizontalTimePicker'
>
type TimepickerValues = Values<typeof BTimepicker, 'size' | 'expanded' | 'inline'>
type DialogValues = Values<
    typeof BDialog,
    'type' | 'size' | 'container' | 'title' | 'hasIcon' | 'validationMessage'
>
type OtpinputValues = Values<
    typeof BOtpinput,
    'statusType' | 'size' | 'rounded' | 'expanded' | 'loading' | 'selectionStart' | 'length'
>
type RateValues = Values<typeof BRate, 'size' | 'disabled' | 'spaced' | 'rtl'>
type SliderValues = Values<
    typeof BSlider,
    'type' | 'size' | 'rounded' | 'disabled' | 'dragging' | 'biggerSliderFocus'
>
type SliderThumbValues = Values<typeof BSliderThumb, 'parent' | 'dragging' | 'indicator'>
type SliderTickValues = Values<typeof BSliderTick, 'parent' | 'hidden'>
type TableValues = Values<
    typeof BTable,
    | 'bordered'
    | 'striped'
    | 'narrowed'
    | 'hoverable'
    | 'focusable'
    | 'sortMultiple'
    | 'mobileCards'
    | 'cardLayout'
    | 'stickyHeader'
    | 'scrollable'
    | 'isScrollable'
    | 'newColumns'
    | 'visibleData'
    | 'showCaption'
    | 'stickyCheckbox'
    | 'getAriaSort'
    | 'isCurrentSortColumn'
    | 'isAsc'
>
type TableMobileSortValues = Values<typeof BTableMobileSort, 'sortMultiple'>
type TablePaginationValues = Values<typeof BTablePagination, 'paginated'>
type TaginputValues = Values<
    typeof BTaginput,
    'statusType' | 'size' | 'expanded' | 'isFocused' | 'hasInput'
>
type UploadValues = Values<
    typeof BUpload,
    'type' | 'rounded' | 'expanded' | 'loading' | 'dragDropFocus' | 'dragDrop'
>
type ModalValues = Values<typeof BModal, 'fullScreen' | 'isInContainer' | 'hasModalCard'>
type NotificationValues = Values<typeof BNotification, 'type' | 'position' | 'closable'>
type ProgressValues = Values<
    typeof BProgress,
    'type' | 'size' | 'rounded' | 'value' | 'max' | 'isNative'
>
type ProgressBarValues = Values<typeof BProgressBar, 'type' | 'parentProgress'>
type SkeletonValues = Pick<SkeletonProps, 'size' | 'position' | 'animated' | 'rounded'>
/** Notices that code opens as a notification have the container too. */
type NoticeValues = Values<typeof BSnackbar | typeof BToast, 'type' | 'position' | 'newContainer'>
type TagValues = Values<
    typeof BTag,
    | 'type'
    | 'size'
    | 'rounded'
    | 'disabled'
    | 'ellipsis'
    | 'closable'
    | 'isAttached'
    | 'closeType'
    | 'closeIcon'
>
type TaglistValues = Values<typeof BTaglist, 'attached'>

const badge = (vm: BadgeValues) => ({
    type: vm.type,
    size: vm.size,
    rounded: vm.rounded,
    dot: vm.dot,
    position: vm.position,
})

const breadcrumb = (vm: BreadcrumbValues) => ({
    position: vm.align,
    separator: vm.separator?.replace(/^has-(.+)-separator$/, '$1'),
    size: vm.size,
})

const breadcrumbItem = (vm: BreadcrumbItemValues) => ({ selected: vm.active })
type CarouselValues = Values<
    typeof BCarousel,
    | 'overlay'
    | 'arrowHover'
    | 'progressType'
    | 'pauseInfoType'
    | 'indicatorBackground'
    | 'indicatorCustom'
    | 'indicatorCustomSize'
    | 'indicatorInside'
    | 'indicatorPosition'
    | 'indicatorStyle'
>
type CarouselItemValues = Values<typeof BCarouselItem, 'parent'>
type CarouselListValues = Values<typeof BCarouselList, 'scrollIndex' | 'settings' | 'dragging'>
type CollapseValues = Values<typeof BCollapse, 'isOpen' | 'position'>
type MenuValues = Values<typeof BMenu, 'accordion'>
type MenuListValues = Values<typeof BMenuList, 'label' | 'icon'>
type MenuItemValues = Values<
    typeof BMenuItem,
    'newExpanded' | 'newActive' | 'disabled' | 'icon' | 'size'
>
type NavbarValues = Values<
    typeof BNavbar,
    'type' | 'isOpened' | 'transparent' | 'fixedTop' | 'fixedBottom' | 'centered' | 'spaced'
> &
    Values<typeof BNavbar, 'shadow'>
type NavbarItemValues = Values<typeof BNavbarItem, 'active' | '$parent'>
type NavbarDropdownValues = Values<
    typeof BNavbarDropdown,
    'newActive' | 'isHoverable' | 'right' | 'boxed' | 'arrowless' | 'collapsible'
>
type PaginationValues = Values<
    typeof BPagination,
    'size' | 'rounded' | 'simple' | 'order' | 'pageInput' | 'pageInputPosition'
>
type PaginationButtonValues = Values<typeof BPaginationButton, 'page' | 'isDisabled' | '$parent'>
type SidebarValues = Values<
    typeof BSidebar,
    | 'type'
    | 'position'
    | 'right'
    | 'fullheight'
    | 'fullwidth'
    | 'reduce'
    | 'isDelayOver'
    | 'expandOnHover'
    | 'expandOnHoverFixed'
    | 'delay'
    | 'mobile'
>
type StepsValues = Values<
    typeof BSteps,
    | 'type'
    | 'size'
    | 'vertical'
    | 'position'
    | 'labelPosition'
    | 'rounded'
    | 'animated'
    | 'mobileMode'
    | 'isTransitioning'
    | 'activeItem'
    | 'isItemClickable'
    | 'navigationProps'
>
type TabsValues = Values<
    typeof BTabs,
    'type' | 'size' | 'vertical' | 'position' | 'expanded' | 'multiline' | 'isTransitioning'
>
/** The content of a tab or a step. */
type PanelValues = Values<typeof BTabItem, 'parent'>
type ThemeSwitcherValues = Values<typeof BThemeSwitcher, 'type' | 'size' | 'variant' | '$slots'>
type TooltipValues = Values<
    typeof BTooltip,
    'type' | 'size' | 'dynamicPosition' | 'always' | 'square' | 'dashed' | 'multilined'
>
type TreeValues = Values<typeof BTree, 'size' | 'selectionMode'>
type TreeNodeValues = Values<
    typeof BTreeNode,
    | 'tree'
    | 'isExpanded'
    | 'isSelected'
    | 'isDisabled'
    | 'isLoading'
    | 'hasLoadError'
    | 'hasExpandToggle'
>

const button = (vm: ButtonValues) => ({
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

const icon = (vm: IconValues) => ({
    type: vm.type,
    size: vm.size,
    stroke: !!vm.iconDrawn?.stroke,
    spinning: !!vm.iconDrawn?.spinning,
})

const image = (vm: ImageValues) => ({
    responsive: vm.responsive,
    rounded: vm.rounded,
    ratio: vm.hasRatio ? vm.ratio : undefined,
    ratioInStyle: !!vm.figureStyles,
})

const field = (vm: FieldValues) => ({
    horizontal: vm.horizontal,
    expanded: vm.expanded,
    labelPosition: vm.hasLabel && !vm.horizontal ? vm.labelPosition : undefined,
    hasNumberinput: !!vm.$data._numberinput,
    numberinputSize: vm.$data._numberinput?.size,
    numberinputCompact: vm.$data._numberinput?.controlsPosition === 'compact',
})

const input = (vm: InputValues) => ({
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

const select = (vm: SelectValues) => ({
    type: vm.statusType,
    size: vm.size,
    expanded: vm.expanded,
    loading: vm.loading,
    multiple: vm.multiple,
    rounded: vm.rounded,
    empty: vm.selected === null,
    hasIconLeft: !!vm.icon,
})

const checkbox = (vm: CheckboxValues) => ({
    type: vm.type,
    size: vm.size,
    checked: vm.isChecked,
    indeterminate: vm.indeterminate,
})

const radio = (vm: RadioValues) => ({
    type: vm.type,
    size: vm.size,
    checked: looseEqual(vm.newValue, vm.nativeValue),
})

const switchState = (vm: SwitchValues) => ({
    type: vm.type,
    passiveType: vm.passiveType,
    size: vm.size,
    rounded: vm.rounded,
    outlined: vm.outlined,
    leftLabel: vm.leftLabel,
    checked: isChecked(vm.newValue, vm.nativeValue, vm.trueValue),
    pressed: vm.isMouseDown && !vm.disabled,
})

const checkboxButton = (vm: CheckboxButtonValues) => ({
    type: vm.type,
    size: vm.size,
    expanded: vm.expanded,
    focused: vm.isFocused,
    checked: vm.checked,
})

const radioButton = (vm: RadioButtonValues) => ({
    type: vm.type,
    size: vm.size,
    expanded: vm.expanded,
    focused: vm.isFocused,
    checked: vm.isSelected,
})

const numberinput = (vm: NumberinputValues) => ({
    type: vm.type,
    size: vm.size,
    rounded: vm.controlsRounded,
    expanded: vm.expanded,
    compact: vm.controlsPosition === 'compact',
})

const dropdown = (vm: DropdownValues) => ({
    open: vm.isOpen || vm.inline,
    disabled: !!vm.disabled,
    expanded: vm.expanded,
    hoverable: vm.hoverable,
    touchEnabled: vm.isTouchEnabled,
    inline: vm.inline,
    mobileModal: vm.isMobileModal,
    scrollable: vm.scrollable,
    position: vm.actualPosition,
})

const dropdownItem = (vm: DropdownItemValues) => ({
    selected: vm.isActive,
    disabled: !!vm.ariaDisabled,
    paddingless: vm.paddingless,
    custom: vm.custom,
    hasLink: vm.hasLink,
})

const autocomplete = (vm: AutocompleteValues) => ({
    open: vm.isListShown,
    expanded: vm.expanded,
    position: vm.isOpenedTop ? 'top' : 'bottom',
})

const loading = (vm: LoadingValues) => ({ fullPage: vm.displayInFullPage })

const message = (vm: MessageValues) => ({ type: vm.type, size: vm.size, closable: vm.closable })
const clockpicker = (vm: ClockpickerValues) => ({
    type: vm.type,
    size: vm.size,
    expanded: !!vm.expanded,
    inline: !!vm.inline,
})
/** The picker around a component is missing in a test that mounts only that component. */
const clockpickerFace = ({ $clockpicker }: ClockpickerFaceValues) =>
    clockpicker(($clockpicker || {}) as ClockpickerValues)

const colorpicker = (vm: ColorpickerValues) => ({
    size: vm.size,
    expanded: !!vm.expanded,
    inline: !!vm.inline,
    horizontal: !!vm.horizontalColorPicker,
    representation: vm.representation,
})
const colorpickerColors = ({ $colorpicker }: ColorpickerColorsValues) =>
    colorpicker(($colorpicker || {}) as ColorpickerValues)

const datepicker = (vm: DatepickerValues) => ({
    size: vm.size,
    expanded: !!vm.expanded,
    inline: !!vm.inline,
    horizontal: !!vm.horizontalTimePicker,
    hasEvents: !!vm.events?.length,
    indicators: vm.indicators,
})
const datepickerTable = ({ $datepicker }: DatepickerTableValues) =>
    datepicker(($datepicker || {}) as DatepickerValues)

/** Of a day or month, from the classes that say the same. */
const datepickerCell = (classes: Record<string, unknown>) => ({
    selected: !!classes['is-selected'],
    rangeStart: !!classes['is-first-selected'],
    rangeMiddle: !!classes['is-within-selected'],
    rangeEnd: !!classes['is-last-selected'],
    hoveredRange: !!classes['is-within-hovered-range'],
    hoveredRangeStart: !!classes['is-first-hovered'],
    hoveredRangeMiddle: !!classes['is-within-hovered'],
    hoveredRangeEnd: !!classes['is-last-hovered'],
    today: !!classes['is-today'],
    disabled: !!classes['is-unselectable'],
})

const datetimepicker = (vm: DatetimepickerValues) => ({
    size: vm.size,
    expanded: !!vm.expanded,
    inline: !!vm.inline,
    horizontal: !!vm.horizontalTimePicker,
})

const timepicker = (vm: TimepickerValues) => ({
    size: vm.size,
    expanded: !!vm.expanded,
    inline: !!vm.inline,
})

const modal = (vm: ModalValues) => ({
    fullScreen: vm.fullScreen,
    inContainer: vm.isInContainer,
    hasCard: vm.hasModalCard,
})

const notification = (vm: NotificationValues) => ({
    type: vm.type,
    position: vm.position,
    closable: vm.closable,
})

const progress = (vm: ProgressValues) => ({
    type: vm.type,
    size: vm.size,
    rounded: vm.rounded,
    moreThanHalf: !!vm.value && vm.value > vm.max / 2,
    hasBars: !vm.isNative,
})

const progressBar = ({ type, parentProgress }: ProgressBarValues) => ({
    type: type || parentProgress.type,
    size: parentProgress.size,
    rounded: parentProgress.rounded,
})

const skeleton = (vm: SkeletonValues) => ({
    size: vm.size,
    position: vm.position,
    animated: vm.animated,
    rounded: vm.rounded,
})

const notice = (vm: NoticeValues) => ({ type: vm.type, position: vm.position })

const tag = (vm: TagValues) => ({
    type: vm.type,
    size: vm.size,
    rounded: vm.rounded,
    // a taginput can pass `undefined`
    disabled: !!vm.disabled,
    ellipsis: vm.ellipsis,
    closable: vm.closable,
    attached: vm.isAttached,
    closeType: vm.closeType,
    hasCloseIcon: !!vm.closeIcon,
})

/** An icon in a message has no color of its own. */
const noticeIcon = (vm: IconValues, _: undefined, outer: { type?: string }) => ({
    ...icon(vm),
    type: outer.type,
})

const carousel = (vm: Pick<CarouselValues, 'overlay'>) => ({ overlay: vm.overlay })

const carouselArrows = (vm: CarouselValues) => ({ ...carousel(vm), hoverable: vm.arrowHover })

const carouselIndicators = (vm: CarouselValues) => ({
    ...carousel(vm),
    background: vm.indicatorBackground,
    custom: vm.indicatorCustom,
    size: vm.indicatorCustomSize,
    inside: vm.indicatorInside,
    position: vm.indicatorPosition,
})

const carouselList = (vm: CarouselListValues) => ({
    scrolled: vm.scrollIndex > 0,
    draggable: !!vm.settings.hasDrag,
    dragging: vm.dragging,
    grayscale: !!vm.settings.hasGrayscale,
    translucent: !!vm.settings.hasOpacity,
    hoverable: !!vm.settings.arrowHover,
})

const collapse = (vm: CollapseValues) => ({ open: vm.isOpen, position: vm.position })

const menuList = (vm: MenuListValues) => ({ hasIcon: !!(vm.label && vm.icon) })

const menuItem = (vm: MenuItemValues) => ({
    open: vm.newExpanded,
    selected: vm.newActive,
    disabled: vm.disabled,
    hasIcon: !!vm.icon,
    size: vm.size,
})

const navbar = (vm: NavbarValues) => ({
    type: vm.type,
    open: vm.isOpened,
    transparent: vm.transparent,
    fixed: vm.fixedTop ? 'top' : vm.fixedBottom ? 'bottom' : undefined,
    centered: vm.centered,
    spaced: vm.spaced,
    shadow: vm.shadow,
})

const navbarDropdown = (vm: NavbarDropdownValues) => ({
    open: vm.newActive,
    hoverable: vm.isHoverable,
    side: vm.right ? 'right' : 'left',
    boxed: vm.boxed,
    arrowless: vm.arrowless,
    collapsible: vm.collapsible,
})

/** The component around one, with others of the app in between. */
function findParent(
    { $parent }: Pick<ComponentPublicInstance, '$parent'>,
    isIt: (parent: ComponentPublicInstance) => unknown,
) {
    let parent = $parent
    while (parent && !isIt(parent)) parent = parent.$parent
    return parent
}

/** The values are missing for a button that an app uses outside of a pagination. */
const pagination = (vm: Partial<PaginationValues>) => ({
    size: vm.size,
    rounded: !!vm.rounded,
    simple: !!vm.simple,
    position: vm.order,
    hasInput: !!vm.pageInput,
    inputPosition: vm.pageInputPosition?.replace(/^is-input-/, ''),
})

const sidebar = (vm: SidebarValues) => ({
    type: vm.type,
    position: vm.position,
    side: vm.right ? 'right' : 'left',
    fullHeight: vm.fullheight,
    fullWidth: vm.fullwidth,
    reduced: vm.reduce && !vm.isDelayOver,
    expandOnHover: vm.expandOnHover || vm.isDelayOver,
    expandFixed: (vm.expandOnHover && vm.expandOnHoverFixed) || vm.isDelayOver,
    delayed: vm.delay !== null,
    mobile: vm.mobile,
})

const steps = (vm: StepsValues) => ({
    type: vm.type,
    size: vm.size,
    vertical: vm.vertical,
    position: vm.position,
    labelPosition: vm.labelPosition,
    rounded: vm.rounded,
    animated: vm.animated,
    mobileMode: vm.mobileMode,
})

const step = (vm: StepsValues, item: CssPartDetails['steps.item']) => ({
    ...steps(vm),
    type: item.type || vm.type,
    selected: item.isActive,
    completed: vm.activeItem.index > item.index,
    clickable: vm.isItemClickable(item as Parameters<StepsValues['isItemClickable']>[0]),
})

const tabs = (vm: TabsValues) => ({
    variant: vm.type,
    size: vm.size,
    vertical: vm.vertical,
    position: vm.position,
    expanded: vm.expanded,
    multiline: vm.multiline,
})

const tab = (vm: TabsValues, item: CssPartDetails['tabs.item']) => ({
    ...tabs(vm),
    selected: item.isActive,
    disabled: !!item.disabled,
})

const themeSwitcher = (vm: ThemeSwitcherValues) => ({
    type: vm.type,
    size: vm.size,
    variant: vm.$slots.default ? undefined : vm.variant,
})

const tooltip = (vm: TooltipValues) => ({
    type: vm.type,
    size: vm.size,
    position: vm.dynamicPosition,
    always: vm.always,
    square: vm.square,
    dashed: vm.dashed,
    multiline: vm.multilined,
})

const tree = (vm: TreeValues | TreeNodeValues['tree']) => ({
    size: vm.size,
    selectionMode: vm.selectionMode,
})

const treeNode = (vm: TreeNodeValues) => ({
    ...tree(vm.tree),
    open: vm.isExpanded,
    selected: vm.isSelected,
    disabled: vm.isDisabled,
    loading: vm.isLoading,
    failed: vm.hasLoadError,
    expandable: vm.hasExpandToggle,
})

const treeIcon = (vm: IconValues, _: unknown, outer: TreeNodeValues) => {
    const { size: controlSize, ...node } = treeNode(outer)
    return { ...icon(vm), ...node, controlSize }
}

const dialog = (vm: DialogValues) => ({
    type: vm.type,
    size: vm.size,
    inContainer: vm.container !== null,
    hasTitle: !!vm.title,
    hasIcon: vm.hasIcon,
    invalid: !!vm.validationMessage,
})

const otpinput = (vm: OtpinputValues) => ({
    type: vm.statusType,
    size: vm.size,
    rounded: vm.rounded,
    expanded: vm.expanded,
    loading: vm.loading,
})

const rate = (vm: RateValues) => ({
    size: vm.size,
    disabled: vm.disabled,
    spaced: vm.spaced,
    rtl: vm.rtl,
})

const star = (fill: string) => ({ filled: fill === 'set-on', half: fill === 'set-half' })

const slider = (vm: SliderValues) => ({
    type: vm.type,
    size: vm.size,
    rounded: vm.rounded,
    disabled: vm.disabled,
    dragging: vm.dragging,
    biggerFocus: vm.biggerSliderFocus,
})

const sliderThumb = (vm: SliderThumbValues) => ({
    ...slider(vm.parent),
    dragged: vm.dragging,
    hasIndicator: vm.indicator,
})

const sliderTick = (vm: SliderTickValues) => ({ ...slider(vm.parent), visible: !vm.hidden })

const tableLook = (vm: TableValues) => ({
    bordered: vm.bordered,
    striped: vm.striped,
    narrowed: vm.narrowed,
    hoverable: vm.hoverable || vm.focusable,
    sortMultiple: vm.sortMultiple,
    mobileCards: vm.mobileCards,
    cardLayout: vm.cardLayout,
    stickyHeader: vm.stickyHeader,
})

/** What the rows need is in here, so nothing that changes often: all rows would render again. */
const table = (vm: TableValues) => ({ ...tableLook(vm), scrollable: vm.isScrollable })

/**
 * Not with `isScrollable`: the root asks before the columns in its slot are there, and a server
 * would keep that value for all other parts.
 */
const tableRoot = (vm: TableValues) => ({
    ...tableLook(vm),
    scrollable: vm.scrollable || vm.newColumns.some(({ sticky }) => sticky),
})

const tableCell = (vm: TableValues, column: ITableColumn) => ({
    ...table(vm),
    numeric: !!column.numeric,
    centered: !!column.centered,
    sticky: !!column.sticky,
})

const tableHeader = (vm: TableValues, column: ITableColumn) => ({
    ...tableCell(vm, column),
    sortable: !!column.sortable,
    selectable: !column.sortable || !!column.headerSelectable,
    sorted: !['none', undefined].includes(vm.getAriaSort(column)),
})

const tableMobileSort = (vm: TableMobileSortValues) => ({ sortMultiple: vm.sortMultiple })

const nothing = (() => ({})) as (vm: TablePaginationValues) => object

const taginput = (vm: TaginputValues) => ({
    type: vm.statusType,
    size: vm.size,
    expanded: vm.expanded,
    focused: vm.isFocused,
    hasInput: vm.hasInput,
})

const upload = (vm: UploadValues) => ({
    type: vm.type,
    rounded: vm.rounded,
    expanded: vm.expanded,
    loading: vm.loading,
    hovered: vm.dragDropFocus,
    dragDrop: vm.dragDrop,
})

/** Values as the components have them: a text or an object of classes is still one. */
type RawState<State> = {
    [Key in Exclude<keyof State, 'tone' | 'passiveTone' | 'closeTone'>]: State[Key] extends boolean
        ? boolean
        : unknown
}

/**
 * The state of each part.
 *
 * @remarks
 * `vm` has the values of the component that asks. For a part that is the root of another component
 * of Buefy, that is the one inside, and `outer` has those of the one around it.
 *
 * `vm` is `never` in the check at the end, so that each function has to say what it reads from.
 * Otherwise it would be `any`, and nothing would find a misspelled name. TypeScript can't check that
 * a component with the Options API is the right one, because its type would depend on itself then.
 * `cssAdapter.states.spec.ts` does.
 */
export const cssStates = {
    badge,
    'badge.mark': badge,
    breadcrumb,
    'breadcrumb.list': breadcrumb,
    'breadcrumb.item': breadcrumbItem,
    'breadcrumb.link': breadcrumbItem,
    button,
    icon,
    image,
    'image.img': image,
    'image.placeholder': image,
    field,
    'field.label-column': (vm: FieldValues) => ({ ...field(vm), size: vm.fieldLabelSize }),
    'field.label': field,
    'field.body': (vm: FieldValues | FieldBodyValues) => ({
        horizontal: 'horizontal' in vm ? vm.horizontal : true,
    }),
    'field.group': (vm: FieldValues, _, outer: FieldValues) => ({
        ...field(vm),
        grouped: outer.grouped,
        addons: !outer.grouped && outer.hasAddons(),
        wrap: outer.groupMultiline,
        position: outer.position?.split('-')[1],
    }),
    'field.message': (vm: FieldValues) => ({ ...field(vm), type: vm.newType }),
    'input.control': input,
    input,
    'input.icon': (vm: IconValues, side, outer: InputValues) => ({
        ...icon(vm),
        side,
        clickable:
            side === 'left'
                ? outer.iconClickable
                : outer.passwordReveal || outer.iconRightClickable,
        controlSize: outer.size,
    }),
    'input.counter': (vm: InputValues) => ({ ...input(vm), visible: !!vm.isFocused }),
    'select.control': select,
    'select.box': select,
    select,
    'select.icon': (vm: IconValues, _, outer: SelectValues) => ({
        ...icon(vm),
        side: 'left',
        controlSize: outer.size,
    }),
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
    'numberinput.control': (vm: NumberinputValues, operation) => ({
        ...numberinput(vm),
        operation,
    }),
    'numberinput.button': (vm: NumberinputValues, operation) => ({
        ...numberinput(vm),
        operation,
        disabled: vm.isDisabled(operation),
    }),
    dropdown: (vm: DropdownValues, inBody) => ({ ...dropdown(vm), inBody }),
    'dropdown.trigger': dropdown,
    'dropdown.background': dropdown,
    'dropdown.menu': (vm: DropdownValues) => ({ ...dropdown(vm), inBody: vm.isInBody }),
    'dropdown.content': dropdown,
    'dropdown.item': dropdownItem,
    'dropdown.divider': (() => ({})) as (vm: DropdownItemValues) => object,
    autocomplete: (vm: AutocompleteValues, inBody) => ({ ...autocomplete(vm), inBody }),
    'autocomplete.menu': (vm: AutocompleteValues) => ({
        ...autocomplete(vm),
        inBody: vm.appendToBody,
    }),
    'autocomplete.content': autocomplete,
    'autocomplete.header': (vm: AutocompleteValues) => ({
        ...autocomplete(vm),
        highlighted: !!vm.headerHovered,
        selectable: vm.selectableHeader,
    }),
    'autocomplete.group': autocomplete,
    'autocomplete.group-label': autocomplete,
    'autocomplete.option': (vm: AutocompleteValues, highlighted) => ({
        ...autocomplete(vm),
        highlighted,
    }),
    'autocomplete.empty': autocomplete,
    'autocomplete.footer': (vm: AutocompleteValues) => ({
        ...autocomplete(vm),
        highlighted: !!vm.footerHovered,
        selectable: vm.selectableFooter,
    }),
    loading,
    'loading.background': loading,
    'loading.icon': loading,
    message,
    'message.header': message,
    'message.close': message,
    'message.body': message,
    'message.row': message,
    'message.icon-column': message,
    'message.icon': noticeIcon,
    'message.content': message,
    'message.progress': progress,
    clockpicker,
    'clockpicker.panel': clockpicker,
    'clockpicker.header': clockpicker,
    'clockpicker.title': clockpicker,
    'clockpicker.time': clockpicker,
    'clockpicker.period': clockpicker,
    'clockpicker.button': (vm: ClockpickerValues, { unit, selected }) => ({
        ...clockpicker(vm),
        unit,
        selected,
    }),
    'clockpicker.content': clockpicker,
    'clockpicker.body': clockpicker,
    'clockpicker.footer': clockpicker,
    'clockpicker.face': clockpickerFace,
    'clockpicker.slider': clockpickerFace,
    'clockpicker.dial': clockpickerFace,
    'clockpicker.hand': clockpickerFace,
    'clockpicker.number': (vm: ClockpickerFaceValues, { active, disabled }) => ({
        ...clockpickerFace(vm),
        selected: active,
        disabled: !!disabled,
    }),
    colorpicker,
    'colorpicker.value': colorpicker,
    'colorpicker.panel': (vm: DropdownItemValues, _, outer: ColorpickerValues) => ({
        ...dropdownItem(vm),
        horizontal: outer.horizontalColorPicker,
    }),
    'colorpicker.header': colorpicker,
    'colorpicker.content': colorpicker,
    'colorpicker.footer': colorpicker,
    'colorpicker.fields': field,
    'colorpicker.triangle': colorpickerColors,
    'colorpicker.square': colorpickerColors,
    'colorpicker.hue-group': colorpickerColors,
    'colorpicker.hue': colorpickerColors,
    'colorpicker.hue-thumb': colorpickerColors,
    'colorpicker.shade': colorpickerColors,
    'colorpicker.shade-thumb': colorpickerColors,
    'colorpicker.alpha': colorpickerColors,
    'colorpicker.alpha-thumb': colorpickerColors,
    datepicker,
    'datepicker.panel': (vm: DropdownItemValues, _, outer: DatepickerValues) => ({
        ...dropdownItem(vm),
        horizontal: outer.horizontalTimePicker,
    }),
    'datepicker.header': datepicker,
    'datepicker.navigation': datepicker,
    'datepicker.navigation-button': (vm: DatepickerValues, direction) => ({
        ...datepicker(vm),
        direction,
    }),
    'datepicker.navigation-icon': (vm: IconValues, direction, outer: DatepickerValues) => ({
        ...icon(vm),
        direction,
        controlSize: outer.size,
    }),
    'datepicker.selects': datepicker,
    'datepicker.content': datepicker,
    'datepicker.footer': datepicker,
    'datepicker.table': datepickerTable,
    'datepicker.weekdays': datepickerTable,
    'datepicker.weekday': datepickerTable,
    'datepicker.body': datepickerTable,
    'datepicker.week': datepickerTable,
    'datepicker.week-number': (vm: DatepickerRowValues) => ({
        ...datepickerTable(vm),
        clickable: vm.weekNumberClickable,
    }),
    'datepicker.day': (vm: DatepickerRowValues, { day, classes }) => ({
        ...datepickerTable(vm),
        ...datepickerCell(classes),
        hasEvent: !!classes['has-event'],
        otherMonth: day.getMonth() !== vm.month,
        visible: !classes['is-invisible'],
        nearbySelectable: vm.nearbySelectableMonthDays,
    }),
    'datepicker.months': datepickerTable,
    'datepicker.month': (vm: DatepickerMonthValues, { classes, hasEvent }) => ({
        ...datepickerTable(vm),
        ...datepickerCell(classes),
        hasEvent,
    }),
    'datepicker.events': datepickerTable,
    'datepicker.event': (vm: DatepickerRowValues | DatepickerMonthValues, { type, day }) => ({
        ...datepickerTable(vm),
        type,
        selected: !!vm.classObject(day)['is-selected'],
    }),
    'datetimepicker.row': datetimepicker,
    'datetimepicker.item': (vm: DatetimepickerValues, side) => ({ ...datetimepicker(vm), side }),
    dialog,
    'dialog.background': dialog,
    'dialog.card': dialog,
    'dialog.header': dialog,
    'dialog.title': dialog,
    'dialog.body': dialog,
    'dialog.layout': dialog,
    'dialog.icon-box': dialog,
    'dialog.icon': icon,
    'dialog.content': dialog,
    'dialog.field': dialog,
    'dialog.control': dialog,
    'dialog.input': dialog,
    'dialog.error': dialog,
    'dialog.footer': dialog,
    'dialog.buttons': dialog,
    'dialog.button': (vm: ButtonValues, action, outer: DialogValues) => ({
        ...button(vm),
        action,
        controlSize: outer.size,
    }),
    otpinput,
    'otpinput.input': otpinput,
    'otpinput.cells': otpinput,
    'otpinput.cell': (vm: OtpinputValues, { filled, focused, selected }) => ({
        ...otpinput(vm),
        filled,
        focused,
        selected,
        caretAfter: vm.selectionStart === vm.length,
    }),
    rate,
    'rate.item': (vm: RateValues, fill) => ({ ...rate(vm), ...star(fill) }),
    'rate.icon': (vm: IconValues, fill) => ({ ...icon(vm), ...star(fill) }),
    'rate.half': rate,
    'rate.half-icon': icon,
    'rate.text': rate,
    slider,
    'slider.track': slider,
    'slider.fill': slider,
    'slider.thumb-box': sliderThumb,
    'slider.thumb': sliderThumb,
    'slider.tick': sliderTick,
    'slider.tick-label': sliderTick,
    table: tableRoot,
    'table.wrapper': table,
    'table.table': (vm: TableValues) => ({ ...table(vm), empty: !vm.visibleData.length }),
    'table.caption': (vm: TableValues) => ({ ...table(vm), visible: vm.showCaption }),
    'table.header-cell': tableHeader,
    'table.header-content': tableHeader,
    'table.sort-icon': (vm: IconValues, column, outer: TableValues) => ({
        ...icon(vm),
        desc: !outer.isAsc,
        visible: outer.isCurrentSortColumn(column),
        numeric: !!column.numeric,
    }),
    'table.multi-sort': table,
    'table.multi-sort-icon': (vm: IconValues, desc) => ({ ...icon(vm), desc }),
    'table.multi-sort-remove': table,
    'table.subheading-row': table,
    'table.subheading-cell': tableCell,
    'table.subheading-content': tableCell,
    'table.search-cell': tableCell,
    'table.search-content': tableCell,
    'table.checkbox-cell': (vm: TableValues, header) => ({
        ...table(vm),
        sticky: vm.stickyCheckbox,
        header,
    }),
    'table.row': (vm: TableValues, { selected, checked }) => ({ ...table(vm), selected, checked }),
    'table.toggle-cell': table,
    'table.toggle-icon': (vm: IconValues, open) => ({ ...icon(vm), open }),
    'table.cell': tableCell,
    'table.detail-row': table,
    'table.detail-content': table,
    'table.empty-row': table,
    'table.footer-row': table,
    'table.drag-image': table,
    'table.drag-table': table,
    'table.pagination': nothing,
    'table.pagination-start': nothing,
    'table.pagination-end': nothing,
    'table.pagination-item': nothing,
    'table.mobile-sort': tableMobileSort,
    'table.mobile-sort-group': tableMobileSort,
    'table.mobile-sort-control': tableMobileSort,
    'table.mobile-sort-button': tableMobileSort,
    'table.mobile-sort-icon': (vm: IconValues, desc) => ({ ...icon(vm), desc }),
    taginput,
    'taginput.container': taginput,
    'taginput.autocomplete': (vm: AutocompleteValues, _, outer: TaginputValues) => ({
        ...autocomplete(vm),
        controlSize: outer.size,
    }),
    'taginput.counter': taginput,
    upload,
    'upload.dropzone': upload,
    'upload.input': upload,
    modal,
    'modal.background': modal,
    'modal.content': modal,
    'modal.close': modal,
    notices: (vm: NoticeValues, position) => ({ position, inContainer: !!vm.newContainer }),
    notification,
    'notification.close': notification,
    'notification.row': notification,
    'notification.icon-column': notification,
    'notification.icon': noticeIcon,
    'notification.content': notification,
    'notification.text': notification,
    'notification.progress': progress,
    progress,
    'progress.native': progress,
    'progress.value': progress,
    'progress.bar': progressBar,
    'progress.bar-value': progressBar,
    skeleton,
    'skeleton.item': skeleton,
    snackbar: notice,
    'snackbar.text': notice,
    'snackbar.action': (vm: NoticeValues, cancel) => ({ ...notice(vm), cancel }),
    'snackbar.button': (vm: NoticeValues, cancel) => ({ ...notice(vm), cancel }),
    tag,
    'tag.group': tag,
    'tag.text': tag,
    'tag.close': tag,
    taglist: ({ attached }: TaglistValues) => ({ attached }),
    toast: notice,
    timepicker,
    'timepicker.panel': dropdownItem,
    'timepicker.fields': field,
    'timepicker.select': (vm: SelectValues, unit, outer: TimepickerValues) => ({
        ...select(vm),
        unit,
        controlSize: outer.size,
    }),
    'timepicker.separator': timepicker,
    'timepicker.footer': timepicker,
    carousel,
    'carousel.progress': (vm: CarouselValues) => ({ ...carousel(vm), type: vm.progressType }),
    'carousel.items': carousel,
    'carousel.item': (vm: CarouselItemValues) => carousel(vm.parent as unknown as CarouselValues),
    'carousel.arrows': carouselArrows,
    'carousel.arrow': (vm: IconValues, direction, outer: CarouselValues) => ({
        ...icon(vm),
        ...carouselArrows(outer),
        direction,
    }),
    'carousel.pause': carousel,
    'carousel.pause-label': (vm: CarouselValues) => ({ ...carousel(vm), type: vm.pauseInfoType }),
    'carousel.indicators': carouselIndicators,
    'carousel.indicator': (vm: CarouselValues, selected) => ({
        ...carouselIndicators(vm),
        selected,
    }),
    'carousel.indicator-mark': (vm: CarouselValues, selected) => ({
        ...carouselIndicators(vm),
        selected,
        shape: vm.indicatorStyle,
    }),
    'carousel-list': carouselList,
    'carousel-list.slides': carouselList,
    'carousel-list.slide': (vm: CarouselListValues, selected) => ({
        ...carouselList(vm),
        selected,
    }),
    'carousel-list.arrows': carouselList,
    'carousel-list.arrow': (vm: IconValues, direction, outer: CarouselListValues) => ({
        ...icon(vm),
        ...carouselList(outer),
        direction,
    }),
    collapse,
    'collapse.trigger': collapse,
    'collapse.content': collapse,
    menu: (() => ({})) as (vm: MenuValues) => object,
    'menu.list': menuList,
    'menu.label': menuList,
    'menu.item': menuItem,
    'menu.link': menuItem,
    'menu.submenu': menuItem,
    navbar,
    'navbar.brand': navbar,
    'navbar.burger': (_vm: object, _, outer: NavbarValues) => navbar(outer),
    'navbar.menu': navbar,
    'navbar.start': navbar,
    'navbar.end': navbar,
    'navbar.item': (vm: NavbarItemValues) => ({
        selected: vm.active,
        inDropdown: !!findParent(vm, ({ $data }) => '_isNavbarDropdown' in $data),
    }),
    'navbar.dropdown': navbarDropdown,
    'navbar.dropdown-link': navbarDropdown,
    'navbar.dropdown-menu': navbarDropdown,
    pagination,
    'pagination.button': (vm: PaginationButtonValues, direction, outer?: PaginationValues) => ({
        ...pagination(
            outer ??
                (findParent(
                    vm,
                    ({ $options }) => $options.name === 'BPagination',
                ) as PaginationValues | null) ??
                {},
        ),
        selected: vm.page.isCurrent,
        disabled: vm.isDisabled,
        // the class is in what an app gets for the button in its slot
        direction: direction ?? vm.page.class.replace('pagination-', ''),
    }),
    'pagination.icon': (vm: IconValues, direction, outer: PaginationValues) => ({
        ...icon(vm),
        direction,
        controlSize: outer.size,
    }),
    'pagination.control': pagination,
    'pagination.input': pagination,
    'pagination.info': pagination,
    'pagination.list': pagination,
    'pagination.ellipsis': pagination,
    sidebar,
    'sidebar.background': sidebar,
    'sidebar.content': sidebar,
    'sidebar.close': sidebar,
    steps,
    'steps.nav': steps,
    'steps.list': steps,
    'steps.item': step,
    'steps.link': step,
    'steps.marker': step,
    'steps.details': step,
    'steps.title': step,
    'steps.content': (vm: StepsValues) => ({ ...steps(vm), transitioning: vm.isTransitioning }),
    'steps.panel': (vm: PanelValues) => steps(vm.parent as unknown as StepsValues),
    'steps.navigation': steps,
    'steps.navigation-button': (vm: StepsValues, direction) => ({
        ...steps(vm),
        direction,
        disabled: vm.navigationProps[direction].disabled,
    }),
    'steps.navigation-icon': (vm: IconValues, direction, outer: StepsValues) => ({
        ...icon(vm),
        direction,
        controlSize: outer.size,
    }),
    tabs,
    'tabs.nav': tabs,
    'tabs.list': tabs,
    'tabs.item': tab,
    'tabs.link': tab,
    'tabs.content': (vm: TabsValues) => ({ ...tabs(vm), transitioning: vm.isTransitioning }),
    'tabs.panel': (vm: PanelValues) => tabs(vm.parent as unknown as TabsValues),
    'theme-switcher': themeSwitcher,
    'theme-switcher.option': themeSwitcher,
    'theme-switcher.input': themeSwitcher,
    'theme-switcher.icon': (vm: IconValues, _, outer: ThemeSwitcherValues) => {
        const { type, size: controlSize, variant } = themeSwitcher(outer)
        return { ...icon(vm), type, controlSize, variant }
    },
    'theme-switcher.hidden-label': themeSwitcher,
    'theme-switcher.buttons': themeSwitcher,
    'theme-switcher.menu': themeSwitcher,
    tooltip: (vm: TooltipValues, inBody) => ({ ...tooltip(vm), inBody }),
    'tooltip.content': tooltip,
    'tooltip.trigger': tooltip,
    tree,
    'tree.empty': tree,
    'tree.node': treeNode,
    'tree.content': treeNode,
    'tree.toggle': treeNode,
    'tree.toggle-icon': treeIcon,
    'tree.checkbox': treeNode,
    'tree.icon': treeIcon,
    'tree.label': treeNode,
    'tree.error': treeNode,
    'tree.error-icon': treeIcon,
    'tree.children': treeNode,
} satisfies {
    [Name in CssPartName]: (
        vm: never,
        detail: Name extends keyof CssPartDetails ? CssPartDetails[Name] : never,
        outer: Name extends CssRootPartName ? never : undefined,
    ) => RawState<CssPartStates[Name]>
}

/** What `useBuefyClass()` needs for a part. */
export type CssPartValues = {
    [Name in CssPartName]: Parameters<(typeof cssStates)[Name]>[0]
}
