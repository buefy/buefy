import { expect, vi } from 'vitest'
import { DOMWrapper, flushPromises } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'

import { control, testTrack } from '../testTrack'
import { steps } from './steps'

const BLINK = 'Farewell to the <blink> Tag'

/** How long the fake server of the last lesson takes. */
const DELAY = 1000

const body = new DOMWrapper(document.body)

const titles = (page: VueWrapper) =>
    page.findAll('tbody > tr:not(.is-empty)').map((row) => row.get('td').text())

/** Finds a button of a row by the name that a screen reader says. */
function button(page: VueWrapper, name: string) {
    const found = page
        .findAll<HTMLButtonElement>('tbody button')
        .find((element) => element.attributes('aria-label') === name)
    if (!found) throw new Error(`No button has the name "${name}"`)
    return found
}

/** As people press it who use a keyboard. The browser turns Enter into a click. */
async function press(target: Pick<DOMWrapper<HTMLElement>, 'element' | 'trigger'>) {
    target.element.focus()
    await target.trigger('click')
    await flushPromises()
}

/** Finds a button of a dialog, a snackbar or the modal by its text. */
function byText(text: string) {
    const found = body
        .findAll<HTMLButtonElement>('.modal button, .snackbar button')
        .find((element) => element.text() === text)
    if (!found) throw new Error(`No button has the text "${text}"`)
    return found
}

async function escape() {
    await body.trigger('keyup', { key: 'Escape' })
    await flushPromises()
}

/** Waits until something that closes is gone. */
async function closed() {
    await vi.advanceTimersByTimeAsync(300)
    await flushPromises()
}

const focused = () => document.activeElement?.getAttribute('aria-label')
const dialog = () => body.find('.dialog')
const snackbars = () => body.findAll('.snackbar')
const modal = () => body.find('[role="dialog"]')

async function edit(page: VueWrapper, title: string) {
    await press(button(page, `Edit ${title}`))
    await closed()
}

/** Presses Enter in the field, which sends the form. */
const submit = () => modal().get('form').trigger('submit')

const answer = async () => {
    await vi.advanceTimersByTimeAsync(DELAY)
    await closed()
}

const error = () => modal().find('[role="alert"]')

testTrack('ask-before-you-delete', steps, {
    '01-confirm': {
        'Click the bin of “Farewell to the <blink> Tag”. The dialog shows the whole title, with its “<blink>”. Choose “Keep”. The row is still there.':
            async (page) => {
                await press(button(page, `Delete ${BLINK}`))
                expect(dialog().get('.modal-card-body').text()).toBe(
                    `“${BLINK}” will be gone for good.`,
                )
                expect(dialog().attributes('role')).toBe('alertdialog')
                expect(dialog().attributes('aria-modal')).toBe('true')
                await press(byText('Keep'))
                await closed()
                expect(dialog().exists()).toBe(false)
                expect(titles(page)).toHaveLength(6)
            },
        'Click a bin and choose “Delete”. That row is gone.': async (page) => {
            await press(button(page, `Delete ${BLINK}`))
            await press(byText('Delete'))
            await closed()
            expect(titles(page)).toHaveLength(5)
            expect(titles(page)).not.toContain(BLINK)
        },
        'Press Tab until a bin has the focus, then Enter, then Esc. The row stays, and its bin has the focus again.':
            async (page) => {
                await press(button(page, `Delete ${BLINK}`))
                // Enter that is held down, or pressed too soon, must not delete
                expect(document.activeElement).toBe(byText('Keep').element)
                await escape()
                await closed()
                expect(titles(page)).toHaveLength(6)
                expect(focused()).toBe(`Delete ${BLINK}`)
            },
        'Press Enter, Tab and Enter. The row is gone, and the bin of the next row has the focus.':
            async (page) => {
                for (const title of titles(page)) {
                    const next = titles(page)[titles(page).indexOf(title) + 1]
                    await press(button(page, `Delete ${title}`))
                    await press(byText('Delete'))
                    await closed()
                    // Without rows, the table itself says that there are none
                    expect(focused()).toBe(next ? `Delete ${next}` : 'Throwbacks')
                }
                expect(page.text()).toContain('There are no throwbacks.')
            },
    },

    '02-undo': {
        'Click the bin of the third row. It is gone at once, and a message with “Undo” appears.':
            async (page) => {
                await press(button(page, `Delete ${BLINK}`))
                expect(titles(page)).not.toContain(BLINK)
                expect(snackbars()[0].get('.text').text()).toBe(`Deleted “${BLINK}”`)
                expect(dialog().exists()).toBe(false)
            },
        'Click “Undo”. The row is back in the third place.': async (page) => {
            const before = titles(page)
            // Two rows, taken back in the order in which only their marks are right
            await press(button(page, `Delete ${before[2]}`))
            await press(button(page, `Delete ${before[3]}`))
            expect(snackbars()).toHaveLength(2)
            for (const snackbar of snackbars().reverse()) {
                await press(snackbar.get<HTMLElement>('.action button'))
            }
            await closed()
            expect(titles(page)).toEqual(before)
            expect(snackbars()).toHaveLength(0)
        },
        'Press Tab until a bin has the focus, then Enter. “Undo” has the focus. Press Enter again: the row is back, and its bin has the focus.':
            async (page) => {
                await press(button(page, `Delete ${BLINK}`))
                expect(document.activeElement).toBe(byText('Undo').element)
                await press(byText('Undo'))
                await closed()
                expect(titles(page)[2]).toBe(BLINK)
                expect(focused()).toBe(`Delete ${BLINK}`)
            },
        'Delete a row and wait ten seconds. The message goes away by itself, and the bin of the next row has the focus.':
            async (page) => {
                const next = titles(page)[3]
                await press(button(page, `Delete ${BLINK}`))
                await vi.advanceTimersByTimeAsync(9000)
                expect(snackbars()).toHaveLength(1)

                // One that closes must not take the focus from another one
                await press(button(page, `Delete ${titles(page)[0]}`))
                await vi.advanceTimersByTimeAsync(1500)
                expect(snackbars()).toHaveLength(1)
                expect(document.activeElement).toBe(byText('Undo').element)

                await vi.advanceTimersByTimeAsync(9000)
                expect(snackbars()).toHaveLength(0)
                expect(titles(page)).toHaveLength(4)
                expect(focused()).toMatch(/^Delete /)

                await press(button(page, `Delete ${next}`))
                const after = titles(page)[1]
                await vi.advanceTimersByTimeAsync(11000)
                expect(focused()).toBe(`Delete ${after}`)
            },
    },

    '03-edit-in-a-modal': {
        'Click a pencil, change the title and press Enter. The row has the new title.': async (
            page,
        ) => {
            await edit(page, BLINK)
            expect(modal().attributes('aria-label')).toBe('Edit the throwback')
            expect(document.activeElement).toBe(control(page, 'Title').element)
            await control(page, 'Title').setValue('A <b>new</b> title')
            await submit()
            await closed()
            expect(modal().exists()).toBe(false)
            expect(titles(page)[2]).toBe('A <b>new</b> title')
            expect(focused()).toBe('Edit A <b>new</b> title')
        },
        'Click a pencil, change the year and click “Cancel”. The row is as it was. Open it again: the form has the old year too.':
            async (page) => {
                const row = () => page.findAll('tbody > tr')[2].text()
                const before = row()
                await edit(page, BLINK)
                await control(page, 'Year').setValue('2014')
                await press(byText('Cancel'))
                await closed()
                expect(row()).toBe(before)
                expect(focused()).toBe(`Edit ${BLINK}`)

                // The next time, the form has the values of the row again
                await edit(page, BLINK)
                expect(control(page, 'Year').element.value).toBe('2013')
                await control(page, 'Year').setValue('2014')
                await submit()
                expect(row()).toContain('2014')
            },
        'Open the modal and press Tab many times. The focus stays in the modal.': async (page) => {
            await edit(page, BLINK)
            const last = modal().get<HTMLElement>('.modal-close')
            last.element.focus()
            await last.trigger('keydown', { key: 'Tab' })
            expect(document.activeElement).toBe(control(page, 'Title').element)
            await control(page, 'Title').trigger('keydown', { key: 'Tab', shiftKey: true })
            expect(document.activeElement).toBe(last.element)
        },
        'Press Esc. The modal closes, and the pencil that opened it has the focus.': async (
            page,
        ) => {
            await edit(page, BLINK)
            await escape()
            await closed()
            expect(modal().exists()).toBe(false)
            expect(focused()).toBe(`Edit ${BLINK}`)
        },
    },

    '04-when-it-fails': {
        'Click a pencil, change the title and press Enter. “Save” shows a spinner for a second, then the row has the new title.':
            async (page) => {
                await edit(page, BLINK)
                await control(page, 'Title').setValue('New')
                await submit()
                expect(byText('Save').classes()).toContain('is-loading')
                expect(modal().get('[role="status"]').text()).toBe('Saving…')
                expect(titles(page)[2]).toBe(BLINK)
                // Enter works on a loading button. A second request would fail
                await submit()
                await answer()
                expect(modal().exists()).toBe(false)
                expect(titles(page)[2]).toBe('New')
                expect(focused()).toBe('Edit New')
                await answer()
                expect(titles(page)[2]).toBe('New')
            },
        'Do it again. This time a red message appears in the modal, and your text is still there. The row has not changed.':
            async (page) => {
                await fail(page)
                expect(error().text()).toContain('could not be saved')
                expect(control(page, 'Title').element.value).toBe('Second')
                expect(titles(page)[2]).toBe('First')
                expect(byText('Save').classes()).not.toContain('is-loading')
                // The focus is where it was, and not on the page behind
                expect(modal().element.contains(document.activeElement)).toBe(true)

                await escape()
                await closed()
                expect(focused()).toBe('Edit First')
                expect(titles(page)[2]).toBe('First')
            },
        'Click “Save” once more. Now it works.': async (page) => {
            await fail(page)
            await submit()
            // Screen readers say the error again only if it was gone before
            expect(error().exists()).toBe(false)
            await answer()
            expect(titles(page)[2]).toBe('Second')
            expect(modal().exists()).toBe(false)
        },
        'Save another change, and the red message is back. Click “Cancel” and then the pencil of another row. The modal has no red message.':
            async (page) => {
                await fail(page)
                expect(error().exists()).toBe(true)
                await press(byText('Cancel'))
                await closed()
                expect(titles(page)[2]).toBe('First')
                await edit(page, titles(page)[0])
                expect(modal().exists()).toBe(true)
                expect(error().exists()).toBe(false)
            },
        'While the spinner turns, press Esc. The modal stays.': async (page) => {
            await edit(page, BLINK)
            await submit()
            await escape()
            expect(byText('Cancel').element.disabled).toBe(true)
            expect(modal().exists()).toBe(true)
            expect(modal().find('.modal-close').exists()).toBe(false)
            await answer()
            expect(modal().exists()).toBe(false)
        },
    },
})

/** Saves one title, and then another one, which the server refuses. */
async function fail(page: VueWrapper) {
    await edit(page, BLINK)
    await control(page, 'Title').setValue('First')
    await submit()
    await answer()
    await edit(page, 'First')
    await control(page, 'Title').setValue('Second')
    await submit()
    await answer()
}
