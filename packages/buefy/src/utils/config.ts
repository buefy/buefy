import type { App } from 'vue'

import Color from './color'
import type { DefinedCssAdapter } from './cssAdapter'
import type { BuefyTextOptions } from './texts'
import type { IconAdapter } from './iconAdapters'

/*
 * Type that can be bound to `class` attribute in Vue.
 *
 * @remarks
 *
 * It does not seem Vue provides a type for this.
 *
 * FIXME: There should be a better place to put this type into.
 *
 * @beta
 */
export type VueClassAttribute =
    | (string | Record<string, boolean | undefined> | null | undefined)
    | (string | Record<string, boolean | undefined> | null | undefined)[]

/*
 * Cancellable options for `Modal`.
 *
 * @public
 */
export type ModalCancellableOption = 'escape' | 'x' | 'outside' | 'button'

/*
 * Possible positions of notice components.
 *
 * @public
 */
export const NOTICE_POSITIONS = [
    'is-top-right',
    'is-top',
    'is-top-left',
    'is-bottom-right',
    'is-bottom',
    'is-bottom-left',
] as const

/*
 * Position of notice components.
 *
 * @public
 */
export type NoticePosition = (typeof NOTICE_POSITIONS)[number]

/*
 * Scroll behavior for `Modal` and `Sidebar`.
 *
 * @public
 */
export type ModalScrollOption = 'clip' | 'keep'

/*
 * Label position for `Field`.
 *
 * @public
 */
export type FieldLabelPosition = 'inside' | 'on-border'

/*
 * Icon pack.
 *
 * @public
 */
export interface IconPack {
    /*
     * Available sizes.
     * Maps size names to size values.
     */
    sizes: Record<string, string | null>
    /* Icon prefix. */
    iconPrefix?: string
}

/*
 * Icon alias that renders an inline SVG `<path>` element.
 * Color is controlled via CSS `color` / `fill="currentColor"`.
 *
 * @public
 */
export type SvgIconAlias = {
    type: 'svg'
    /* SVG path `d` attribute. */
    path: string
    /* SVG viewBox. Defaults to "0 0 24 24". */
    viewBox?: string
}

/*
 * Icon alias that delegates rendering to a Vue component (e.g. FontAwesomeIcon).
 *
 * @public
 */
export type ComponentIconAlias = {
    type: 'component'
    /* The Vue component to render. */
    component: string | object
    /*
     * Passed as the `:icon` prop to the component.
     * Typed as `any` because it is forwarded verbatim to an external component
     * (e.g. `['fas', 'check']` for FontAwesomeIcon), whose prop type is opaque to Buefy.
     */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    icon: any
}

/*
 * Icon alias that uses the existing CSS-class pack approach.
 *
 * @public
 */
export type CssIconAlias = {
    type: 'css'
    /* Icon pack name (e.g. "mdi", "fas"). */
    pack: string
    /* Icon name within the pack. */
    icon: string
}

/*
 * A named icon alias — one of three rendering modes.
 *
 * @public
 */
export type IconAlias = SvgIconAlias | ComponentIconAlias | CssIconAlias

/*
 * A theme that `ThemeSwitcher` offers.
 *
 * @public
 */
export interface ThemeSwitcherTheme {
    /* Value of `data-theme`, or "system" to follow the operating system. */
    value: string
    /* Name shown to the user. The built-in themes have one, others show `value`. */
    label?: string
    /* Icon name in `iconPack`. Without it, the theme shows its icon alias. */
    icon?: string
    /* Icon pack of `icon`. The `iconPack` prop of `ThemeSwitcher` by default. */
    iconPack?: string
}

/*
 * Named icon aliases used by Buefy components.
 * Override any entry via the `iconAliases` config option.
 *
 * @public
 */
export interface IconAliases {
    /* Checked checkbox mark. */
    checkboxOn: IconAlias
    /* Indeterminate checkbox mark. */
    checkboxIndeterminate: IconAlias
    /* Pagination / dropdown previous/left chevron. */
    chevronLeft: IconAlias
    /* Pagination / dropdown next/right chevron. */
    chevronRight: IconAlias
    /* Downward chevron. */
    chevronDown: IconAlias
    /* Upward chevron. */
    chevronUp: IconAlias
    /* Dropdown open indicator. */
    menuDown: IconAlias
    /* Dropdown close indicator. */
    menuUp: IconAlias
    /* Success status icon. */
    check: IconAlias
    /* Danger / error status icon. */
    alertCircle: IconAlias
    /* Warning status icon. */
    alert: IconAlias
    /* Info status icon. */
    information: IconAlias
    /* Close / dismiss icon. */
    close: IconAlias
    /* Close circle icon. */
    closeCircle: IconAlias
    /* Eye / show-password icon. */
    eye: IconAlias
    /* Eye-off / hide-password icon. */
    eyeOff: IconAlias
    /* Light theme icon (sun). */
    themeLight: IconAlias
    /* Dark theme icon (moon). */
    themeDark: IconAlias
    /* Icon for matching the theme of the operating system (monitor). */
    themeSystem: IconAlias
    /* Icon for a theme of your own (palette). */
    themeCustom: IconAlias
    /* Additional user-defined aliases. */
    [key: string]: IconAlias
}

/*
 * Buefy configuration.
 *
 * @public
 */
export interface BuefyConfig {
    /*
     * Default container element.
     * Default value of `container` prop of `Dialog`, `Notification`,
     * `Snackbar`, and `Toast`.
     */
    defaultContainerElement?: string | null
    /*
     * Default icon pack name.
     * "mdi" by default.
     */
    defaultIconPack: string
    /*
     * Default icon component.
     * Default component that renders icons.
     * `<i>` by default.
     */
    defaultIconComponent?: string | null
    /*
     * Default icon for previous buttons.
     * "chevron-left" by default.
     */
    defaultIconPrev: string
    /*
     * Default icon for next buttons.
     * "chevron-right" by default.
     */
    defaultIconNext: string
    /*
     * Default locale.
     * Default locale of the browser by default.
     */
    defaultLocale?: string | string[] | null
    /*
     * Default confirm text on `Dialog`.
     * Default value of `confirm-text` prop of `Dialog`.
     */
    defaultDialogConfirmText?: string | null
    /*
     * Default cancel text on `Dialog`.
     * Default value of `cancel-text` prop of `Dialog`.
     */
    defaultDialogCancelText?: string | null
    /*
     * Default duration of `Snackbar` in milliseconds.
     * 3500 by default.
     */
    defaultSnackbarDuration: number
    /*
     * Default position of `Snackbar`.
     * "is-bottom-right" by default.
     */
    defaultSnackbarPosition?: NoticePosition | null
    /*
     * Default duration of `Toast` in milliseconds.
     * 2000 by default.
     */
    defaultToastDuration: number
    /*
     * Default position of `Toast`.
     * "is-top" by default.
     */
    defaultToastPosition?: NoticePosition | null
    /*
     * Default duration of `Notification` in milliseconds.
     * 2000 by default.
     */
    defaultNotificationDuration: number
    /*
     * Default position of `Notification`.
     * "is-top-right" by default.
     */
    defaultNotificationPosition?: NoticePosition | null
    /*
     * Default type of `Tooltip`.
     * "is-primary" by default.
     */
    defaultTooltipType: string
    /*
     * Default delay of `Tooltip` in milliseconds.
     * No delay by default.
     */
    defaultTooltipDelay?: number | null
    /*
     * Default delay of `Tooltip` to close in milliseconds.
     * No delay by default.
     */
    defaultTooltipCloseDelay?: number | null
    /*
     * Default delay of `Sidebar` in milliseconds.
     * No delay by default.
     */
    defaultSidebarDelay?: number | null
    /*
     * Default autocomplete attribute of `Input`.
     * "on" by default.
     */
    defaultInputAutocomplete: string
    /*
     * Default date formatter.
     * Default function that `dateFormatter` prop of `Datepicker` uses.
     * Buefy provides a default implementation if omitted.
     */
    defaultDateFormatter?: ((date: Date) => string) | null
    /*
     * Default date parser.
     * Default function that `dateParser` prop of `Datepicker` uses.
     * Buefy provides a default implementation if omitted.
     */
    defaultDateParser?: ((date: string) => Date | null) | null
    /*
     * Default date creator.
     * Default function that `dateCreator` prop of `Datepicker` uses.
     * Buefy provides a default implementation if omitted.
     */
    defaultDateCreator?: (() => Date) | null
    /*
     * Default time creator.
     * Default function that `timeCreator` prop of `Clockpicker` and
     * `Timepicker` uses.
     * Buefy provides a default implementation if omitted.
     */
    defaultTimeCreator?: (() => Date) | null
    /*
     * Default day names.
     * Default value of `day-names` prop of `Datepicker`.
     * Retrieves from the default locale by default.
     */
    defaultDayNames?: string[] | null
    /*
     * Default month names.
     * Default value of `month-names` prop of `Datepicker`.
     * Retrieves from the default locale by default.
     */
    defaultMonthNames?: string[] | null
    /*
     * Default first day of week.
     * Default value of `first-day-of-week` prop of `Datepicker`.
     * 0 (Sunday) by default.
     */
    defaultFirstDayOfWeek?: number | null
    /*
     * Default unselectable days of week.
     * Default value of `unselectable-days-of-week` prop of `Datepicker`.
     * No unselectable days of week if omitted.
     */
    defaultUnselectableDaysOfWeek?: number[] | null
    /*
     * Default time formatter.
     * Default function that `timeFormatter` prop of `Clockpicker` and
     * `Timepicker` uses.
     * Buefy provides a default implementation if omitted.
     */
    defaultTimeFormatter?: ((date: Date) => string) | null
    /*
     * Default time parser.
     * Default function that `timeParser` prop of `Clockpicker` and
     * `Timepicker` uses.
     * Buefy provides a default implementation if omitted.
     */
    defaultTimeParser?: ((date: string) => Date | null) | null
    /*
     * Default datetime formatter used by `Datetimepicker`.
     */
    defaultDatetimeFormatter?: ((date: Date) => string) | null
    /*
     * Default datetime parser used by `Datetimepicker`.
     */
    defaultDatetimeParser?: ((date: string) => Date | null) | null
    /*
     * Default datetime creator.
     * Default function that `datetimeCreator` prop of `Datetimepicker` uses.
     */
    defaultDatetimeCreator?: ((date: Date) => Date) | null
    /*
     * Default "Hours" label on `Clockpicker`.
     */
    defaultClockpickerHoursLabel?: string | null
    /*
     * Default "Minutes" label on `Clockpicker`.
     */
    defaultClockpickerMinutesLabel?: string | null
    /*
     * Default accessible name of `Pagination`. Without it, `texts` has the name.
     */
    defaultPaginationAriaLabel?: string | null
    /*
     * Default accessible name of the next page button on `Pagination`.
     */
    defaultPaginationAriaNextLabel?: string | null
    /*
     * Default accessible name of the previous page button on `Pagination`.
     */
    defaultPaginationAriaPreviousLabel?: string | null
    /*
     * Default accessible name of `ThemeSwitcher`.
     * "Color theme" by default.
     */
    defaultThemeSwitcherLabel: string
    /*
     * Default accessible name of the light option on `ThemeSwitcher`.
     * "Light theme" by default.
     */
    defaultThemeSwitcherLightLabel: string
    /*
     * Default accessible name of the dark option on `ThemeSwitcher`.
     * "Dark theme" by default.
     */
    defaultThemeSwitcherDarkLabel: string
    /*
     * Default accessible name of the option on `ThemeSwitcher` that follows the
     * operating system.
     * "Match system theme" by default.
     */
    defaultThemeSwitcherSystemLabel: string
    /*
     * Default themes of `ThemeSwitcher`: names, or objects with a label and an icon.
     * `['light', 'dark', 'system']` by default.
     */
    defaultThemeSwitcherThemes: (string | ThemeSwitcherTheme)[]
    /*
     * Default color formatter.
     * Default function that the `colorFormatter` prop of `Colorpicker` calls.
     * Buefy provides a default implementation if omitted.
     */
    defaultColorFormatter?: ((color: Color) => string) | null
    /*
     * Default color parser.
     * Default function that the `colorParser` prop of `Colorpicker` calls.
     * Buefy provides a default implementation if omitted.
     */
    defaultColorParser?: ((color: string) => Color | null) | null
    /*
     * Default cancellable options of `Modal`.
     * `['escape', 'x', 'outside', 'button']` by default.
     */
    defaultModalCanCancel: ModalCancellableOption[]
    /*
     * Default scroll behavior of `Modal`.
     * Default value of `scroll` prop of `Modal` and `Sidebar`.
     * 'clip' by default.
     */
    defaultModalScroll?: ModalScrollOption | null
    /*
     * Default mobile native behavior of `Datepicker`.
     * Default value of `mobile-native` prop of `Datepicker`.
     * `true` by default.
     */
    defaultDatepickerMobileNative: boolean
    /*
     * Default mobile native behavior of `Timepicker`.
     * Default value of `mobile-native` prop of `Timepicker`.
     * `true` by default.
     */
    defaultTimepickerMobileNative: boolean
    /*
     * Default mobile modal behavior of `Timepicker`.
     * Default value of `mobile-modal` prop of `Timepicker`.
     * `true` by default.
     */
    defaultTimepickerMobileModal: boolean
    /*
     * Default queue behavior of `Notice`.
     * Default value of `queue` prop of `Notice`.
     * `true` by default.
     */
    defaultNoticeQueue: boolean
    /*
     * Default counter behavior of `Input`.
     * Default value of `has-counter` prop of `Input`.
     * `true` by default.
     */
    defaultInputHasCounter: boolean
    /*
     * Whether `class`, `style`, and `id` are applied to the root element in
     * components that are affected by Vue 3 change in fallthgourh beahvior.
     * See: https://github.com/ntohq/buefy-next/issues/16
     */
    defaultCompatFallthrough: boolean
    /**
     * Whether the `id` of a form component goes to its native element, such as the `<input>`, while
     * `class` and `style` stay on the root element.
     * Default value of the `id-on-input` prop of the form components.
     * `false` by default.
     */
    defaultIdOnInput: boolean
    /*
     * Default counter behavior of `Taginput`.
     * Default value of `has-counter` prop of `Taginput`.
     * `true` by default.
     */
    defaultTaginputHasCounter: boolean
    /*
     * Default HTML5 validation behavior of `Input`.
     * Default value of `use-html5-validation` prop of form controls.
     * `true` by default.
     */
    defaultUseHtml5Validation: boolean
    /*
     * Default mobile modal behavior of `Dropdown`.
     * Default value of `mobile-modal` prop of `Dropdown`.
     * `true` by default.
     */
    defaultDropdownMobileModal: boolean
    /*
     * Whether the arrow keys move between the items of `Dropdown`.
     * Default value of `keyboard-navigation` prop of `Dropdown`.
     * `true` by default.
     */
    defaultDropdownKeyboardNavigation: boolean
    /*
     * Whether the items and the trigger of `Dropdown` get roles that fit its `aria-role`.
     * Default value of `automatic-roles` prop of `Dropdown`.
     * `true` by default.
     */
    defaultDropdownAutomaticRoles: boolean
    /*
     * Whether `Dropdown`, the pickers, `Autocomplete` and `Taginput` leave out the content of a
     * closed menu until it opens for the first time. Default value of their `render-on-open` prop.
     * `false` by default.
     */
    defaultRenderOnOpen: boolean
    /*
     * Default label position of `Field`.
     * Default value of `label-position` prop of `Field`.
     * `null` by default.
     */
    defaultFieldLabelPosition?: FieldLabelPosition | null
    /*
     * Default years range of `Datepicker`.
     * Default value of `years-range` prop of `Datepicker`.
     * `[-100, 10]` by default.
     */
    defaultDatepickerYearsRange: [number, number]
    /*
     * Default nearby month days behavior of `Datepicker`.
     * Default value of `nearby-month-days` prop of `Datepicker`.
     * `true` by default.
     */
    defaultDatepickerNearbyMonthDays: boolean
    /*
     * Default nearby selectable month days behavior of `Datepicker`.
     * Default value of `nearby-selectable-month-days` prop of `Datepicker`.
     * `false` by default.
     */
    defaultDatepickerNearbySelectableMonthDays: boolean
    /*
     * Default show week number behavior of `Datepicker`.
     * Default value of `show-week-number` prop of `Datepicker`.
     * `false` by default.
     */
    defaultDatepickerShowWeekNumber: boolean
    /*
     * Default week number clickable behavior of `Datepicker`.
     * Default value of `week-number-clickable` prop of `Datepicker`.
     * `false` by default.
     */
    defaultDatepickerWeekNumberClickable: boolean
    /*
     * Default mobile modal behavior of `Datepicker`.
     * Default value of `mobile-modal` prop of `Datepicker` and `Clockpicker`.
     * `true` by default.
     */
    defaultDatepickerMobileModal: boolean
    /*
     * Default trap focus behavior of `Modal`.
     * Default value of `trap-focus` prop of `Colorpicker`, `Datepicker`,
     * `Dialog`, `Dropdown`, and `Modal`.
     * `true` by default.
     */
    defaultTrapFocus: boolean
    /*
     * Default autofocus behavior of `Modal`.
     * Default value of `autoFocus` prop of `Modal`.
     * `true` by default.
     */
    defaultAutoFocus: boolean
    /*
     * Default rounded flag for `Button`.
     * Default value of `rounded` prop of `Button`.
     * `false` by default.
     */
    defaultButtonRounded: boolean
    /*
     * Default rounded flag for `Switch`.
     * Default value of `rounded` prop of `Switch`.
     * `true` by default.
     */
    defaultSwitchRounded: boolean
    /*
     * Default interval of `Carousel` in milliseconds.
     * 3500 by default.
     */
    defaultCarouselInterval: number
    /*
     * Default expanded flag for `Tabs`.
     * Default value of `expanded` prop of `Tabs`.
     * `false` by default.
     */
    defaultTabsExpanded: boolean
    /*
     * Default animated flag for `Tabs`.
     * Default value of `animated` prop of `Tabs`.
     * `true` by default.
     */
    defaultTabsAnimated: boolean
    /*
     * Default class(es) applied to tab elements in `Tabs`.
     * `null` by default.
     */
    defaultTabsType?: VueClassAttribute | null
    /*
     * Default status icon flag for form controls (`Input`).
     * `true` by default.
     */
    defaultStatusIcon: boolean
    /*
     * Default promise behavior of programmatically opened `Dialog`.
     * Programmatically opened `Dialog`s return a `Promise` that resolves
     * when the `Dialog` is closed, if this config is `true`.
     * `false` by default.
     */
    defaultProgrammaticPromise: boolean
    /*
     * Default tags for link elements.
     * The following tags are accepted by default:
     * - a
     * - button
     * - input
     * - router-link
     * - nuxt-link
     * - n-link
     * - RouterLink
     * - NuxtLink
     * - NLink
     */
    defaultLinkTags: string[]
    /*
     * Default fallback extension or location for WebP images.
     * It is interpretted as an extension, if it starts with a dot (".").
     * Other strings are interpretted as paths to substitute images.
     * No fallback by default.
     */
    defaultImageWebpFallback?: string | null
    /*
     * Default lazy loading behavior of `Image`.
     * Default value of `lazy` prop of `Image`.
     * `true` by default.
     */
    defaultImageLazy: boolean
    /*
     * Default responsive behavior of `Image`.
     * Default value of `responsive` prop of `Image`.
     * `true` by default.
     */
    defaultImageResponsive: boolean
    /*
     * Default ratio of `Image`.
     * Default value of `ratio` prop of `Image`.
     * No ration is applied by default.
     */
    defaultImageRatio?: number | null
    /*
     * Default srcset formatter of `Image`.
     * Default function that `srcset-formatter` prop of `Image` uses.
     * Buefy provides a default implementation if omitted.
     */
    defaultImageSrcsetFormatter?: ((src: string, size: number) => string) | null
    /*
     * Default tag of `Breadcrumb` items.
     * Default value of `tag` prop of `BreadcrumbItem`.
     * "a" by default.
     */
    defaultBreadcrumbTag: string
    /*
     * Default alignment of `Breadcrumb`.
     * Default value of `align` prop of `Breadcrumb`.
     * "is-left" by default.
     */
    defaultBreadcrumbAlign: string
    /*
     * Default separator of `Breadcrumb`.
     * Default value of `separator` prop of `Breadcrumb`.
     * No separator (an empty string) by default.
     */
    defaultBreadcrumbSeparator: string
    /*
     * Default size of `Breadcrumb`.
     * Default value of `size` prop of `Breadcrumb`.
     * "is-medium" by default.
     */
    defaultBreadcrumbSize: string
    /*
     * Custom icon packs.
     * No custom icon packs by default.
     */
    customIconPacks?: Record<string, IconPack> | null
    /*
     * Named icon aliases.
     * Overrides specific entries in the default alias set.
     * No overrides by default.
     */
    iconAliases?: Partial<IconAliases> | null
    /**
     * The adapters that connect icon sources to Buefy: one, or a list that is asked in order.
     *
     * @remarks
     * An adapter answers for the icons that it has. For the others, the next one is asked, and at
     * the end the icon packs and aliases above, so nothing changes without this option. Use
     * `buefyIcons` to show Buefy's own icons without an icon font.
     */
    icons?: IconAdapter | IconAdapter[] | null
    /**
     * The texts of Buefy in the language of the app, or only the ones to change.
     *
     * @remarks
     * Props and the options for a single text, such as `defaultDialogConfirmText`, win over these.
     * English by default. The names of days and months follow `defaultLocale`.
     */
    texts?: BuefyTextOptions | null
    /**
     * What `defineCssAdapter()` made: it gives the classes of each part, so that another CSS
     * framework can give the look in place of Bulma. Or a list of them: for each part, the first
     * answer counts.
     *
     * @remarks
     * Experimental: this can change in a minor version. Only some components ask it for now, see
     * `CssPartStates`. Without it, Buefy uses the classes of Bulma.
     *
     * Set it before the app is mounted. A component that is already on the page keeps its classes
     * until its own state changes.
     */
    cssAdapter?: DefinedCssAdapter | (DefinedCssAdapter | false | null | undefined)[] | null
}

let config: BuefyConfig = {
    defaultContainerElement: null,
    defaultIconPack: 'mdi',
    defaultIconComponent: null,
    defaultIconPrev: 'chevron-left',
    defaultIconNext: 'chevron-right',
    defaultLocale: undefined,
    defaultDialogConfirmText: null,
    defaultDialogCancelText: null,
    defaultSnackbarDuration: 3500,
    defaultSnackbarPosition: null,
    defaultToastDuration: 2000,
    defaultToastPosition: null,
    defaultNotificationDuration: 2000,
    defaultNotificationPosition: null,
    defaultTooltipType: 'is-primary',
    defaultTooltipDelay: null,
    defaultTooltipCloseDelay: null,
    defaultSidebarDelay: null,
    defaultInputAutocomplete: 'on',
    defaultDateFormatter: null,
    defaultDateParser: null,
    defaultDateCreator: null,
    defaultTimeCreator: null,
    defaultDayNames: null,
    defaultMonthNames: null,
    defaultFirstDayOfWeek: null,
    defaultUnselectableDaysOfWeek: null,
    defaultTimeFormatter: null,
    defaultTimeParser: null,
    defaultDatetimeFormatter: null,
    defaultDatetimeParser: null,
    defaultDatetimeCreator: null,
    defaultClockpickerHoursLabel: null,
    defaultClockpickerMinutesLabel: null,
    defaultPaginationAriaLabel: null,
    defaultPaginationAriaNextLabel: null,
    defaultPaginationAriaPreviousLabel: null,
    defaultThemeSwitcherLabel: 'Color theme',
    defaultThemeSwitcherLightLabel: 'Light theme',
    defaultThemeSwitcherDarkLabel: 'Dark theme',
    defaultThemeSwitcherSystemLabel: 'Match system theme',
    defaultThemeSwitcherThemes: ['light', 'dark', 'system'],
    defaultColorFormatter: null,
    defaultColorParser: null,
    defaultModalCanCancel: ['escape', 'x', 'outside', 'button'],
    defaultModalScroll: null,
    defaultDatepickerMobileNative: true,
    defaultTimepickerMobileNative: true,
    defaultTimepickerMobileModal: true,
    defaultNoticeQueue: true,
    defaultInputHasCounter: true,
    defaultCompatFallthrough: true,
    defaultIdOnInput: false,
    defaultTaginputHasCounter: true,
    defaultUseHtml5Validation: true,
    defaultDropdownMobileModal: true,
    defaultDropdownKeyboardNavigation: true,
    defaultDropdownAutomaticRoles: true,
    defaultRenderOnOpen: false,
    defaultFieldLabelPosition: null,
    defaultDatepickerYearsRange: [-100, 10],
    defaultDatepickerNearbyMonthDays: true,
    defaultDatepickerNearbySelectableMonthDays: false,
    defaultDatepickerShowWeekNumber: false,
    defaultDatepickerWeekNumberClickable: false,
    defaultDatepickerMobileModal: true,
    defaultTrapFocus: true,
    defaultAutoFocus: true,
    defaultButtonRounded: false,
    defaultSwitchRounded: true,
    defaultCarouselInterval: 3500,
    defaultTabsExpanded: false,
    defaultTabsAnimated: true,
    defaultTabsType: null,
    defaultStatusIcon: true,
    defaultProgrammaticPromise: false,
    defaultLinkTags: [
        'a',
        'button',
        'input',
        'router-link',
        'nuxt-link',
        'n-link',
        'RouterLink',
        'NuxtLink',
        'NLink',
    ],
    defaultImageWebpFallback: null,
    defaultImageLazy: true,
    defaultImageResponsive: true,
    defaultImageRatio: null,
    defaultImageSrcsetFormatter: null,
    defaultBreadcrumbTag: 'a',
    defaultBreadcrumbAlign: 'is-left',
    defaultBreadcrumbSeparator: '',
    defaultBreadcrumbSize: 'is-medium',
    customIconPacks: null,
    iconAliases: null,
    icons: null,
    texts: null,
    cssAdapter: null,
}

/*
 * {@link BuefyConfig} with all the properties optional.
 *
 * @public
 */
export type BuefyConfigOptions = Partial<BuefyConfig>

export { config as default }

export const setOptions = (options: BuefyConfig) => {
    config = options
}

export const setVueInstance = (Vue: App) => {
    VueInstance = Vue
}

export let VueInstance: App | undefined
