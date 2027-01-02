import { inject } from 'vitest'

import { withoutClasses } from './without-classes'

import type { CssPartName, CssPartStates } from '../src'

/** The class that each part has without an adapter. Two parts can have the same one. */
const bulmaParts: Record<CssPartName, string> = {
    badge: '.b-badge',
    'badge.mark': '.b-badge-badge',
    breadcrumb: '.breadcrumb',
    'breadcrumb.list': '.breadcrumb > ul',
    'breadcrumb.item': '.breadcrumb > ul > li',
    'breadcrumb.link': '.breadcrumb > ul > li > *',
    button: '.button',
    icon: '.icon',
    image: '.b-image-wrapper',
    'image.img': 'img:not(.placeholder)',
    'image.placeholder': 'img.placeholder',
    field: '.field',
    'field.label-column': '.field-label',
    'field.label': '.label',
    'field.body': '.field-body',
    'field.group': '.field',
    'field.message': '.help',
    'input.control': '.control',
    input: '.input',
    'input.icon': '.icon',
    'input.counter': '.counter',
    'select.control': '.control',
    'select.box': '.select',
    select: 'select',
    'select.icon': '.icon',
    checkbox: '.checkbox',
    'checkbox.input': 'input',
    'checkbox.check': '.check',
    'checkbox.label': '.control-label',
    radio: '.radio',
    'radio.input': 'input',
    'radio.check': '.check',
    'radio.label': '.control-label',
    switch: '.switch',
    'switch.input': 'input',
    'switch.check': '.check',
    'switch.label': '.control-label',
    'checkbox-button.control': '.control',
    'checkbox-button': '.b-checkbox',
    'checkbox-button.input': 'input',
    'radio-button.control': '.control',
    'radio-button': '.b-radio',
    'radio-button.input': 'input',
    numberinput: '.b-numberinput',
    'numberinput.control': '.control',
    'numberinput.button': '.button',
    dropdown: '.dropdown',
    'dropdown.trigger': '.dropdown-trigger',
    'dropdown.background': '.background',
    'dropdown.menu': '.dropdown-menu',
    'dropdown.content': '.dropdown-content',
    'dropdown.item': '.dropdown-item',
    'dropdown.divider': '.dropdown-divider',
    autocomplete: '.autocomplete.control',
    'autocomplete.menu': '.dropdown-menu',
    'autocomplete.content': '.dropdown-content',
    'autocomplete.header': '.dropdown-item.dropdown-header',
    'autocomplete.group': '.dropdown-item',
    'autocomplete.group-label': '.has-text-weight-bold',
    'autocomplete.option': '.dropdown-item',
    'autocomplete.empty': '.dropdown-item',
    'autocomplete.footer': '.dropdown-item.dropdown-footer',
    loading: '.loading-overlay',
    'loading.background': '.loading-background',
    'loading.icon': '.loading-icon',
    message: '.message',
    'message.header': '.message-header',
    'message.close': '.delete',
    'message.body': '.message-body',
    'message.row': '.media',
    'message.icon-column': '.media-left',
    'message.icon': '.icon',
    'message.content': '.media-content',
    'message.progress': '.progress-wrapper',
    clockpicker: '.b-clockpicker',
    'clockpicker.panel': '.card',
    'clockpicker.header': '.card-header',
    'clockpicker.title': '.b-clockpicker-header',
    'clockpicker.time': '.b-clockpicker-time',
    'clockpicker.period': '.b-clockpicker-period',
    'clockpicker.button': '.b-clockpicker-btn',
    'clockpicker.content': '.card-content',
    'clockpicker.body': '.b-clockpicker-body',
    'clockpicker.footer': '.b-clockpicker-footer',
    'clockpicker.face': '.b-clockpicker-face',
    'clockpicker.slider': '.b-clockpicker-face-slider',
    'clockpicker.dial': '.b-clockpicker-face-outer-ring',
    'clockpicker.hand': '.b-clockpicker-face-hand',
    'clockpicker.number': '.b-clockpicker-face-number',
    colorpicker: '.colorpicker',
    'colorpicker.value': '.color-name',
    'colorpicker.panel': '.dropdown-item',
    'colorpicker.header': '.colorpicker-header',
    'colorpicker.content': '.colorpicker-content',
    'colorpicker.footer': '.colorpicker-footer',
    'colorpicker.fields': '.colorpicker-fields',
    'colorpicker.triangle': '.b-colorpicker-triangle',
    'colorpicker.square': '.b-colorpicker-square',
    'colorpicker.hue-group': '.colorpicker-triangle-slider-hue',
    'colorpicker.hue': ':is(.colorpicker-triangle-hue, .colorpicker-square-slider-hue)',
    'colorpicker.hue-thumb': '.hue-range-thumb',
    'colorpicker.shade': ':is(.colorpicker-triangle-slider-sl, .colorpicker-square-slider-sl)',
    'colorpicker.shade-thumb': '.sl-range-thumb',
    'colorpicker.alpha': '.b-colorpicker-alpha-slider',
    'colorpicker.alpha-thumb': '.alpha-range-thumb',
    datepicker: '.datepicker',
    'datepicker.panel': '.dropdown-item',
    'datepicker.header': 'header.datepicker-header',
    'datepicker.navigation': '.pagination',
    'datepicker.navigation-button': ':is(.pagination-previous, .pagination-next)',
    'datepicker.navigation-icon': '.icon',
    'datepicker.selects': '.pagination-list',
    'datepicker.content': '.datepicker-content',
    'datepicker.footer': '.datepicker-footer',
    'datepicker.table': '.datepicker-table',
    'datepicker.weekdays': '.datepicker-table > .datepicker-header',
    'datepicker.weekday': '.datepicker-header > .datepicker-cell',
    'datepicker.body': '.datepicker-body',
    'datepicker.week': '.datepicker-row',
    'datepicker.week-number': '.is-week-number',
    'datepicker.day': '.datepicker-row > .datepicker-cell:not(.is-week-number)',
    'datepicker.months': '.datepicker-months',
    'datepicker.month': '.datepicker-months > .datepicker-cell',
    'datepicker.events': '.events',
    'datepicker.event': '.event',
    'datetimepicker.row': '.level',
    'datetimepicker.item': '.level-item',
    modal: '.modal',
    'modal.background': '.modal-background',
    'modal.content': '.modal-content',
    'modal.close': '.modal-close',
    notices: '.notices',
    notification: '.notification',
    'notification.close': '.delete',
    'notification.row': '.media',
    'notification.icon-column': '.media-left',
    'notification.icon': '.icon',
    'notification.content': '.media-content',
    'notification.text': '.text',
    'notification.progress': '.progress-wrapper',
    progress: '.progress-wrapper',
    'progress.native': '.progress',
    'progress.value': '.progress-value',
    'progress.bar': '.progress-bar',
    'progress.bar-value': '.progress-value',
    skeleton: '.b-skeleton',
    'skeleton.item': '.b-skeleton-item',
    snackbar: '.snackbar',
    'snackbar.text': '.text',
    'snackbar.action': '.action',
    'snackbar.button': '.button',
    tag: '.tag:not([role])',
    'tag.group': '.tags',
    'tag.text': '.tag > span:not(.icon)',
    'tag.close': ':is(.delete, .is-delete, .has-delete-icon)',
    taglist: '.tags',
    toast: '.toast',
    timepicker: '.timepicker',
    'timepicker.panel': '.dropdown-item',
    'timepicker.fields': '.dropdown-item > .field',
    'timepicker.select': '.control',
    'timepicker.separator': '.is-colon',
    'timepicker.footer': '.timepicker-footer',
}

/** The classes of states that are not `is-` and the name or value of the state. */
const bulmaStates: Record<string, string> = {
    'breadcrumb separator:arrow': 'has-arrow-separator',
    'breadcrumb separator:dot': 'has-dot-separator',
    'field labelPosition:on-border': 'is-floating-label',
    'field.group position:centered': 'is-grouped-centered',
    'icon type:primary': 'has-text-primary',
    'radio-button checked': 'is-selected',
    'switch passiveType:danger': 'is-danger-passive',
    'clockpicker.button selected': 'active',
    'clockpicker.number disabled': 'disabled',
    'clockpicker.number selected': 'active',
    'datepicker hasEvents': 'has-events',
    'datepicker.day disabled': 'is-unselectable',
    'datepicker.day hasEvent': 'has-event',
    // only if people can choose them
    'datepicker.day otherMonth': 'is-nearby',
    'datepicker.month disabled': 'is-unselectable',
    'datepicker.month hasEvent': 'has-event',
    'datepicker.content horizontal': 'content-horizontal-timepicker',
    'datepicker.footer horizontal': 'footer-horizontal-timepicker',
    'datepicker.navigation-button direction:next': 'pagination-next',
    'datepicker.navigation-button direction:previous': 'pagination-previous',
    'datepicker.panel horizontal': 'dropdown-horizontal-timepicker',
    'dropdown open': 'is-active',
    'dropdown mobileModal': 'is-mobile-modal',
    'dropdown.item selected': 'is-active',
    'field.group addons': 'has-addons',
    'field.group wrap': 'is-grouped-multiline',
    'input multiline': 'textarea',
    'loading fullPage': 'is-full-page',
    'modal inContainer': 'has-custom-container',
    'notices inContainer': 'has-custom-container',
    'numberinput compact': 'has-addons',
    'numberinput.control operation:minus': 'minus',
    'numberinput.control operation:plus': 'plus',
    'tag.close hasCloseIcon': 'has-delete-icon',
    'switch leftLabel': 'has-left-label',
    highlighted: 'is-hovered',
    rangeStart: 'is-first-selected',
    rangeMiddle: 'is-within-selected',
    rangeEnd: 'is-last-selected',
    hoveredRange: 'is-within-hovered-range',
    hoveredRangeStart: 'is-first-hovered',
    hoveredRangeMiddle: 'is-within-hovered',
    hoveredRangeEnd: 'is-last-hovered',
}

const hasAdapter = !!inject('cssAdapter')

/** A state that is `true`, or one with its value: `size:small`. */
type StateOf<State> = {
    [Key in keyof State & string]: State[Key] extends boolean ? Key : `${Key}:${string}`
}[keyof State & string]

/**
 * The class that a part has in a state, such as `stateClass('dropdown', 'open')`. Without an adapter
 * it is the one of Bulma, such as `is-active`.
 */
export function stateClass<Name extends CssPartName>(
    name: Name,
    state: StateOf<CssPartStates[Name]>,
): string {
    if (hasAdapter) return state.includes(':') ? state : `is:${state}`
    return bulmaStates[`${name} ${state}`] ?? bulmaStates[state] ?? `is-${state.split(':').pop()}`
}

/**
 * A selector for the elements of a part, such as `part('dropdown.item', 'selected')`. Without an
 * adapter it has the classes of Bulma, such as `.dropdown-item.is-active`.
 *
 * @remarks
 * Use it only for what Buefy renders. An element in the template of a test has its class whatever
 * the adapter says. A role or a label is better still, if the element has one.
 */
export function part<Name extends CssPartName>(
    name: Name,
    ...states: StateOf<CssPartStates[Name]>[]
): string {
    const classes = states.map((state) => stateClass(name, state))
    if (!hasAdapter) return [bulmaParts[name], ...classes].join('.')
    return [`part:${name}`, ...classes].map((mark) => `[class~="${mark}"]`).join('')
}

/** HTML to compare with the one that Buefy has without an adapter. With one, it has no classes. */
export const comparableHtml = (html: string) => (hasAdapter ? withoutClasses(html) : html)

/** Whether an element has no other class than the one of its part. With an adapter, it may. */
export const hasOnlyClassOf = (name: CssPartName, element: Element) =>
    hasAdapter || element.className === part(name).slice(1)

/** A selector for the elements of several parts, such as the menus of a dropdown and a taginput. */
export const anyPart = (...names: CssPartName[]) => `:is(${names.map((name) => part(name)).join()})`
