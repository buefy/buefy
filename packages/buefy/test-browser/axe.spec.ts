import axe from 'axe-core'
import { expect, it } from 'vitest'

import { mount } from './mount'
import './no-animations.css'
import { templateData, templates } from './templates'

/**
 * Problems to fix: the rules of axe (https://dequeuniversity.com/rules/axe/), with the number
 * of elements. Update this list with a fix. Don't add a new problem: fix the component, or the
 * template if an app has to give it a label.
 */
const known: Record<string, Record<string, number>> = {
    // `aria-modal` without a role that supports it
    BDialog: { 'aria-allowed-attr': 1 },
    BDropdown: { 'aria-allowed-attr': 1 },
    BDropdownItem: { 'aria-allowed-attr': 1 },
    // the pickers have that dropdown too, and selects and arrows without a name
    BClockpicker: { 'aria-allowed-attr': 1, 'color-contrast': 1 },
    BColorpicker: { 'aria-allowed-attr': 1, 'aria-roles': 1, 'aria-valid-attr': 2 },
    BDatepicker: { 'aria-allowed-attr': 1, 'link-name': 2, 'select-name': 2 },
    BDatetimepicker: { 'aria-allowed-attr': 2, 'link-name': 2, 'select-name': 5 },
    BTimepicker: { 'aria-allowed-attr': 1, 'select-name': 3 },
    // buttons with only an icon have no name, unless the app sets one
    BMessage: { 'button-name': 1 },
    BNotification: { 'button-name': 1 },
    BNumberinput: { 'button-name': 2 },
    BPagination: { 'link-name': 2 },
    BPaginationButton: { 'link-name': 2 },
    BStepItem: { 'aria-command-name': 2 },
    BSteps: { 'aria-command-name': 2 },
    BTag: { 'aria-command-name': 1 },
    BTaginput: { 'aria-command-name': 2 },
    // also the checkboxes and the search field
    BTable: { 'aria-command-name': 2, label: 4, 'link-name': 2 },
    // the label of a field isn't connected to the input
    BField: { label: 1 },
}

it.each(Object.keys(templates))('%s has only known accessibility problems', async (name) => {
    mount(`<main>${templates[name]}</main>`, templateData())
    // axe skips the contrast of elements that are still invisible
    await expect.poll(() => document.querySelector('[class*="-enter-"]')).toBeNull()
    const { violations } = await axe.run(document.body, {
        runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
    })
    const found = Object.fromEntries(violations.map(({ id, nodes }) => [id, nodes.length]))
    const details = violations
        .flatMap(({ id, help, nodes }) => nodes.map(({ html }) => `${id}: ${help}\n    ${html}`))
        .join('\n')
    expect(found, `${details}`).toEqual(known[name] ?? {})
})
