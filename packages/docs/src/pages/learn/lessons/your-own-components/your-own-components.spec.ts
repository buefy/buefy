import { expect, it, vi } from 'vitest'
import { DOMWrapper, flushPromises, mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import Buefy, { BTable, BTableColumn, useDialog } from 'buefy'
import { defineComponent, h } from 'vue'

import { CodeView } from '@/learn/docs'

import { control, testTrack } from '../testTrack'
import type { Check } from '../testTrack'
import SlotsText from './06-slots-of-your-own/Text.vue'
import { useConfirm } from './07-use-confirm/solution/composables/useConfirm'
import { steps } from './steps'

const APP_BUTTON = 'components/AppButton.vue'
const EMAIL = 'Email (required)'

const formData = (page: VueWrapper) => JSON.parse(page.get('pre').text())
const status = (page: VueWrapper) => page.get('section > [role="status"]').text()

function button(page: VueWrapper | DOMWrapper<Element>, text: string) {
    const found = page.findAll('button').find((button) => button.text() === text)
    if (!found) throw new Error(`No button has the text "${text}"`)
    return found
}

/** What a real key press does in a browser, and what jsdom has no keys for. */
async function press(page: VueWrapper | DOMWrapper<Element>, text: string) {
    const { element } = button(page, text)
    element.focus()
    expect(document.activeElement).toBe(element)
    element.click()
    await flushPromises()
}

const looks = (page: VueWrapper) =>
    ['Save', 'Clear', 'Delete account'].map((text) => button(page, text).classes().sort())

/** Sends the form as Enter in a field does, which clicks its submit button. */
async function submit(page: VueWrapper) {
    page.get<HTMLButtonElement>('form [type="submit"]').element.click()
    await flushPromises()
}

async function fillAndSubmit(page: VueWrapper) {
    await control(page, EMAIL).setValue('noor@example.com')
    await submit(page)
}

/** What stands below a field, which is linked to it for screen readers. */
function messageOf(page: VueWrapper, label: string) {
    const id = control(page, label).attributes('aria-describedby')
    return id ? page.get(`#${id}`).text() : ''
}

async function leave(page: VueWrapper, label: string) {
    await control(page, label).trigger('blur')
    await flushPromises()
}

const findDialog = () => new DOMWrapper(document.body).find('.dialog')

const panels = (page: VueWrapper) => page.findAll('.card')

async function isRepaired(page: VueWrapper) {
    await leave(page, EMAIL)
    expect(messageOf(page, EMAIL)).not.toBe('')
    expect(control(page, EMAIL).classes()).toContain('is-danger')
}

const checks: Record<string, Record<string, Check>> = {
    '01-app-button': {
        'The three buttons look as before, and “Save” still has its icon.': async (page) => {
            const look = ['button', 'is-primary', 'is-rounded']
            expect(looks(page)).toEqual([look, look, look])
            expect(button(page, 'Save').find('.mdi-check').exists()).toBe(true)
        },
        'Fill in an email address and press Enter in the field. “Saved.” appears below the buttons.':
            async (page) => {
                await submit(page)
                expect(status(page)).toBe('')
                await fillAndSubmit(page)
                expect(status(page)).toBe('Saved.')
            },
        'Press Tab until “Clear” has the focus, then Enter. The email is gone.': async (page) => {
            await control(page, EMAIL).setValue('noor@example.com')
            await press(page, 'Clear')
            expect(formData(page)).toEqual({ name: '', email: '' })
        },
        'In AppButton.vue, remove rounded. All three buttons change. Then put it back.': async (
            _page,
            edit,
        ) => {
            const page = edit((code) => code.replace(' rounded', ''), APP_BUTTON)
            expect(looks(page).flat()).not.toContain('is-rounded')
        },
    },

    '02-own-props': {
        '“Save” is filled, “Clear” has only an outline, and “Delete account” is red.': async (
            page,
        ) => {
            expect(looks(page)).toEqual([
                ['button', 'is-primary', 'is-rounded'],
                ['button', 'is-outlined', 'is-primary', 'is-rounded'],
                ['button', 'is-danger', 'is-rounded'],
            ])
        },
        'Press Tab until “Delete account” has the focus, then Enter. “Account deleted.” appears.':
            async (page) => {
                await press(page, 'Delete account')
                expect(status(page)).toBe('Account deleted.')
            },
        'In AppButton.vue, change is-danger to is-warning. Only “Delete account” changes. Then change it back.':
            async (page, edit) => {
                const before = looks(page)
                const after = looks(
                    edit((code) => code.replace('is-danger', 'is-warning'), APP_BUTTON),
                )
                expect(after.slice(0, 2)).toEqual(before.slice(0, 2))
                expect(after[2]).toContain('is-warning')
            },
        'In App.vue, add type="is-success" to “Save”. It turns green, because what you write on the component overrides what is inside. Then remove it.':
            async (_page, edit) => {
                const page = edit((code) =>
                    code.replace('native-type="submit"', 'type="is-success" native-type="submit"'),
                )
                expect(looks(page)[0]).toEqual(['button', 'is-rounded', 'is-success'])
            },
    },

    '03-text-field': {
        'Press Tab until “Name” has the focus, and type in both fields. The text appears under “Form data”.':
            async (page) => {
                await control(page, 'Name').setValue('Noor')
                await control(page, EMAIL).setValue('noor@example.com')
                expect(formData(page)).toEqual({ name: 'Noor', email: 'noor@example.com' })
                // The text promises that this is lost, and that the next lesson repairs it
                expect(control(page, EMAIL).attributes('placeholder')).toBeUndefined()
            },
        'Press “Clear”. Both fields are empty again.': async (page) => {
            await control(page, 'Name').setValue('Noor')
            await control(page, EMAIL).setValue('noor@example.com')
            await press(page, 'Clear')
            expect(control(page, 'Name').element.value).toBe('')
            expect(control(page, EMAIL).element.value).toBe('')
        },
        'Click a label. The cursor moves into its field.': async (page) => {
            for (const label of ['Name', EMAIL]) {
                const { element } = control(page, label)
                expect(element.labels![0].htmlFor).toBe(element.id)
            }
        },
    },

    '04-pass-on': {
        'The email shows “you@example.com” in gray.': async (page) => {
            expect(control(page, EMAIL).attributes('placeholder')).toBe('you@example.com')
            expect(control(page, 'Name').attributes('autocomplete')).toBe('name')
        },
        "Click in the empty email and press Tab. The field turns red, with your browser's message below it.":
            isRepaired,
        'Type noor@example.com in it. The message and the red go away.': async (page) => {
            await isRepaired(page)
            await control(page, EMAIL).setValue('noor@example.com')
            await flushPromises()
            expect(messageOf(page, EMAIL)).toBe('')
            expect(control(page, EMAIL).classes()).not.toContain('is-danger')
        },
        'In App.vue, add @keydown="message += \'.\'" to the email. One key in the field gives one dot below the buttons, not two. Then remove it.':
            async (_page, edit) => {
                const page = edit((code) =>
                    code.replace('type="email"', `type="email" @keydown="message += '.'"`),
                )
                await flushPromises()
                await control(page, EMAIL).trigger('keydown', { key: 'a' })
                expect(status(page)).toBe('.')
            },
    },

    '05-error-and-help': {
        'Below the name you see “Shown on your profile.”': async (page) => {
            await flushPromises()
            expect(messageOf(page, 'Name')).toBe('Shown on your profile.')
        },
        'Type noor as the name. The field turns red and says “This name is taken.” Add a letter, and the help is back.':
            async (page) => {
                const name = control(page, 'Name')
                await name.setValue('noor')
                await leave(page, 'Name')
                expect(messageOf(page, 'Name')).toBe('This name is taken.')
                expect(name.classes()).toContain('is-danger')
                expect(name.attributes('aria-invalid')).toBe('true')

                await name.setValue('noors')
                await flushPromises()
                expect(messageOf(page, 'Name')).toBe('Shown on your profile.')
                expect(name.classes()).not.toContain('is-danger')
            },
        'Fill in an email address, make the name noor again and press Enter. “Not saved. Please check the name.” appears.':
            async (page) => {
                await control(page, 'Name').setValue('noor')
                await fillAndSubmit(page)
                expect(status(page)).toBe('Not saved. Please check the name.')

                await control(page, 'Name').setValue('Noor')
                await submit(page)
                expect(status(page)).toBe('Saved.')
            },
        "Empty the email and press Tab in it. The browser's message still works.": isRepaired,
    },

    '06-slots-of-your-own': {
        'You see two boxes, with the titles “Profile” and “Form data”.': async (page) => {
            expect(panels(page).map((panel) => panel.get('h2').text())).toEqual([
                'Profile',
                'Form data',
            ])
        },
        '“Profile” has the three buttons below a line. “Form data” has no line and no empty space for buttons.':
            async (page) => {
                const [profile, data] = panels(page)
                expect(profile.findAll('.card-footer button')).toHaveLength(3)
                expect(data.find('.card-footer').exists()).toBe(false)
            },
        'Fill in an email address and press Enter. “Saved.” appears, as before.': async (page) => {
            await fillAndSubmit(page)
            expect(status(page)).toBe('Saved.')
        },
    },

    '07-use-confirm': {
        'Press “Delete account”. A dialog asks, with “Keep” and a red “Delete”. “Keep” has the focus, so a second Enter deletes nothing.':
            async (page) => {
                await press(page, 'Delete account')
                expect(findDialog().get('[role="alert"]').text()).toBe('Delete your account?')
                expect(findDialog().attributes('role')).toBe('alertdialog')
                expect(button(findDialog(), 'Delete').classes()).toContain('is-danger')
                expect(document.activeElement).toBe(button(findDialog(), 'Keep').element)
                expect(status(page)).toBe('')
                // An open dialog would stay for the next test
                await press(findDialog(), 'Keep')
                await vi.advanceTimersByTimeAsync(1000)
            },
        'Press Esc. The dialog closes, nothing is deleted, and “Delete account” has the focus again.':
            async (page) => {
                await press(page, 'Delete account')
                document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape' }))
                await vi.advanceTimersByTimeAsync(1000)
                expect(findDialog().exists()).toBe(false)
                expect(status(page)).toBe('')
                expect(document.activeElement).toBe(button(page, 'Delete account').element)
            },
        'Press Enter, then Tab to “Delete” and Enter again. “Account deleted.” appears.': async (
            page,
        ) => {
            await press(page, 'Delete account')
            await press(findDialog(), 'Delete')
            await vi.advanceTimersByTimeAsync(1000)
            expect(status(page)).toBe('Account deleted.')
            expect(document.activeElement).toBe(button(page, 'Delete account').element)
        },
    },
}

// The code that passes slots on, which has a test of its own below
testTrack('your-own-components', steps, checks, { examples: { '06-slots-of-your-own': 1 } })

/** Asks a question in an app of its own. The array gets the answer when there is one. */
async function ask() {
    const answers: boolean[] = []
    const page = mount(
        defineComponent({
            setup() {
                void useConfirm()('Is <b>this</b> text?').then((answer) => answers.push(answer))
                return () => h('div')
            },
        }),
        { global: { plugins: [Buefy] } },
    )
    await flushPromises()
    return { answers, page }
}

it.each([
    ['“Delete”', () => button(findDialog(), 'Delete').element.click(), true],
    ['“Keep”', () => button(findDialog(), 'Keep').element.click(), false],
    ['Esc', () => document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape' })), false],
    [
        'a click next to the dialog',
        () => findDialog().get<HTMLElement>('.modal-background').element.click(),
        false,
    ],
])('useConfirm answers %s', async (_name, act, expected) => {
    const { answers } = await ask()
    expect(findDialog().text()).toContain('Is <b>this</b> text?')
    expect(answers).toEqual([])
    act()
    await vi.advanceTimersByTimeAsync(1000)
    expect(answers).toEqual([expected])
    expect(findDialog().exists()).toBe(false)
})

it('useConfirm answers no and takes the dialog away when the page goes', async () => {
    const { answers, page } = await ask()
    page.unmount()
    await vi.advanceTimersByTimeAsync(1000)
    expect(answers).toEqual([false])
    expect(findDialog().exists()).toBe(false)
})

it('the code that passes slots on works around a table', () => {
    const text = mount(SlotsText, { global: { directives: { highlight: {} } } })
    const code = text
        .findAllComponents(CodeView)
        .map((block) => block.props('code') ?? '')
        .find((code) => code.includes('v-for'))
    const AppTable = defineComponent({
        components: { BTable },
        template: `<b-table :mobile-cards="false">${code}</b-table>`,
    })
    const page = mount(
        defineComponent({
            components: { AppTable, BTableColumn },
            template: `<AppTable :data="[{ id: 1, name: 'Noor' }]" detailed>
                <b-table-column v-slot="{ row }" label="Name">{{ row.name }}</b-table-column>
                <template #detail="{ row }">More about {{ row.name }}</template>
                <template #footer>The end</template>
            </AppTable>`,
        }),
    )
    expect(page.get('tbody td:last-child').text()).toBe('Noor')
    expect(page.get('tfoot').text()).toBe('The end')
    expect(page.find('.detail').exists()).toBe(false)
})
