import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, nextTick } from 'vue'
import type { App } from 'vue'

import Buefy, * as exported from '../index'
import type { CssAdapterFunction, CssPartName, ModalProgrammatic } from '../index'
import { NOTICE_POSITIONS } from './config'
import { dragRow } from '../../test-adapters/drag-row'
import { adapterCases } from '../../test-browser/adapter-cases'

/*
 * Finds elements that have a class of Buefy and are no part. With an adapter, they would have no
 * look, and nothing else notices that.
 */

/** Their elements with a class are all parts. */
const done: Record<string, string> = {
    BAutocomplete: 'autocomplete/Autocomplete',
    BBadge: 'badge/Badge',
    BBreadcrumb: 'breadcrumb/Breadcrumb',
    BBreadcrumbItem: 'breadcrumb/BreadcrumbItem',
    BButton: 'button/Button',
    BCarousel: 'carousel/Carousel',
    BCarouselItem: 'carousel/CarouselItem',
    BCarouselList: 'carousel/CarouselList',
    BCheckbox: 'checkbox/Checkbox',
    BCheckboxButton: 'checkbox/CheckboxButton',
    BClockpicker: 'clockpicker/Clockpicker',
    BColorpicker: 'colorpicker/Colorpicker',
    BDatepicker: 'datepicker/Datepicker',
    BDatetimepicker: 'datetimepicker/Datetimepicker',
    BCollapse: 'collapse/Collapse',
    BDialog: 'dialog/Dialog',
    BDropdown: 'dropdown/Dropdown',
    BDropdownItem: 'dropdown/DropdownItem',
    BField: 'field/Field',
    BIcon: 'icon/Icon',
    BImage: 'image/Image',
    BInput: 'input/Input',
    BLoading: 'loading/Loading',
    BMessage: 'message/Message',
    BMenu: 'menu/Menu',
    BMenuItem: 'menu/MenuItem',
    BMenuList: 'menu/MenuList',
    BModal: 'modal/Modal',
    BNotification: 'notification/Notification',
    BNavbar: 'navbar/Navbar',
    BNavbarDropdown: 'navbar/NavbarDropdown',
    BNavbarItem: 'navbar/NavbarItem',
    BNumberinput: 'numberinput/Numberinput',
    BProgress: 'progress/Progress',
    BProgressBar: 'progress/ProgressBar',
    BPagination: 'pagination/Pagination',
    BPaginationButton: 'pagination/PaginationButton',
    BOtpinput: 'otpinput/Otpinput',
    BRadio: 'radio/Radio',
    BRadioButton: 'radio/RadioButton',
    BRate: 'rate/Rate',
    BSelect: 'select/Select',
    BSkeleton: 'skeleton/Skeleton',
    BSnackbar: 'snackbar/Snackbar',
    BSidebar: 'sidebar/Sidebar',
    BStepItem: '../utils/TabbedChildMixin.ts',
    BSteps: 'steps/Steps',
    BSlider: 'slider/Slider',
    BSliderTick: 'slider/SliderTick',
    BSwitch: 'switch/Switch',
    BTag: 'tag/Tag',
    BTaglist: 'tag/Taglist',
    BToast: 'toast/Toast',
    BTimepicker: 'timepicker/Timepicker',
    BTabItem: '../utils/TabbedChildMixin.ts',
    BTabs: 'tabs/Tabs',
    BThemeSwitcher: 'themeswitcher/ThemeSwitcher',
    BTooltip: 'tooltip/Tooltip',
    BTree: 'tree/Tree',
    BTable: 'table/Table',
    // it renders nothing itself: the table and its rows have the cells
    BTableColumn: 'table/Table',
    BTaginput: 'taginput/Taginput',
    BUpload: 'upload/Upload',
}

/** Components that only Buefy uses, inside of the ones above. */
const inner = [
    'clockpicker/ClockpickerFace',
    'colorpicker/ColorpickerAlphaSlider',
    'colorpicker/ColorpickerHSLRepresentationSquare',
    'colorpicker/ColorpickerHSLRepresentationTriangle',
    'datepicker/DatepickerMonth',
    'datepicker/DatepickerTable',
    'datepicker/DatepickerTableRow',
    'field/FieldBody',
    'navbar/NavbarBurger',
    'slider/SliderThumb',
    'table/TableBodyRow',
    'table/TableMobileSort',
    'table/TablePagination',
    'themeswitcher/ThemeSwitcherIcon.ts',
    'tree/TreeNode',
]
const doneFiles = [...Object.values(done), ...inner]

/** An object and not a list, so that TypeScript reports a missing name. */
const allParts: Record<CssPartName, true> = {
    badge: true,
    'badge.mark': true,
    breadcrumb: true,
    'breadcrumb.list': true,
    'breadcrumb.item': true,
    'breadcrumb.link': true,
    button: true,
    icon: true,
    image: true,
    'image.img': true,
    'image.placeholder': true,
    field: true,
    'field.label-column': true,
    'field.label': true,
    'field.body': true,
    'field.group': true,
    'field.message': true,
    'input.control': true,
    input: true,
    'input.icon': true,
    'input.counter': true,
    'select.control': true,
    'select.box': true,
    select: true,
    'select.icon': true,
    checkbox: true,
    'checkbox.input': true,
    'checkbox.check': true,
    'checkbox.label': true,
    radio: true,
    'radio.input': true,
    'radio.check': true,
    'radio.label': true,
    switch: true,
    'switch.input': true,
    'switch.check': true,
    'switch.label': true,
    'checkbox-button.control': true,
    'checkbox-button': true,
    'checkbox-button.input': true,
    'radio-button.control': true,
    'radio-button': true,
    'radio-button.input': true,
    numberinput: true,
    'numberinput.control': true,
    'numberinput.button': true,
    otpinput: true,
    'otpinput.input': true,
    'otpinput.cells': true,
    'otpinput.cell': true,
    rate: true,
    'rate.item': true,
    'rate.icon': true,
    'rate.half': true,
    'rate.half-icon': true,
    'rate.text': true,
    slider: true,
    'slider.track': true,
    'slider.fill': true,
    'slider.thumb-box': true,
    'slider.thumb': true,
    'slider.tick': true,
    'slider.tick-label': true,
    dropdown: true,
    'dropdown.trigger': true,
    'dropdown.background': true,
    'dropdown.menu': true,
    'dropdown.content': true,
    'dropdown.item': true,
    'dropdown.divider': true,
    autocomplete: true,
    'autocomplete.menu': true,
    'autocomplete.content': true,
    'autocomplete.header': true,
    'autocomplete.group': true,
    'autocomplete.group-label': true,
    'autocomplete.option': true,
    'autocomplete.empty': true,
    'autocomplete.footer': true,
    loading: true,
    'loading.background': true,
    'loading.icon': true,
    message: true,
    'message.header': true,
    'message.close': true,
    'message.body': true,
    'message.row': true,
    'message.icon-column': true,
    'message.icon': true,
    'message.content': true,
    'message.progress': true,
    clockpicker: true,
    'clockpicker.panel': true,
    'clockpicker.header': true,
    'clockpicker.title': true,
    'clockpicker.time': true,
    'clockpicker.period': true,
    'clockpicker.button': true,
    'clockpicker.content': true,
    'clockpicker.body': true,
    'clockpicker.footer': true,
    'clockpicker.face': true,
    'clockpicker.slider': true,
    'clockpicker.dial': true,
    'clockpicker.hand': true,
    'clockpicker.number': true,
    colorpicker: true,
    'colorpicker.value': true,
    'colorpicker.panel': true,
    'colorpicker.header': true,
    'colorpicker.content': true,
    'colorpicker.footer': true,
    'colorpicker.fields': true,
    'colorpicker.triangle': true,
    'colorpicker.square': true,
    'colorpicker.hue-group': true,
    'colorpicker.hue': true,
    'colorpicker.hue-thumb': true,
    'colorpicker.shade': true,
    'colorpicker.shade-thumb': true,
    'colorpicker.alpha': true,
    'colorpicker.alpha-thumb': true,
    datepicker: true,
    'datepicker.panel': true,
    'datepicker.header': true,
    'datepicker.navigation': true,
    'datepicker.navigation-button': true,
    'datepicker.navigation-icon': true,
    'datepicker.selects': true,
    'datepicker.content': true,
    'datepicker.footer': true,
    'datepicker.table': true,
    'datepicker.weekdays': true,
    'datepicker.weekday': true,
    'datepicker.body': true,
    'datepicker.week': true,
    'datepicker.week-number': true,
    'datepicker.day': true,
    'datepicker.months': true,
    'datepicker.month': true,
    'datepicker.events': true,
    'datepicker.event': true,
    'datetimepicker.row': true,
    'datetimepicker.item': true,
    dialog: true,
    'dialog.background': true,
    'dialog.card': true,
    'dialog.header': true,
    'dialog.title': true,
    'dialog.body': true,
    'dialog.layout': true,
    'dialog.icon-box': true,
    'dialog.icon': true,
    'dialog.content': true,
    'dialog.field': true,
    'dialog.control': true,
    'dialog.input': true,
    'dialog.error': true,
    'dialog.footer': true,
    'dialog.buttons': true,
    'dialog.button': true,
    taginput: true,
    'taginput.container': true,
    'taginput.autocomplete': true,
    'taginput.counter': true,
    modal: true,
    'modal.background': true,
    'modal.content': true,
    'modal.close': true,
    notices: true,
    notification: true,
    'notification.close': true,
    'notification.row': true,
    'notification.icon-column': true,
    'notification.icon': true,
    'notification.content': true,
    'notification.text': true,
    'notification.progress': true,
    progress: true,
    'progress.native': true,
    'progress.value': true,
    'progress.bar': true,
    'progress.bar-value': true,
    skeleton: true,
    'skeleton.item': true,
    snackbar: true,
    'snackbar.text': true,
    'snackbar.action': true,
    'snackbar.button': true,
    tag: true,
    'tag.group': true,
    'tag.text': true,
    'tag.close': true,
    taglist: true,
    toast: true,
    timepicker: true,
    'timepicker.panel': true,
    'timepicker.fields': true,
    'timepicker.select': true,
    'timepicker.separator': true,
    'timepicker.footer': true,
    carousel: true,
    'carousel.progress': true,
    'carousel.items': true,
    'carousel.item': true,
    'carousel.arrows': true,
    'carousel.arrow': true,
    'carousel.pause': true,
    'carousel.pause-label': true,
    'carousel.indicators': true,
    'carousel.indicator': true,
    'carousel.indicator-mark': true,
    'carousel-list': true,
    'carousel-list.slides': true,
    'carousel-list.slide': true,
    'carousel-list.arrows': true,
    'carousel-list.arrow': true,
    collapse: true,
    'collapse.trigger': true,
    'collapse.content': true,
    menu: true,
    'menu.list': true,
    'menu.label': true,
    'menu.item': true,
    'menu.link': true,
    'menu.submenu': true,
    navbar: true,
    'navbar.brand': true,
    'navbar.burger': true,
    'navbar.menu': true,
    'navbar.start': true,
    'navbar.end': true,
    'navbar.item': true,
    'navbar.dropdown': true,
    'navbar.dropdown-link': true,
    'navbar.dropdown-menu': true,
    pagination: true,
    'pagination.button': true,
    'pagination.icon': true,
    'pagination.control': true,
    'pagination.input': true,
    'pagination.info': true,
    'pagination.list': true,
    'pagination.ellipsis': true,
    sidebar: true,
    'sidebar.background': true,
    'sidebar.content': true,
    'sidebar.close': true,
    steps: true,
    'steps.nav': true,
    'steps.list': true,
    'steps.item': true,
    'steps.link': true,
    'steps.marker': true,
    'steps.details': true,
    'steps.title': true,
    'steps.content': true,
    'steps.panel': true,
    'steps.navigation': true,
    'steps.navigation-button': true,
    'steps.navigation-icon': true,
    tabs: true,
    'tabs.nav': true,
    'tabs.list': true,
    'tabs.item': true,
    'tabs.link': true,
    'tabs.content': true,
    'tabs.panel': true,
    'theme-switcher': true,
    'theme-switcher.option': true,
    'theme-switcher.input': true,
    'theme-switcher.icon': true,
    'theme-switcher.hidden-label': true,
    'theme-switcher.buttons': true,
    'theme-switcher.menu': true,
    tooltip: true,
    'tooltip.content': true,
    'tooltip.trigger': true,
    tree: true,
    'tree.empty': true,
    'tree.node': true,
    'tree.content': true,
    'tree.toggle': true,
    'tree.toggle-icon': true,
    'tree.checkbox': true,
    'tree.icon': true,
    'tree.label': true,
    'tree.error': true,
    'tree.error-icon': true,
    'tree.children': true,
    table: true,
    'table.wrapper': true,
    'table.table': true,
    'table.caption': true,
    'table.header-cell': true,
    'table.header-content': true,
    'table.sort-icon': true,
    'table.multi-sort': true,
    'table.multi-sort-icon': true,
    'table.multi-sort-remove': true,
    'table.subheading-row': true,
    'table.subheading-cell': true,
    'table.subheading-content': true,
    'table.search-cell': true,
    'table.search-content': true,
    'table.checkbox-cell': true,
    'table.row': true,
    'table.toggle-cell': true,
    'table.toggle-icon': true,
    'table.cell': true,
    'table.detail-row': true,
    'table.detail-content': true,
    'table.empty-row': true,
    'table.footer-row': true,
    'table.drag-image': true,
    'table.drag-table': true,
    'table.pagination': true,
    'table.pagination-start': true,
    'table.pagination-end': true,
    'table.pagination-item': true,
    'table.mobile-sort': true,
    'table.mobile-sort-group': true,
    'table.mobile-sort-control': true,
    'table.mobile-sort-button': true,
    'table.mobile-sort-icon': true,
    upload: true,
    'upload.dropzone': true,
    'upload.input': true,
}

const readSource = (path: string) =>
    readFileSync(
        join(import.meta.dirname, `../components/${path.endsWith('.ts') ? path : `${path}.vue`}`),
        'utf8',
    )

/** The names such as `is-rounded` that a component has in a text. */
const getNames = (source: string) =>
    Array.from(source.matchAll(/['"`\s]((?:is|has)-[a-z-]+)(?=['"`\s])/g), ([, name]) => name)

/** They are in the source for something else than the class of a part. */
const notOnParts = [
    // values of props that scripts read, and the start of a longer name
    ...[
        'is-auto',
        'is-auto-right',
        'is-auto-left',
        'is-success',
        'is-warning',
        'is-grouped-',
        'has-addons-',
    ],
    // on the page itself: the scroll lock, and the room for a fixed navbar
    ...['is-clipped-touch', 'has-navbar-fixed-top', 'has-spaced-navbar-fixed-top'],
    ...['has-navbar-fixed-bottom', 'has-spaced-navbar-fixed-bottom'],
]

/** Parts of a component with a native control, where `:disabled` says it. */
const nativelyDisabled = /^(checkbox|radio|switch|theme-switcher|upload)/

const seen = new Set<string>()
/** The classes that came with each state of each part. */
const classesOf = new Map<string, Set<string>>()
const mark: CssAdapterFunction = ({ name, state, classes }) => {
    seen.add(name)
    // `undefined` matters too
    const key = `${name} ${JSON.stringify(state, (_, value) => value ?? null)}`
    if (!classesOf.has(key)) classesOf.set(key, new Set())
    const told = classes.filter((item) => item !== 'is-disabled' || !nativelyDisabled.test(name))
    classesOf.get(key)!.add(told.sort().join(' '))
    return `part:${name}`
}

/**
 * Names that no adapter gives: the marks, Buefy's own that scripts need, the app's, those of an icon
 * font, and the ones of a transition.
 */
const KNOWN =
    /^(part:.+|b-.+|animation-content|own|mdi|mdi-.+|.+-(enter|leave)-(from|active|to)|fade(InDown|InUp|Out))$/

/** By these, all apps on the page find the elements that hold the notices. */
const FOR_NOTICES = ['notices', 'is-top', 'is-bottom']

/** Names without a style, and a second part: its classes could contradict those of the first. */
const leftovers = () =>
    Array.from(document.body.querySelectorAll('[class]'), (element) => {
        const { classList, tagName } = element
        const names = Array.from(classList)
        const shared = names.includes('part:notices') ? FOR_NOTICES : []
        const unknown = names.filter((name) => !KNOWN.test(name) && !shared.includes(name))
        const parts = names.filter((name) => name.startsWith('part:'))
        return [...unknown, ...parts.slice(1)].map((name) => `${tagName.toLowerCase()}.${name}`)
    }).flat()

let app: App | undefined
const show = (template: string, adapter: CssAdapterFunction | null = mark) => {
    const host = document.createElement('div')
    document.body.append(host)
    app = createApp({ template })
    app.use(Buefy, { cssAdapter: adapter && exported.defineCssAdapter(adapter) })
    app.config.warnHandler = (message) => {
        throw new Error(message)
    }
    app.mount(host)
    return host
}

afterEach(() => {
    app?.unmount()
    app = undefined
    document.body.innerHTML = ''
    vi.useRealTimers()
})

/** Brings the components into the states that no prop has. */
const use = async () => {
    const all = <T extends HTMLElement>(selector: string) =>
        Array.from(document.body.querySelectorAll<T>(selector))
    const send = (selector: string, event: Event) =>
        all(selector).forEach((element) => element.dispatchEvent(event))
    send('label', new MouseEvent('mousedown', { bubbles: true }))
    await nextTick()
    const problems = leftovers()
    for (const input of all('input, select, textarea')) {
        input.focus()
        await nextTick()
        problems.push(...leftovers())
        // through the header, the options and the footer
        for (let i = 0; i < 4; i++) {
            input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
            await nextTick()
        }
        problems.push(...leftovers())
    }
    for (const trigger of all('[aria-haspopup]')) {
        // a tap opens a menu that opens with the pointer
        trigger.dispatchEvent(new Event('touchstart'))
        trigger.dispatchEvent(new Event('touchend', { cancelable: true }))
        vi.runOnlyPendingTimers()
        await nextTick()
        problems.push(...leftovers())
        trigger.dispatchEvent(new MouseEvent('mouseenter'))
        trigger.click()
        vi.runOnlyPendingTimers()
        await nextTick()
        await nextTick()
        problems.push(...leftovers())
    }
    // the days between the start of a new range and the pointer, which can also be before the start
    const days = () => all('[class~="part:datepicker.day"][role], [class~="part:datepicker.month"]')
    const middle = Math.floor(days().length / 2)
    days()[middle]?.click()
    for (const end of [middle - 4, middle + 4]) {
        await nextTick()
        days()[end]?.dispatchEvent(new MouseEvent('mouseenter'))
        await nextTick()
        problems.push(...leftovers())
    }
    const clicked = ['menu.link', 'navbar.burger', 'navbar.dropdown-link', 'tree.toggle']
    send('[class~="part:carousel"]', new MouseEvent('mouseenter'))
    send('[class~="part:carousel-list.slides"]', new MouseEvent('mousedown', { bubbles: true }))
    for (const name of clicked) {
        send(`[class~="part:${name}"]`, new MouseEvent('click', { bubbles: true }))
    }
    // a tree waits for the children that it loads
    await vi.advanceTimersByTimeAsync(0)
    problems.push(...leftovers())
    send('[role="slider"]', new MouseEvent('mousedown', { bubbles: true }))
    await nextTick()
    problems.push(...leftovers())
    for (const row of all('tbody > [draggable="true"]')) {
        await dragRow(row)
        problems.push(...leftovers())
    }
    return problems
}

describe('the parts of the cssAdapter option', () => {
    it('exist for every component', () => {
        const components = Object.keys(exported).filter((name) => /^B[A-Z]/.test(name))
        expect(Object.keys(done).sort()).toEqual(components.sort())
    })

    // also in branches that the cases below don't reach
    it.each(doneFiles)('%s has no class outside of a part in its template', (path) => {
        const source = readSource(path)
        expect(source).toContain('buefyClass')
        // a name with `b-` stays, whatever the adapter says
        expect(source.match(/\sclass="(?!b-[a-z-]+")[^"]*"/g)).toBeNull()
    })

    it('cover every element with a class', async () => {
        vi.useFakeTimers()
        const problems: Record<string, string[]> = {}
        for (const template of adapterCases) {
            show(template)
            await nextTick()
            const found = [...leftovers(), ...(await use())]
            if (found.length) problems[template] = [...new Set(found)]
            app?.unmount()
            document.body.innerHTML = ''
        }
        expect(problems).toEqual({})

        // only code can open a modal in a part of the page
        show('<div id="box" />')
        const { $buefy } = app!.config.globalProperties
        const modal = $buefy.modal.open({ content: 'Text', container: '#box' })
        await nextTick()
        await nextTick()
        expect(leftovers()).toEqual([])
        modal.close()

        // and notices
        for (const kind of ['toast', 'snackbar', 'notification'] as const) {
            for (const position of NOTICE_POSITIONS) {
                for (const type of [undefined, 'is-info', 'is-danger is-light']) {
                    const container = position.includes('top') ? '#box' : undefined
                    const options = { position, type, container, message: 'A', cancelText: 'No' }
                    $buefy[kind].open({
                        ...options,
                        queue: false,
                        hasIcon: true,
                        progressBar: true,
                    })
                }
            }
        }
        await nextTick()
        await nextTick()
        expect(document.querySelectorAll('.notices > *')).toHaveLength(54)
        expect(leftovers()).toEqual([])

        expect(Object.keys(allParts).filter((name) => !seen.has(name))).toEqual([])

        // An adapter only reads the state. If the same one comes with other classes, it lacks what
        // these classes say.
        // First, whether the cases have all of them.
        const used = new Set(
            [...classesOf.values()].flatMap((set) => [...set].join(' ').split(' ')),
        )
        const written = doneFiles.flatMap((path) => getNames(readSource(path)))
        expect(written.length).toBeGreaterThan(50)
        const missing = written.filter((name) => !used.has(name) && !notOnParts.includes(name))
        expect(missing).toEqual([])
        const unclear = [...classesOf].filter(([, classes]) => classes.size > 1)
        expect(unclear.map(([state, classes]) => [state, ...classes])).toEqual([])
        // more than 4,000 templates, which takes long on a busy computer
    }, 300_000)

    it('leave the classes of the app in place', () => {
        const count = (template: string, adapter: CssAdapterFunction | null) => {
            show(template, adapter)
            const found = document.body.querySelectorAll('.own').length
            app?.unmount()
            document.body.innerHTML = ''
            return found
        }
        const cases = adapterCases.filter((template) => template.includes('own'))
        expect(cases.length).toBeGreaterThan(100)
        const lost = cases.filter((template) => count(template, () => '') !== count(template, null))
        expect(lost).toEqual([])
    }, 300_000)

    it('cover a modal that code opens', async () => {
        show('<i />')
        const { $buefy } = app!.config.globalProperties
        const modal: ReturnType<ModalProgrammatic['open']> = $buefy.modal.open({
            content: 'Text',
            customClass: 'own',
        })
        await nextTick()
        expect(document.querySelector('[role], .own')!.className).toContain('part:modal own')
        expect(leftovers()).toEqual([])
        modal.close()
    })

    it('replace nothing if the adapter has no answer', () => {
        const html = (adapter: CssAdapterFunction | null) => {
            const host = show(`<b-input icon="home" /><b-modal model-value />`, adapter)
            const result = host.innerHTML
            app?.unmount()
            return result
        }
        expect(html(() => undefined)).toBe(html(null))
    })
})
