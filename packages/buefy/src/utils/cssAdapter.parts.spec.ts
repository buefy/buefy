import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, nextTick } from 'vue'
import type { App } from 'vue'

import Buefy, * as exported from '../index'
import type { CssAdapter, CssPartName, ModalProgrammatic } from '../index'
import { adapterCases } from '../../test-browser/adapter-cases'

/*
 * Finds elements that have a class of Buefy and are no part. With an adapter, they would have no
 * look, and nothing else notices that.
 */

/** Their elements with a class are all parts. */
const done: Record<string, string> = {
    BAutocomplete: 'autocomplete/Autocomplete',
    BButton: 'button/Button',
    BCheckbox: 'checkbox/Checkbox',
    BCheckboxButton: 'checkbox/CheckboxButton',
    BDropdown: 'dropdown/Dropdown',
    BDropdownItem: 'dropdown/DropdownItem',
    BField: 'field/Field',
    BIcon: 'icon/Icon',
    BInput: 'input/Input',
    BModal: 'modal/Modal',
    BNumberinput: 'numberinput/Numberinput',
    BRadio: 'radio/Radio',
    BRadioButton: 'radio/RadioButton',
    BSelect: 'select/Select',
    BSwitch: 'switch/Switch',
}

/** They keep the classes of Buefy, whatever the adapter says. Move one up with its parts. */
const notDoneYet = [
    ...['BBadge', 'BBreadcrumb', 'BBreadcrumbItem', 'BCarousel', 'BCarouselItem', 'BCarouselList'],
    ...['BClockpicker', 'BCollapse', 'BColorpicker', 'BDatepicker', 'BDatetimepicker', 'BDialog'],
    ...['BImage', 'BLoading', 'BMenu', 'BMenuItem', 'BMenuList', 'BMessage', 'BNavbar'],
    ...['BNavbarDropdown', 'BNavbarItem', 'BNotification', 'BOtpinput', 'BPagination'],
    ...['BPaginationButton', 'BProgress', 'BProgressBar', 'BRate', 'BSidebar', 'BSkeleton'],
    ...['BSlider', 'BSliderTick', 'BSnackbar', 'BStepItem', 'BSteps', 'BTabItem', 'BTable'],
    ...['BTableColumn', 'BTabs', 'BTag', 'BTaginput', 'BTaglist', 'BThemeSwitcher', 'BTimepicker'],
    ...['BToast', 'BTooltip', 'BTree', 'BUpload'],
]

/** An object and not a list, so that TypeScript reports a missing name. */
const allParts: Record<CssPartName, true> = {
    button: true,
    icon: true,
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
    select: true,
    'select.icon': true,
    checkbox: true,
    'checkbox.check': true,
    'checkbox.label': true,
    radio: true,
    'radio.check': true,
    'radio.label': true,
    switch: true,
    'switch.check': true,
    'switch.label': true,
    'checkbox-button.control': true,
    'checkbox-button': true,
    'radio-button.control': true,
    'radio-button': true,
    numberinput: true,
    'numberinput.control': true,
    'numberinput.button': true,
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
    modal: true,
    'modal.background': true,
    'modal.content': true,
    'modal.close': true,
}

const seen = new Set<string>()
const mark: CssAdapter = ({ name }) => {
    seen.add(name)
    return `part:${name}`
}

/**
 * Names that no adapter gives: the marks, Buefy's own that scripts need, the app's, those of an icon
 * font, and the ones of a transition.
 */
const KNOWN = /^(part:.+|b-.+|animation-content|own|mdi|mdi-.+|.+-(enter|leave)-(from|active|to))$/

const leftovers = () =>
    Array.from(document.body.querySelectorAll('[class]'), (element) =>
        [...element.classList]
            .filter((name) => !KNOWN.test(name))
            .map((name) => `${element.tagName.toLowerCase()}.${name}`),
    ).flat()

let app: App | undefined
const show = (template: string, adapter: CssAdapter | null = mark) => {
    const host = document.createElement('div')
    document.body.append(host)
    app = createApp({ template })
    app.use(Buefy, { cssAdapter: adapter })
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
        trigger.dispatchEvent(new MouseEvent('mouseenter'))
        trigger.click()
        vi.runOnlyPendingTimers()
        await nextTick()
        await nextTick()
        problems.push(...leftovers())
    }
    return problems
}

describe('the parts of the cssAdapter option', () => {
    it('lists every component as done or not', () => {
        const components = Object.keys(exported).filter((name) => /^B[A-Z]/.test(name))
        expect([...Object.keys(done), ...notDoneYet].sort()).toEqual(components.sort())
    })

    // also in branches that the cases below don't reach
    it.each([...Object.values(done), 'field/FieldBody'])(
        '%s has no class outside of a part in its template',
        (path) => {
            const source = readFileSync(
                join(import.meta.dirname, `../components/${path}.vue`),
                'utf8',
            )
            expect(source).toContain('buefyClass')
            expect(source.match(/\sclass="[^"]*"/g)).toBeNull()
        },
    )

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
        expect(Object.keys(allParts).filter((name) => !seen.has(name))).toEqual([])
    })

    it('leave the classes of the app in place', () => {
        const count = (template: string, adapter: CssAdapter | null) => {
            show(template, adapter)
            const found = document.body.querySelectorAll('.own').length
            app?.unmount()
            document.body.innerHTML = ''
            return found
        }
        const cases = adapterCases.filter((template) => template.includes('own'))
        expect(cases.length).toBeGreaterThan(100)
        for (const template of cases) {
            const before = count(template, null)
            expect(
                count(template, () => ''),
                template,
            ).toBe(before)
        }
    })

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
        const html = (adapter: CssAdapter | null) => {
            const host = show(`<b-input icon="home" /><b-modal model-value />`, adapter)
            const result = host.innerHTML
            app?.unmount()
            return result
        }
        expect(html(() => undefined)).toBe(html(null))
    })
})
