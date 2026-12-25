import axe from 'axe-core'
import { expect, it } from 'vitest'
import { nextTick } from 'vue'

import { mount } from './mount'
import './no-animations.css'
import { templateData, templates } from './templates'

/**
 * Problems to fix, as rules of axe (https://dequeuniversity.com/rules/axe/). Remove a rule
 * here with its fix. Don't add one for a new problem: fix the component, or the template if an
 * app has to give it a label.
 */
const known: Record<string, string[]> = {
    // the menu of an inline dropdown is always visible, but has `aria-hidden="true"`
    BColorpicker: ['aria-hidden-focus'],
    BDatepicker: ['aria-hidden-focus'],
    BDatetimepicker: ['aria-hidden-focus'],
    BDropdown: ['aria-hidden-focus'],
    BDropdownItem: ['aria-hidden-focus'],
    BTimepicker: ['aria-hidden-focus'],
    // buttons with only an icon have no name, unless the app sets one
    BMessage: ['button-name'],
    BNotification: ['button-name'],
    BNumberinput: ['button-name'],
    BPagination: ['link-name'],
    BPaginationButton: ['link-name'],
    BStepItem: ['aria-command-name'],
    BSteps: ['aria-command-name'],
    BTag: ['aria-command-name'],
    BTaginput: ['aria-command-name'],
    // also the checkboxes of the rows
    BTable: ['aria-command-name', 'label', 'link-name'],
    // the label of a field isn't connected to the input
    BField: ['label'],
    // `aria-modal` without a role
    BDialog: ['aria-allowed-attr'],
    BProgressBar: ['aria-progressbar-name'],
    BClockpicker: ['color-contrast'],
}

it.each(Object.keys(templates))('%s has only known accessibility problems', async (name) => {
    mount(`<main>${templates[name]}</main>`, templateData())
    await nextTick()
    const { violations } = await axe.run(document.body, {
        runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
    })
    const found = violations.map(({ id, help, nodes }) => ({ id, help, html: nodes[0].html }))
    const rules = known[name] ?? []
    expect(found.filter(({ id }) => !rules.includes(id))).toEqual([])
    // fixed: remove it from the list
    expect(rules.filter((rule) => !found.some(({ id }) => id === rule))).toEqual([])
})
