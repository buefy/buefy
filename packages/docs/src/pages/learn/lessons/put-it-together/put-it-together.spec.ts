import { expect, it, vi } from 'vitest'
import { DOMWrapper } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'

import { control, lessons, mountApp, solutionOf, testTrack } from '../testTrack'
import { steps } from './steps'

const CREW = [
    'Piotr Wilk',
    'Joan Okafor',
    'Ibrahim Sesay',
    'Mariana Duarte',
    'Ruben Ortega',
    'Keiko Mori',
    'Meera Iyer',
    'Hannah Lindqvist',
]
const LEILA = 'Leila Haddad'

type Part = VueWrapper | DOMWrapper<Element>

/** Waits until a dialog, a modal or a snackbar has opened or closed. */
const settle = () => vi.advanceTimersByTimeAsync(1000)

const body = () => new DOMWrapper(document.body)

/** The label of a button that has one, or its text. */
const nameOf = (button: DOMWrapper<Element>) => button.attributes('aria-label') ?? button.text()

function button(page: Part, name: string) {
    const found = page.findAll('button').find((button) => nameOf(button) === name)
    if (!found) throw new Error(`No button has the name "${name}"`)
    return found
}

/** What Enter does with a focused button in a browser, and what jsdom has no keys for. */
async function press(page: Part, name: string) {
    const { element } = button(page, name)
    element.focus()
    expect(document.activeElement).toBe(element)
    element.click()
    await settle()
}

async function pressEscape() {
    document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape' }))
    await settle()
}

const focused = () => nameOf(new DOMWrapper(document.activeElement!))

const names = (page: Part) => page.findAll('td[data-label="Name"] strong').map((e) => e.text())
const count = (page: Part) => page.get('main [role="status"]').text()

async function sortBy(page: Part, label: string) {
    const header = page.findAll('th .th-wrap').find((header) => header.text() === label)
    if (!header) throw new Error(`No column "${label}" to sort by`)
    await header.trigger('click')
    await settle()
}

const modal = () => body().find('.modal form')

async function openForm(page: Part) {
    await press(page, 'Add somebody')
    expect(modal().exists()).toBe(true)
}

const field = (page: VueWrapper, label: string) => control(page, `${label} (required)`)

const submit = async () => {
    modal().get<HTMLButtonElement>('[type="submit"]').element.click()
    await settle()
}

async function addSomebody(page: VueWrapper, name: string) {
    await openForm(page)
    await field(page, 'Name').setValue(name)
    await field(page, 'Email').setValue('leila@example.com')
    await submit()
}

const addLeila = (page: VueWrapper) => addSomebody(page, LEILA)

const dialog = () => body().find('.dialog')
const snackbars = () => body().findAll('.snackbar')

async function removeSomebody(page: Part, name: string) {
    await press(page, `Remove ${name}`)
    expect(dialog().text()).toContain(name)
    await press(dialog(), 'Remove')
    expect(names(page)).not.toContain(name)
}

const search = (page: VueWrapper) => control(page, 'Search by name')

async function searchFor(page: VueWrapper, text: string) {
    await search(page).setValue(text)
    await settle()
}

testTrack('put-it-together', steps, {
    '01-the-list': {
        'The table has eight rows. The first is Piotr Wilk, who joined in September 2016.': async (
            page,
        ) => {
            expect(names(page)).toEqual(CREW)
            const [first] = page.findAll('tbody tr')
            expect(first.text()).toContain('piotr@example.com')
            expect(first.text()).toContain('Engineer')
            const day = new Date(2016, 8, 12)
            expect(first.get('td[data-label="Joined"]').text()).toBe(
                new Intl.DateTimeFormat(undefined, { dateStyle: 'long' }).format(day),
            )
        },
        'The tags have three colors, and each one still says the role.': async (page) => {
            const tags = page.findAll('td .tag')
            expect(tags).toHaveLength(8)
            const looks = new Set(tags.map((tag) => `${tag.text()} ${tag.classes().join(' ')}`))
            const colors = new Set(tags.map((tag) => tag.classes().sort().join(' ')))
            expect(looks.size).toBe(3)
            expect(colors.size).toBe(3)
        },
        'Press Tab until “Name” has the focus, then Enter. Hannah Lindqvist moves to the top. Click “Joined”, and Piotr Wilk is back there.':
            async (page) => {
                await sortBy(page, 'Name')
                expect(names(page)).toEqual([...CREW].sort())
                await sortBy(page, 'Joined')
                expect(names(page)).toEqual(CREW)
            },
        "In your timeZone, change UTC to America/New_York. Every date is a day early. Without a timeZone, that's what people in New York would see. Then change it back. Did you solve it another way? Then tick this check without trying it.":
            async (_page, edit) => {
                const page = edit((code) => code.replace("'UTC'", "'America/New_York'"))
                await settle()
                expect(page.get('td[data-label="Joined"]').text()).toBe(
                    new Intl.DateTimeFormat(undefined, { dateStyle: 'long' }).format(
                        new Date(2016, 8, 11),
                    ),
                )
            },
        'Change (crew) to ([]). Your text for an empty list appears. Then change it back.': async (
            _page,
            edit,
        ) => {
            const page = edit((code) => code.replace('(crew)', '([])'))
            await settle()
            expect(page.get('.is-empty').text()).toBe('No crew yet. Who will be the first?')
        },
    },

    '02-add-a-member': {
        'Open the form, type “Leila Haddad” without clicking anywhere, and press “Save”. The form stays open, and the focus is in the email field. Press Tab without typing anything: the field turns red.':
            async (page) => {
                await openForm(page)
                expect(document.activeElement).toBe(field(page, 'Name').element)
                await field(page, 'Name').setValue(LEILA)
                await submit()
                expect(modal().exists()).toBe(true)
                expect(modal().get(':invalid:not(form)').element).toBe(field(page, 'Email').element)
                await field(page, 'Email').trigger('blur')
                await settle()
                expect(field(page, 'Email').classes()).toContain('is-danger')
                expect(names(page)).toEqual(CREW)
            },
        "Type leila@example.com and press Enter. The ninth row is Leila Haddad, with today's date, and a toast says so.":
            async (page) => {
                // An evening on which it is tomorrow already in some places
                vi.setSystemTime(new Date(2026, 11, 27, 23, 30))
                await addLeila(page)
                expect(names(page)).toEqual([...CREW, LEILA])
                expect(page.findAll('td[data-label="Joined"]')[8].text()).toBe(
                    new Intl.DateTimeFormat(undefined, { dateStyle: 'long' }).format(new Date()),
                )
                expect(body().get('.toast').text()).toBe('Leila Haddad is on the crew.')
                expect(focused()).toBe('Add somebody')
            },
        'Open the form again and press Tab many times. The focus goes round in the form and never gets out.':
            async (page) => {
                await openForm(page)
                const inside = body().get('.modal').findAll<HTMLElement>('button, input, select')
                inside.at(-1)!.element.focus()
                await inside.at(-1)!.trigger('keydown', { key: 'Tab' })
                expect(document.activeElement).toBe(inside[0].element)
            },
        'Press Esc. There are still nine rows, and “Add somebody” has the focus.': async (page) => {
            await addLeila(page)
            await openForm(page)
            await pressEscape()
            expect(modal().exists()).toBe(false)
            expect(names(page)).toHaveLength(9)
            expect(focused()).toBe('Add somebody')
        },
        'Add somebody with the name <b>Ann</b>. The toast shows the name just like that, and nothing in it is bold.':
            async (page) => {
                await addSomebody(page, '<b>Ann</b>')
                expect(body().get('.toast').text()).toBe('<b>Ann</b> is on the crew.')
                expect(body().find('.toast b').exists()).toBe(false)
            },
    },

    '03-remove-with-undo': {
        'Press the bin of Keiko Mori, then Esc. The row is still there, and its bin has the focus.':
            async (page) => {
                await press(page, 'Remove Keiko Mori')
                expect(dialog().text()).toContain('Remove Keiko Mori from the crew?')
                await pressEscape()
                expect(dialog().exists()).toBe(false)
                expect(names(page)).toEqual(CREW)
                expect(focused()).toBe('Remove Keiko Mori')
            },
        'Press Enter and choose “Remove”. The row is gone, and “Undo” has the focus.': async (
            page,
        ) => {
            await removeSomebody(page, 'Keiko Mori')
            expect(focused()).toBe('Undo')
            // Nobody presses it, and the focus goes back into the page
            await vi.advanceTimersByTimeAsync(11000)
            expect(snackbars()).toHaveLength(0)
            expect(focused()).toBe('Add somebody')
        },
        'Press Enter. Keiko Mori is back above Meera Iyer, who joined on the same day, and the bin has the focus again.':
            async (page) => {
                await removeSomebody(page, 'Keiko Mori')
                await press(body(), 'Undo')
                expect(names(page)).toEqual(CREW)
                expect(focused()).toBe('Remove Keiko Mori')
            },
        'Remove Joan Okafor and right after that Meera Iyer. You see two messages. Press “Undo” in the one about Joan Okafor: that row comes back, and Meera Iyer stays away.':
            async (page) => {
                await removeSomebody(page, 'Joan Okafor')
                await removeSomebody(page, 'Meera Iyer')
                expect(snackbars()).toHaveLength(2)
                const first = snackbars().find((bar) => bar.text().includes('Joan Okafor'))!
                await press(first, 'Undo')
                expect(names(page)).toEqual(CREW.filter((name) => name !== 'Meera Iyer'))
            },
    },

    '04-find-and-fit': {
        'Type an in the search box. Joan Okafor, Mariana Duarte and Hannah Lindqvist are left, and the line says “3 of 8 people”.':
            async (page) => {
                expect(count(page)).toBe('8 of 8 people')
                await searchFor(page, 'AN')
                expect(names(page)).toEqual(['Joan Okafor', 'Mariana Duarte', 'Hannah Lindqvist'])
                expect(count(page)).toBe('3 of 8 people')

                await removeSomebody(page, 'Joan Okafor')
                expect(count(page)).toBe('2 of 7 people')
            },
        'Remove Joan Okafor, then search for joan. The table says that nobody has that name.':
            async (page) => {
                await removeSomebody(page, 'Joan Okafor')
                await searchFor(page, 'joan')
                expect(names(page)).toEqual([])
                expect(page.get('.is-empty').text()).toBe('Nobody has that name.')
            },
        'Add somebody now. The search box is empty, and the new row is there.': async (page) => {
            await searchFor(page, 'joan')
            await addLeila(page)
            expect((search(page).element as HTMLInputElement).value).toBe('')
            expect(names(page)).toEqual([...CREW, LEILA])
        },
        'Find the line that counts in your code. It has role="status". Without it the page looks the same, but a screen reader stays silent.':
            async (page) => {
                expect(page.findAll('main [role="status"]')).toHaveLength(1)
            },
        'Zoom in with Ctrl and +, or make the window narrow. “Add somebody” is as wide as the search box.':
            async (page) => {
                expect(page.get('.b-table .table-wrapper').classes()).toContain('has-mobile-cards')
                const add = button(page, 'Add somebody')
                expect(add.classes()).toContain('is-fullwidth')
                expect(add.element.parentElement!.className).toBe('column is-narrow')
            },
        'Press Tab until the theme switcher has the focus, then use the arrow keys. Only the result turns dark.':
            async (page) => {
                const choose = async (theme: string) => {
                    await page.get(`header input[value="${theme}"]`).setValue(true)
                    await settle()
                }
                await choose('dark')
                expect(document.documentElement.dataset.theme).toBe('dark')
                await choose('system')
                expect(document.documentElement.dataset.theme).toBeUndefined()
            },
    },
})

it.each(lessons.filter((lesson) => /^put-it-together\/0[234]/.test(lesson)))(
    '%s never runs code in a name',
    async (lesson) => {
        const name = 'Ann <img src="x" onerror="alert(1)">'
        const page = mountApp(solutionOf(lesson))
        await addSomebody(page, name)
        expect(body().get('.toast').text()).toBe(`${name} is on the crew.`)
        if (page.find(`[id^="remove-"]`).exists()) {
            await removeSomebody(page, name)
            expect(snackbars()[0].text()).toContain(name)
        }
        expect(body().find('img').exists()).toBe(false)
    },
)

it('shows somebody who is added with a new array too', async () => {
    const project = solutionOf('put-it-together/02-add-a-member')
    const code = project['App.vue'].replace(
        /members\.value\.push\((.*)\)/,
        'members.value = [...members.value, $1]',
    )
    expect(code).not.toBe(project['App.vue'])
    const page = mountApp({ ...project, 'App.vue': code })
    await addLeila(page)
    expect(names(page)).toEqual([...CREW, LEILA])
})
