import { expect, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'

import { control, testTrack } from '../testTrack'
import { steps } from './steps'

/** Dialogs, modals and toasts from code are outside of the page, so this looks everywhere. */
const find = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)]

/** Clicks a button by its text, and waits until what it opens or closes has done so. */
async function click(text: string) {
    const button = find('button').find((button) => button.textContent?.trim() === text)
    if (!button) throw new Error(`No button says "${text}"`)
    button.click()
    await settle()
}

async function pressEscape() {
    document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape' }))
    await settle()
}

async function settle() {
    await flushPromises()
    await vi.advanceTimersByTimeAsync(300)
}

const modals = () => find('.modal').filter((modal) => modal.style.display !== 'none')
const toasts = () => find('.toast').map((toast) => toast.textContent?.trim())
const membership = (page: VueWrapper) => page.get('p.block').text()
const variable = (name: string) =>
    getComputedStyle(document.documentElement).getPropertyValue(`--bulma-${name}`).trim()

testTrack(
    'from-vue-2',
    steps,
    {
        '01-v-model': {
            '“Name” has “Tomasz Nowak” in it. Change it, and the greeting follows.': async (
                page,
            ) => {
                await flushPromises()
                const name = control(page, 'Name')
                expect(name.element.value).toBe('Tomasz Nowak')
                await name.setValue('Tomek Nowak')
                expect(page.get('p.block').text()).toBe('Hello, Tomek Nowak!')
            },
            'Click “Show my card”. A card with the name opens.': async () => {
                await click('Show my card')
                expect(modals()).toHaveLength(1)
                expect(modals()[0].textContent).toContain('Tomasz Nowak')
            },
            'Click “Close”, open the card again and press Esc. It closes both times.': async () => {
                await click('Show my card')
                await click('Close')
                expect(modals()).toHaveLength(0)
                await click('Show my card')
                expect(modals()).toHaveLength(1)
                await pressEscape()
                expect(modals()).toHaveLength(0)
            },
        },

        '02-from-code': {
            'Click “Leave the club”. A dialog asks if you are sure.': async () => {
                await click('Leave the club')
                expect(modals()).toHaveLength(1)
                expect(modals()[0].textContent).toContain('Leave the club?')
            },
            'Click “Stay”. You are still a member.': async (page) => {
                await click('Leave the club')
                await click('Stay')
                expect(membership(page)).toBe('You are a member.')
                expect(toasts()).toEqual([])
            },
            'Press Tab until “Leave the club” has the focus, then Enter, then Esc. The dialog opens and closes, and you are still a member.':
                async (page) => {
                    // Enter is a click on a real button
                    expect(page.get('button').element.tabIndex).toBe(0)
                    await click('Leave the club')
                    expect(modals()).toHaveLength(1)
                    await pressEscape()
                    expect(modals()).toHaveLength(0)
                    expect(membership(page)).toBe('You are a member.')
                },
            'Click “Leave the club” again, then “Leave”. A toast says that you left, and so does the page.':
                async (page) => {
                    await click('Leave the club')
                    await click('Leave')
                    expect(toasts()).toEqual(['You left the club.'])
                    expect(membership(page)).toBe('You are not a member.')
                },
            'Click “Join the club”. A toast welcomes you back.': async (page) => {
                await click('Leave the club')
                await click('Leave')
                await click('Join the club')
                expect(toasts()).toContain('Welcome back!')
                expect(membership(page)).toBe('You are a member.')
            },
        },

        // jsdom has no colors of Buefy, so these look at the variables behind them
        '03-colors': {
            'The switch and “Save” are purple.': async () => {
                expect(['h', 's', 'l'].map((part) => variable(`primary-${part}`))).toEqual([
                    '256deg',
                    '60%',
                    '59%',
                ])
            },
            'The text on “Save” is white.': async () => {
                expect(variable('primary-invert-l')).toBe('100%')
            },
            'The link “games of May” is purple too.': async () => {
                expect(variable('link-h')).toMatch(/^(256deg|var\(--bulma-primary-h\))$/)
            },
            'Press Tab until the switch has the focus, then press Space twice. It turns gray, then purple again.':
                async (page) => {
                    // Space is a click on a native check box, and the color follows its state
                    const input = control(page, 'Send me the news').element as HTMLInputElement
                    const states = [input.checked]
                    for (let i = 0; i < 2; i++) {
                        input.click()
                        await flushPromises()
                        states.push(input.checked)
                    }
                    expect(states).toEqual([true, false, true])
                },
        },

        '04-what-else': {
            'The field has the label “Name”, with a tag next to it.': async (page) => {
                expect(page.get('label').text()).toContain('Name')
                expect(page.get('label .tag').text()).toBe('on your card')
            },
            'Click “Show my card”. A card with the name opens.': async () => {
                await click('Show my card')
                expect(modals()[0].textContent).toContain('Tomasz Nowak')
            },
            'Click “Close” on the card. It is gone, and there is no problem below the result.':
                async () => {
                    await click('Show my card')
                    await click('Close')
                    expect(modals()).toHaveLength(0)
                },
            'Press Tab until “Show my card” has the focus, then Enter, then Esc. The card opens and closes.':
                async (page) => {
                    expect(page.get('button').element.tabIndex).toBe(0)
                    await click('Show my card')
                    expect(modals()).toHaveLength(1)
                    await pressEscape()
                    expect(modals()).toHaveLength(0)
                },
        },
    },
    { isOldApp: true },
)
