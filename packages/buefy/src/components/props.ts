import type { AllowedComponentProps, ComponentCustomProps, VNodeProps } from 'vue'

import type {
    BAutocomplete,
    BBadge,
    BBreadcrumb,
    BBreadcrumbItem,
    BButton,
    BCarousel,
    BCarouselItem,
    BCarouselList,
    BCheckbox,
    BCheckboxButton,
    BClockpicker,
    BCollapse,
    BColorpicker,
    BDatepicker,
    BDatetimepicker,
    BDialog,
    BDropdown,
    BDropdownItem,
    BField,
    BIcon,
    BImage,
    BInput,
    BLoading,
    BMenu,
    BMenuList,
    BMenuItem,
    BMessage,
    BModal,
    BNavbar,
    BNavbarItem,
    BNavbarDropdown,
    BNotification,
    BNumberinput,
    BOtpinput,
    BPagination,
    BPaginationButton,
    BProgress,
    BProgressBar,
    BRadio,
    BRadioButton,
    BRate,
    BSelect,
    BSidebar,
    BSkeleton,
    BSlider,
    BSliderTick,
    BSnackbar,
    BSteps,
    BStepItem,
    BSwitch,
    BTable,
    BTableColumn,
    BTabs,
    BTabItem,
    BTag,
    BTaglist,
    BTaginput,
    BThemeSwitcher,
    BTimepicker,
    BToast,
    BTooltip,
    BTree,
    BUpload,
} from './index'

/** Props that Vue accepts on every component, such as `key` and `class`. */
type CommonProps = VNodeProps & AllowedComponentProps & ComponentCustomProps

/**
 * The props and `on*` event listeners of a component. Unlike `ExtractComponentProps`,
 * required props stay required.
 */
export type ComponentProps<T extends abstract new (...args: never) => { $props: object }> = Omit<
    InstanceType<T>['$props'],
    keyof CommonProps
>

export type BAutocompleteProps = ComponentProps<typeof BAutocomplete>
export type BBadgeProps = ComponentProps<typeof BBadge>
export type BBreadcrumbProps = ComponentProps<typeof BBreadcrumb>
export type BBreadcrumbItemProps = ComponentProps<typeof BBreadcrumbItem>
export type BButtonProps = ComponentProps<typeof BButton>
export type BCarouselProps = ComponentProps<typeof BCarousel>
export type BCarouselItemProps = ComponentProps<typeof BCarouselItem>
export type BCarouselListProps = ComponentProps<typeof BCarouselList>
export type BCheckboxProps = ComponentProps<typeof BCheckbox>
export type BCheckboxButtonProps = ComponentProps<typeof BCheckboxButton>
export type BClockpickerProps = ComponentProps<typeof BClockpicker>
export type BCollapseProps = ComponentProps<typeof BCollapse>
export type BColorpickerProps = ComponentProps<typeof BColorpicker>
export type BDatepickerProps = ComponentProps<typeof BDatepicker>
export type BDatetimepickerProps = ComponentProps<typeof BDatetimepicker>
export type BDialogProps = ComponentProps<typeof BDialog>
export type BDropdownProps = ComponentProps<typeof BDropdown>
export type BDropdownItemProps = ComponentProps<typeof BDropdownItem>
export type BFieldProps = ComponentProps<typeof BField>
export type BIconProps = ComponentProps<typeof BIcon>
export type BImageProps = ComponentProps<typeof BImage>
export type BInputProps = ComponentProps<typeof BInput>
export type BLoadingProps = ComponentProps<typeof BLoading>
export type BMenuProps = ComponentProps<typeof BMenu>
export type BMenuListProps = ComponentProps<typeof BMenuList>
export type BMenuItemProps = ComponentProps<typeof BMenuItem>
export type BMessageProps = ComponentProps<typeof BMessage>
export type BModalProps = ComponentProps<typeof BModal>
export type BNavbarProps = ComponentProps<typeof BNavbar>
export type BNavbarItemProps = ComponentProps<typeof BNavbarItem>
export type BNavbarDropdownProps = ComponentProps<typeof BNavbarDropdown>
export type BNotificationProps = ComponentProps<typeof BNotification>
export type BNumberinputProps = ComponentProps<typeof BNumberinput>
export type BOtpinputProps = ComponentProps<typeof BOtpinput>
export type BPaginationProps = ComponentProps<typeof BPagination>
export type BPaginationButtonProps = ComponentProps<typeof BPaginationButton>
export type BProgressProps = ComponentProps<typeof BProgress>
export type BProgressBarProps = ComponentProps<typeof BProgressBar>
export type BRadioProps = ComponentProps<typeof BRadio>
export type BRadioButtonProps = ComponentProps<typeof BRadioButton>
export type BRateProps = ComponentProps<typeof BRate>
export type BSelectProps = ComponentProps<typeof BSelect>
export type BSidebarProps = ComponentProps<typeof BSidebar>
export type BSkeletonProps = ComponentProps<typeof BSkeleton>
export type BSliderProps = ComponentProps<typeof BSlider>
export type BSliderTickProps = ComponentProps<typeof BSliderTick>
export type BSnackbarProps = ComponentProps<typeof BSnackbar>
export type BStepsProps = ComponentProps<typeof BSteps>
export type BStepItemProps = ComponentProps<typeof BStepItem>
export type BSwitchProps = ComponentProps<typeof BSwitch>
export type BTableProps = ComponentProps<typeof BTable>
export type BTableColumnProps = ComponentProps<typeof BTableColumn>
export type BTabsProps = ComponentProps<typeof BTabs>
export type BTabItemProps = ComponentProps<typeof BTabItem>
export type BTagProps = ComponentProps<typeof BTag>
export type BTaglistProps = ComponentProps<typeof BTaglist>
export type BTaginputProps = ComponentProps<typeof BTaginput>
export type BThemeSwitcherProps = ComponentProps<typeof BThemeSwitcher>
export type BTimepickerProps = ComponentProps<typeof BTimepicker>
export type BToastProps = ComponentProps<typeof BToast>
export type BTooltipProps = ComponentProps<typeof BTooltip>
export type BTreeProps = ComponentProps<typeof BTree>
export type BUploadProps = ComponentProps<typeof BUpload>
