import { beforeEach, expect, vi } from 'vitest'
import { DOMWrapper } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'

import { control, testTrack } from '../testTrack'
import { steps } from './steps'

beforeEach(() => {
    // In the middle of a month, so that the calendar has days before and after today
    vi.setSystemTime(new Date(2027, 2, 15, 10))
})

const bookingData = (page: VueWrapper) => JSON.parse(page.get('pre').text())

function byText(page: VueWrapper, selector: string, text: string) {
    const found = page.findAll<HTMLElement>(selector).find((element) => element.text() === text)
    if (!found) throw new Error(`No ${selector} has the text "${text}"`)
    return found
}

const button = (page: VueWrapper, text: string) =>
    byText(page, 'button.button', text) as DOMWrapper<HTMLButtonElement>

/** A real click, because `trigger` would skip the form and also click a disabled button. */
async function press(page: VueWrapper, text: string) {
    button(page, text).element.click()
    await nextTick()
    await nextTick()
}

/** Finds a control by its label, which the field links after it has mounted. */
async function labeled(page: VueWrapper, label: string) {
    await nextTick()
    return control(page, label) as DOMWrapper<HTMLInputElement>
}

const fieldOf = ({ element }: DOMWrapper<Element>) => new DOMWrapper(element.closest('.field')!)

/** Types a date and leaves the field. */
async function typeDay(page: VueWrapper, day: string) {
    await (await labeled(page, 'Day (required)')).setValue(day)
    await (await labeled(page, 'Day (required)')).trigger('change')
    await nextTick()
}

async function addTag(page: VueWrapper, text: string) {
    const input = page.get<HTMLInputElement>('.taginput input')
    await input.setValue(text)
    await input.trigger('keydown', { key: 'Enter' })
    await vi.advanceTimersByTimeAsync(20)
}

/** Puts a file into the control as the browser does, which code can't do in jsdom. */
async function choosePhoto(page: VueWrapper, name = 'badge.png', type = 'image/png') {
    const input = page.get<HTMLInputElement>('input[type="file"]')
    const files = [new File([''], name, { type })]
    Object.defineProperty(input.element, 'files', { value: files, configurable: true })
    await input.trigger('change')
}

/** Fills in the first two steps and opens the third. */
async function fillIn(page: VueWrapper) {
    await typeDay(page, '3/31/2027')
    await press(page, 'Next')
    await (await labeled(page, 'Name (required)')).setValue('Priya')
    await (await labeled(page, 'Email (required)')).setValue('priya@example.com')
    await press(page, 'Next')
}

/** The open step, by its title. */
const openStep = (page: VueWrapper) => page.get('.step-item.is-active .step-title').text()

const heading = (page: VueWrapper) => page.get('form h2')

/** The text of the heading, which has to have the focus after each change. */
function focusedHeading(page: VueWrapper) {
    expect(document.activeElement).toBe(heading(page).element)
    return heading(page).text()
}

const findToast = () => new DOMWrapper(document.body).find('.toast')

testTrack('a-form-in-steps', steps, {
    '01-choices': {
        'Click “Student”. Under “Booking data”, ticket changes to "student".': async (page) => {
            expect(bookingData(page).ticket).toBe('full')
            byText(page, '.b-radio', 'Student').get('input').element.click()
            await nextTick()
            expect(bookingData(page).ticket).toBe('student')
        },
        'Click next to the title, press Tab until a ticket has the focus, then press an arrow key. The choice moves, and ticket with it.':
            async (page) => {
                // jsdom has no arrow keys, but native radios with one name in one form have them
                await nextTick()
                const radios = page.findAll<HTMLInputElement>('input[type="radio"]')
                expect(radios.map(({ element }) => element.name)).toEqual(Array(3).fill('ticket'))
                const group = page.get('[role="group"]')
                const label = group.attributes('aria-labelledby')
                expect(page.get(`#${label}`).text()).toBe('Ticket')
                expect(group.findAll('input')).toHaveLength(3)
            },
        'Under “Booking data”, plate is there from the start, and empty. Press Tab until the switch has the focus, then Space: a field for the license plate opens. Type something in it, and plate shows it.':
            async (page) => {
                expect(page.text()).not.toContain('License plate')
                expect(bookingData(page).plate).toBe('')
                expect(page.find('.switch').exists()).toBe(true)
                // Space is a click on a native check box
                control(page, 'I need a parking space').element.click()
                await nextTick()
                await (await labeled(page, 'License plate')).setValue('PN 1815')
                expect(bookingData(page)).toMatchObject({ parking: true, plate: 'PN 1815' })
            },
    },

    '02-numbers-and-dates': {
        'Click the plus until there are 5 seats. The plus turns pale, and seats is 5.': async (
            page,
        ) => {
            const plus = page.get<HTMLButtonElement>('[aria-label="More seats"]')
            const minus = page.get<HTMLButtonElement>('[aria-label="Fewer seats"]')
            expect(minus.element.disabled).toBe(true)
            for (let seats = 1; seats < 5; seats++) await plus.trigger('click')
            expect(plus.element.disabled).toBe(true)
            expect(bookingData(page).seats).toBe(5)
            expect((await labeled(page, 'Seats')).element.value).toBe('5')
        },
        "Click the field of the day. In the calendar, the days before today are pale and can't be clicked. Choose the last day of the month: day shows it with its weekday.":
            async (page) => {
                await (await labeled(page, 'Day (required)')).trigger('click')
                const day = (text: string) =>
                    byText(page, '.datepicker-cell:not(.is-nearby)', text).element
                expect(day('14').matches('div.is-unselectable')).toBe(true)
                expect(day('15').matches('a.is-selectable')).toBe(true)
                day('31').click()
                await nextTick()
                expect(bookingData(page).day).toBe('Wed Mar 31 2027')
                expect((await labeled(page, 'Day (required)')).element.value).toBe('3/31/2027')
            },
        'Clear the field, press Tab to leave it and return. Type a day of last year in the same format as the gray text, then press Tab. The field turns red.':
            async (page) => {
                const day = await labeled(page, 'Day (required)')
                expect(day.attributes('placeholder')).toBe('3/15/2027')
                await typeDay(page, '3/15/2026')
                const text = 'Choose today or a later day.'
                expect(fieldOf(day).get('.help.is-danger').text()).toBe(text)
                expect(page.get(`#${day.attributes('aria-describedby')}`).text()).toBe(text)

                await typeDay(page, '3/15/2027')
                expect(page.find('.help.is-danger').exists()).toBe(false)
            },
    },

    '03-tags-and-a-file': {
        'Type nuts in the food field and press Enter. It turns into a tag. Then press Backspace: the tag goes away.':
            async (page) => {
                await addTag(page, 'nuts')
                expect(bookingData(page).food).toEqual(['nuts'])
                expect(page.get('.taginput .tag').text()).toBe('nuts')
                await page.get('.taginput input').trigger('keydown', { key: 'Backspace' })
                expect(bookingData(page).food).toEqual([])
            },
        'Add six tags. Only five stay.': async (page) => {
            const food = ['nuts', 'milk', 'eggs', 'fish', 'soy', 'celery']
            for (const text of food) await addTag(page, text)
            expect(bookingData(page).food).toEqual(food.slice(0, 5))
            // It stays, so that Backspace still works
            expect(page.find('.taginput input').exists()).toBe(true)
        },
        'Click into the food field, press Tab once, then Space. Choose a picture: its name appears below the button and under “Booking data”.':
            async (page) => {
                await choosePhoto(page)
                expect(page.get('form > .tag').text()).toBe('badge.png')
                expect(bookingData(page).photo).toBe('badge.png')
            },
        'Press Tab until the cross next to the name has the focus, then Enter. The name goes away. Press Space: you can choose a picture again.':
            async (page) => {
                await choosePhoto(page)
                const cross = page.get('[aria-label="Remove the photo"]')
                expect(cross.attributes('tabindex')).toBe('0')
                await cross.trigger('keydown', { key: 'Enter' })
                await nextTick()
                expect(page.find('form > .tag').exists()).toBe(false)
                expect(bookingData(page)).not.toHaveProperty('photo')
                // Space opens the window from the control that has the focus
                expect(document.activeElement).toBe(page.get('input[type="file"]').element)
            },
        'Click “Choose a photo”, let the window show all files, and choose one that is not a picture. “Choose a picture.” appears in red.':
            async (page) => {
                const errors = () => page.findAll('.help.is-danger').map((help) => help.text())
                await choosePhoto(page)
                // The second time, the message is there already and has to stay
                for (let i = 0; i < 2; i++) {
                    await choosePhoto(page, 'badge.pdf', 'application/pdf')
                    await nextTick()
                    expect(errors()).toEqual(['Choose a picture.'])
                    expect(bookingData(page)).not.toHaveProperty('photo')
                }
                await choosePhoto(page)
                await nextTick()
                expect(errors()).toEqual([])
            },
    },

    '04-steps': {
        'Click “Next” twice. The heading says “Step 2 of 3: Details” and then “Step 3 of 3: Extras”, where “Next” turns pale.':
            async (page) => {
                await nextTick() // the steps appear after they have mounted
                expect([openStep(page), heading(page).text()]).toEqual([
                    'Ticket',
                    'Step 1 of 3: Ticket',
                ])
                expect(button(page, 'Back').element.disabled).toBe(true)
                await press(page, 'Next')
                expect(openStep(page)).toBe('Details')
                expect(focusedHeading(page)).toBe('Step 2 of 3: Details')
                await press(page, 'Next')
                expect(openStep(page)).toBe('Extras')
                expect(focusedHeading(page)).toBe('Step 3 of 3: Extras')
                expect(button(page, 'Next').element.disabled).toBe(true)

                const labels = page
                    .findAll('.step-content > .step-item')
                    .map((item) => item.findAll('.label').map((label) => label.text()))
                expect(labels).toEqual([
                    ['Ticket', 'Seats', 'Day (required)'],
                    ['Name (required)', 'Email (required)'],
                    ["Food I can't eat", 'Photo for your badge'],
                ])
            },
        'Type your name in the second step and click “Back”, then “Next”. The name is still there.':
            async (page) => {
                await press(page, 'Next')
                await (await labeled(page, 'Name (required)')).setValue('Priya')
                await press(page, 'Back')
                expect(openStep(page)).toBe('Ticket')
                await press(page, 'Next')
                expect((await labeled(page, 'Name (required)')).element.value).toBe('Priya')
            },
        'Go to the third step. Click next to the title and press Tab until the 1 at the top has the focus, then Enter. The first step opens, and its heading has the focus. Do it again in a narrow window.':
            async (page) => {
                await press(page, 'Next')
                await press(page, 'Next')
                const link = page.get('.step-link')
                expect(link.attributes('tabindex')).toBe('0')
                // A phone hides the other steps in every other mode
                expect(page.get('.steps').classes()).toContain('mobile-compact')
                await link.trigger('keydown', { key: 'Enter' })
                await nextTick()
                expect(openStep(page)).toBe('Ticket')
                expect(focusedHeading(page)).toBe('Step 1 of 3: Ticket')
            },
    },

    '05-check-each-step': {
        'Click “Next” while the day is empty. The step stays open, and the day is red and has the cursor. With the keyboard, the calendar opens too, and Esc closes it. Then empty the seats and click “Next”: they turn red too.':
            async (page) => {
                await press(page, 'Next')
                expect(openStep(page)).toBe('Ticket')
                const day = await labeled(page, 'Day (required)')
                expect(document.activeElement).toBe(day.element)
                expect(fieldOf(day).find('.help.is-danger').exists()).toBe(true)

                const seats = await labeled(page, 'Seats')
                await seats.setValue('')
                await press(page, 'Next')
                expect(document.activeElement).toBe(seats.element)
                expect(seats.classes()).toContain('is-danger')
                await seats.setValue('1')

                // A day in the past is a mistake too, although it is not empty
                await typeDay(page, '3/15/2026')
                button(page, 'Next').element.focus()
                await press(page, 'Next')
                expect(openStep(page)).toBe('Ticket')
                expect(document.activeElement).toBe(day.element)
            },
        'Choose a day and click “Next”. In the second step, click into the name and press Enter: it turns red. Fill it in and press Enter again. The cursor moves to the email.':
            async (page) => {
                await typeDay(page, '3/31/2027')
                await press(page, 'Next')
                expect(openStep(page)).toBe('Details')
                // Enter clicks the button that sends the form
                expect(button(page, 'Next').attributes('type')).toBe('submit')
                await press(page, 'Next')
                const name = await labeled(page, 'Name (required)')
                expect(document.activeElement).toBe(name.element)
                expect(fieldOf(name).find('.help.is-danger').exists()).toBe(true)
                await name.setValue('Priya')
                await press(page, 'Next')
                expect(openStep(page)).toBe('Details')
                const email = await labeled(page, 'Email (required)')
                expect(document.activeElement).toBe(email.element)
                expect(fieldOf(email).find('.help.is-danger').exists()).toBe(true)
            },
        'Fill in the email and press Enter. The heading “Step 3 of 3: Extras” has the focus.':
            async (page) => {
                await fillIn(page)
                expect(openStep(page)).toBe('Extras')
                expect(focusedHeading(page)).toBe('Step 3 of 3: Extras')
            },
        'Click “Send booking”. While the heading says “Sending…”, “Back” does nothing. Then a green message appears.':
            async (page) => {
                await fillIn(page)
                const steps = page.get('.b-steps')
                expect(steps.attributes()).not.toHaveProperty('inert')

                await press(page, 'Send booking')
                expect(button(page, 'Send booking').classes()).toContain('is-loading')
                expect(focusedHeading(page)).toBe('Sending…')
                // jsdom doesn't know `inert`. In a browser it stops all of the steps
                expect(steps.attributes('inert')).toBe('true')
                // Browsers without `inert` can press the button again. It must not send again
                const timers = vi.getTimerCount()
                await press(page, 'Send booking')
                expect(vi.getTimerCount()).toBe(timers)

                await vi.advanceTimersByTimeAsync(2000)
                expect(button(page, 'Send booking').classes()).not.toContain('is-loading')
                expect(steps.attributes()).not.toHaveProperty('inert')
                expect(focusedHeading(page)).toBe('Step 3 of 3: Extras')
                expect(findToast().text()).toBe('Your booking is sent.')
                expect(findToast().classes()).toContain('is-success')
            },
    },
})
