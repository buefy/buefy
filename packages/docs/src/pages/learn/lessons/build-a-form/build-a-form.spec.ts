import { expect, vi } from 'vitest'
import { DOMWrapper } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'

import { control, testTrack } from '../testTrack'
import { steps } from './steps'

const formData = (page: VueWrapper) => JSON.parse(page.get('pre').text())

async function submit(page: VueWrapper) {
    // A real click, because `trigger('submit')` would skip the button and the validation
    page.get<HTMLButtonElement>('button').element.click()
    await nextTick()
}

/** The message below the email, which a screen reader says when it appears. */
const emailMessage = (page: VueWrapper) =>
    page.get('.field:has(#email) .help [role="status"]').text()

async function leaveEmail(page: VueWrapper, value: string) {
    const input = control(page, 'Email (required)')
    await input.setValue(value)
    await input.trigger('blur')
    await nextTick()
}

/** Sends the form with an address, and waits until the lesson has an answer. */
async function send(page: VueWrapper) {
    await control(page, 'Email (required)').setValue(email)
    await submit(page)
    await vi.advanceTimersByTimeAsync(2000)
}

const findToast = () => new DOMWrapper(document.body).find('.toast')

const email = 'kofi@example.com'

testTrack('build-a-form', steps, {
    '01-field-and-input': {
        'Both fields are as wide as the result and have a bold label above them.': async (page) => {
            for (const label of ['Name', 'Email']) {
                const { element } = control(page, label)
                expect(element.matches('.field > .control > .input')).toBe(true)
                expect(element.labels![0].matches('.field > .label')).toBe(true)
            }
        },
        'Click a label. The cursor moves into its field.': async (page) => {
            expect(control(page, 'Name').element.labels![0].htmlFor).toBe('name')
            expect(control(page, 'Email').element.labels![0].htmlFor).toBe('email')
        },
        'Type in both fields. The text appears under “Form data”.': async (page) => {
            await control(page, 'Name').setValue('Kofi')
            await control(page, 'Email').setValue(email)
            expect(formData(page)).toEqual({ name: 'Kofi', email })
        },
    },

    '02-select-and-checkbox': {
        'At the start, the select says “Every week” and events is false.': async (page) => {
            const select = control(page, 'How often').element as HTMLSelectElement
            expect(select.selectedOptions[0].text).toBe('Every week')
            expect(formData(page).events).toBe(false)
            const checkbox = control(page, 'Also tell me about events').element as HTMLInputElement
            expect(checkbox.checked).toBe(false)
        },
        'Choose “Every month”. Under “Form data”, frequency changes to "monthly".': async (
            page,
        ) => {
            expect(formData(page).frequency).toBe('weekly')
            const select = control(page, 'How often')
            const option = select.findAll('option').find((o) => o.text() === 'Every month')
            await option!.setValue()
            expect(formData(page).frequency).toBe('monthly')
        },
        'Press Tab until the select has the focus, then change it with the arrow keys. frequency changes again.':
            async (page) => {
                // jsdom has no Tab and no arrow keys in a select, but a native one has both
                const select = control(page, 'How often')
                expect(select.element.tagName).toBe('SELECT')
                select.element.focus()
                expect(document.activeElement).toBe(select.element)
                await select.setValue('monthly')
                await select.setValue('weekly')
                expect(formData(page).frequency).toBe('weekly')
            },
        'Click the text next to the checkbox. events changes to true.': async (page) => {
            expect(formData(page).events).toBe(false)
            control(page, 'Also tell me about events').element.labels![0].click()
            await nextTick()
            expect(formData(page).events).toBe(true)
        },
    },

    '03-validation': {
        'The label says “Email (required)”. Click in the empty email field and press Tab. The field turns red and your message appears below it.':
            async (page) => {
                expect(emailMessage(page)).toBe('')
                await leaveEmail(page, '')
                expect(emailMessage(page)).toBe('Enter an address like kofi@example.com.')
                const input = control(page, 'Email (required)')
                expect(input.classes()).toContain('is-danger')

                // Buefy links the message, so the lesson doesn't have to
                expect(input.attributes('aria-invalid')).toBe('true')
                const message = page.get(`#${input.attributes('aria-describedby')}`)
                expect(message.text()).toBe('Enter an address like kofi@example.com.')
            },
        'Type kofi@example.com in it. The message and the red go away.': async (page) => {
            const input = control(page, 'Email (required)')
            await leaveEmail(page, 'kofi')
            expect(emailMessage(page)).not.toBe('')

            await input.setValue(email)
            await nextTick()
            expect(emailMessage(page)).toBe('')
            expect(input.classes()).not.toContain('is-danger')
        },
    },

    '04-submit-and-loading': {
        'Leave the email empty and press the button. The cursor jumps to the email field, the browser shows its message, and the button shows no spinner.':
            async (page) => {
                await submit(page)
                expect(page.get('button').classes()).not.toContain('is-loading')
                expect(page.get('form :invalid').attributes('id')).toBe('email')
            },
        'Fill in an address and press Enter in the field. The button shows a spinner for two seconds, with “Sending…” below it.':
            async (page) => {
                const button = page.get('button')
                const status = page.get('form > [role="status"]')
                const onSubmit = vi.fn<(event: Event) => void>()
                document.addEventListener('submit', onSubmit, { once: true })
                await control(page, 'Email (required)').setValue(email)
                await submit(page)
                // Otherwise the browser loads the page again
                expect(onSubmit.mock.lastCall![0].defaultPrevented).toBe(true)
                expect(button.classes()).toContain('is-loading')
                expect(status.text()).toBe('Sending…')

                await vi.advanceTimersByTimeAsync(1500)
                await submit(page)
                // One timer: the button doesn't answer while it is loading
                expect(vi.getTimerCount()).toBe(1)
                await vi.advanceTimersByTimeAsync(500)
                expect(button.classes()).not.toContain('is-loading')
                expect(status.text()).toBe('')
            },
    },

    '05-success-toast': {
        'Fill in an email address and press the button. After the spinner, a green message appears at the top.':
            async (page) => {
                await control(page, 'Email (required)').setValue(email)
                await submit(page)
                expect(findToast().exists()).toBe(false)

                await vi.advanceTimersByTimeAsync(2000)
                expect(findToast().text()).toBe('You are subscribed to the newsletter.')
                expect(findToast().element.matches('.notices.is-top > .is-success')).toBe(true)
                expect(findToast().attributes('role')).toBe('alert')
            },
        'Wait five seconds. The message goes away by itself.': async (page) => {
            await send(page)
            await vi.advanceTimersByTimeAsync(4900)
            expect(findToast().exists()).toBe(true)
            await vi.advanceTimersByTimeAsync(500)
            expect(findToast().exists()).toBe(false)
            expect(page.find('form > [role="alert"]').exists()).toBe(false)
        },
        'In the code, add throw new Error() below the line with await, as if the server failed. Fill in an address and press Enter. After the spinner, the red text appears and no toast. Then remove the line.':
            async (_page, edit) => {
                const page = edit((code) => code.replace(/await .*\n/, '$&throw new Error()\n'))
                const failure = () => page.find('form > .has-text-danger-on-scheme[role="alert"]')
                await send(page)
                expect(failure().text()).toBe("That didn't work. Please try again.")
                expect(findToast().exists()).toBe(false)
                expect(page.get('button').classes()).not.toContain('is-loading')

                // The text goes and returns, so that a screen reader reads it again
                await submit(page)
                expect(failure().exists()).toBe(false)
                await vi.advanceTimersByTimeAsync(2000)
                expect(failure().exists()).toBe(true)
            },
    },
})
