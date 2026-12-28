import { expect, vi } from 'vitest'
import type { DOMWrapper, VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'

import { control, testTrack } from '../testTrack'
import { steps } from './steps'

const feedbackData = (page: VueWrapper) => JSON.parse(page.get('pre').text())

function byText(page: VueWrapper, selector: string, text: string) {
    const found = page.findAll<HTMLElement>(selector).find((element) => element.text() === text)
    if (!found) throw new Error(`No ${selector} has the text "${text}"`)
    return found
}

const button = (page: VueWrapper, text: string) =>
    byText(page, 'button.button', text) as DOMWrapper<HTMLButtonElement>

/** A real click, because `trigger` would also click a disabled button. */
async function press(page: VueWrapper, text: string) {
    button(page, text).element.click()
    await nextTick()
}

async function send(page: VueWrapper) {
    await press(page, 'Send feedback')
    expect(button(page, 'Send feedback').classes()).toContain('is-loading')
    await vi.advanceTimersByTimeAsync(2000)
    expect(button(page, 'Send feedback').classes()).not.toContain('is-loading')
}

const topics = (page: VueWrapper) => page.findAll('.tags > .tag').map((tag) => tag.text())

/** The stars, by the name that a screen reader says. */
const stars = (page: VueWrapper) => page.get<HTMLElement>('[role="slider"][aria-label="Stars"]')

const comment = (page: VueWrapper) => page.get<HTMLTextAreaElement>('textarea')

async function commentLabel(page: VueWrapper) {
    // The field links its label after it has mounted
    await nextTick()
    return comment(page).element.labels![0]
}

const message = (page: VueWrapper) => page.find('[role="status"] > .message.is-success')

const setSending = (code: string) => code.replace('ref(false)', 'ref(true)')

testTrack('first-steps', steps, {
    '01-first-component': {
        'The button has a color, and a paper plane before its text.': async (page) => {
            const { element } = button(page, 'Send feedback')
            expect(element.matches('.is-primary')).toBe(true)
            expect(element.firstElementChild!.querySelector('.mdi-send')).not.toBeNull()
        },
        'Click next to the button in the result, then press Tab. A line around the button shows that it has the focus.':
            async (page) => {
                // jsdom has no Tab, but a real button without a `tabindex` gets it
                const { element } = button(page, 'Send feedback')
                expect(element.tabIndex).toBe(0)
                element.focus()
                expect(document.activeElement).toBe(element)
            },
    },

    '02-props': {
        "“Send feedback” has round ends, and “Start over” doesn't.": async (page) => {
            expect(button(page, 'Send feedback').classes()).toContain('is-rounded')
            expect(button(page, 'Start over').classes()).not.toContain('is-rounded')
        },
        'In the code, change ref(false) to ref(true). “Send feedback” shows a spinner, and “Start over” turns pale.':
            async (page, edit) => {
                expect(button(page, 'Send feedback').classes()).not.toContain('is-loading')
                expect(button(page, 'Start over').element.disabled).toBe(false)

                const changed = edit(setSending)
                expect(button(changed, 'Send feedback').classes()).toContain('is-loading')
                expect(button(changed, 'Start over').element.disabled).toBe(true)
            },
        'Click next to the buttons, then press Tab twice. “Start over” never gets the focus.':
            async (_page, edit) => {
                const page = edit(setSending)
                button(page, 'Send feedback').element.focus()
                button(page, 'Start over').element.focus()
                expect(document.activeElement).toBe(button(page, 'Send feedback').element)
            },
        'Change the code back to ref(false). “Start over” has its full color again, and Tab reaches it.':
            async (page) => {
                expect(button(page, 'Start over').element.disabled).toBe(false)
                button(page, 'Start over').element.focus()
                expect(document.activeElement).toBe(button(page, 'Start over').element)
            },
    },

    '03-events': {
        'Click “Send feedback”. It shows a spinner for two seconds, and “Start over” is pale until the spinner stops.':
            async (page) => {
                await press(page, 'Send feedback')
                await vi.advanceTimersByTimeAsync(1900)
                expect(button(page, 'Send feedback').classes()).toContain('is-loading')
                expect(button(page, 'Start over').element.disabled).toBe(true)

                // One timer: Enter on the button while sending must not send again
                await press(page, 'Send feedback')
                expect(vi.getTimerCount()).toBe(1)
                await vi.advanceTimersByTimeAsync(100)
                expect(button(page, 'Send feedback').classes()).not.toContain('is-loading')
                expect(button(page, 'Start over').element.disabled).toBe(false)
            },
        'Click next to the title, press Tab until a cross has the focus, then press Enter. The tag goes away, and the focus goes with it. Tab again takes you to the next cross.':
            async (page) => {
                expect(topics(page)).toEqual(['Text', 'Examples', 'Pictures'])
                const cross = (topic: string) =>
                    page.get<HTMLElement>(`[role="button"][aria-label="Remove ${topic}"]`)
                expect(cross('Examples').attributes('tabindex')).toBe('0')
                cross('Examples').element.focus()
                await cross('Examples').trigger('keydown', { key: 'Enter' })
                expect(topics(page)).toEqual(['Text', 'Pictures'])
                expect(document.activeElement).toBe(document.body)
                expect(cross('Pictures').attributes('tabindex')).toBe('0')
            },
        'Click “Start over”. All three tags are back.': async (page) => {
            await page.get('[aria-label="Remove Text"]').trigger('click')
            await page.get('[aria-label="Remove Pictures"]').trigger('click')
            expect(topics(page)).toEqual(['Examples'])
            await press(page, 'Start over')
            expect(topics(page)).toEqual(['Text', 'Examples', 'Pictures'])
        },
    },

    '04-v-model': {
        'Click the third star. A 3 appears next to the stars and under “Feedback data”.': async (
            page,
        ) => {
            expect(feedbackData(page).stars).toBe(0)
            await stars(page).findAll('.rate-item')[2].trigger('click')
            expect(feedbackData(page).stars).toBe(3)
            expect(stars(page).get('.rate-text').text()).toBe('3')
        },
        'Type in the comment. The text appears under “Feedback data”, and a counter below the field shows how long it is.':
            async (page) => {
                expect((await commentLabel(page)).textContent).toBe('Comment')
                comment(page).element.focus()
                await comment(page).setValue('Good examples')
                expect(feedbackData(page).comment).toBe('Good examples')
                expect(page.get('.counter').text()).toBe('13 / 200')
                expect(page.get('.counter').classes()).not.toContain('is-invisible')
            },
        'Click next to the title, press Tab until the stars have the focus, then press an arrow key. The number changes. Press Tab again and then Space: withName changes to true.':
            async (page) => {
                expect(stars(page).attributes('tabindex')).toBe('0')
                await stars(page).trigger('keydown', { key: 'ArrowRight' })
                expect(stars(page).get('.rate-text').text()).toBe('1')

                expect(feedbackData(page).withName).toBe(false)
                // jsdom has no keys for a native checkbox, whose Space is a click
                control(page, 'Add my name').element.click()
                await nextTick()
                expect(feedbackData(page).withName).toBe(true)
            },
        'Click “Start over”. All three controls are empty again.': async (page) => {
            await stars(page).trigger('keydown', { key: 'ArrowRight' })
            expect(stars(page).attributes('aria-valuenow')).toBe('1')
            await comment(page).setValue('Good examples')
            await control(page, 'Add my name').setValue(true)

            await press(page, 'Start over')
            expect(stars(page).attributes('aria-valuenow')).toBe('0')
            expect(comment(page).element.value).toBe('')
            expect((control(page, 'Add my name').element as HTMLInputElement).checked).toBe(false)
        },
    },

    '05-slots': {
        'Choose four stars and click “Send feedback”. After the spinner, a green message says “Thank you!” and “You gave 4 of 5 stars.” Choose another star, and the message changes too.':
            async (page) => {
                await stars(page).findAll('.rate-item')[3].trigger('click')
                expect(message(page).exists()).toBe(false)
                // Screen readers only announce what appears in an element that is there already
                expect(page.find('[role="status"]').exists()).toBe(true)

                await send(page)
                expect(message(page).get('.message-header').text()).toBe('Thank you!')
                expect(message(page).get('.message-body').text()).toBe('You gave 4 of 5 stars.')
                expect(message(page).find('button').exists()).toBe(false)

                await stars(page).trigger('keydown', { key: 'ArrowRight' })
                expect(message(page).get('.message-body').text()).toBe('You gave 5 of 5 stars.')
            },
        'The label of the comment has a gray tag. Click “Comment”: the cursor moves into the field.':
            async (page) => {
                const label = await commentLabel(page)
                expect(label.textContent!.trim()).toBe('Comment optional')
                expect(label.querySelector('.tag')!.className).toBe('tag')
                expect(label.htmlFor).toBe(comment(page).element.id)
            },
        'Press Tab until “Start over” has the focus, then Enter. The message goes away.': async (
            page,
        ) => {
            await send(page)
            expect(message(page).exists()).toBe(true)
            await press(page, 'Start over')
            expect(message(page).exists()).toBe(false)
        },
    },

    '06-bulma': {
        '“Feedback data” and the values below it are gone.': async (page) => {
            expect(page.text()).not.toContain('Feedback data')
            expect(page.find('pre').exists()).toBe(false)
        },
        'Everything is in a box with the title at its top, and the buttons are at the right.':
            async (page) => {
                const card = page.get('.card')
                expect(card.get('.card-header > h1.card-header-title').text()).toBe(
                    'Was this page helpful?',
                )
                expect(card.element.parentElement!.children).toHaveLength(1)
                expect(card.findAll('.card-content > .buttons.is-right > button')).toHaveLength(2)
            },
        'If the result is wide, the stars and the switch are side by side. If it is narrow, as on a phone, they are one below the other.':
            async (page) => {
                const columns = page.findAll('.columns:not(.is-mobile) > .column')
                expect(columns).toHaveLength(2)
                expect(columns[0].find('[role="slider"]').exists()).toBe(true)
                expect(columns[1].find('input[type="checkbox"]').exists()).toBe(true)
            },
        'Click next to the card, then use only the keyboard: Tab to the stars, press an arrow key, then Tab to “Send feedback” and press Enter. The thank-you message appears.':
            async (page) => {
                expect(page.find('.card').exists()).toBe(true)
                expect(stars(page).attributes('tabindex')).toBe('0')
                await stars(page).trigger('keydown', { key: 'ArrowRight' })
                await send(page)
                expect(message(page).text()).toContain('You gave 1 of 5 stars.')
            },
    },
})
