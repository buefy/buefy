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
    // the text "PM"
    BClockpicker: { 'color-contrast': 1 },
    // selects and arrows without a name
    BDatepicker: { 'link-name': 2, 'select-name': 2 },
    BDatetimepicker: { 'link-name': 2, 'select-name': 5 },
    BTimepicker: { 'select-name': 3 },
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

it('has no problems in invalid fields with a message', async () => {
    const controls = [
        '<b-input />',
        '<b-input /><b-select><option>A</option></b-select>',
        '<b-checkbox>A</b-checkbox>',
        '<b-radio native-value="a">A</b-radio><b-radio native-value="b">B</b-radio>',
        '<b-switch>A</b-switch>',
        '<b-upload>A</b-upload>',
        '<b-slider aria-label="A" />',
        '<b-rate aria-label="A" />',
        '<b-colorpicker />',
    ]
    const fields = controls.map(
        (control) => `<b-field label="Name" message="Wrong" type="is-danger">${control}</b-field>`,
    )
    mount(`<main>${fields.join('')}</main>`)
    await expect.poll(() => document.querySelectorAll('.help[id]').length).toBe(controls.length)
    const { violations } = await axe.run(document.body, {
        runOnly: { type: 'tag', values: ['cat.aria'] },
    })
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([])
})
