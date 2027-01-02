import { userEvent } from 'vitest/browser'
import { expect, it } from 'vitest'

import { mount } from './mount'
import { anyPart, part } from '../test-adapters/parts'

const isVisible = (selector: string) =>
    (document.querySelector(selector)?.getBoundingClientRect().height ?? 0) > 0
/** With the time that a click waits, a menu has about a second to close. */
const becomesHidden = (selector: string) =>
    expect.poll(() => isVisible(selector), { timeout: 700 }).toBe(false)
const click = async (selector: string) => {
    await userEvent.click(document.querySelector(selector)!)
    // longer than the transition of a menu
    await new Promise((resolve) => setTimeout(resolve, 300))
}
const outer = (content: string, attributes = '') => `
    <b-dropdown ${attributes}>
        <template #trigger><button class="outer">Outer</button></template>
        <b-dropdown-item custom>${content}</b-dropdown-item>
    </b-dropdown>
    <p style="margin-top: 400px">Outside</p>`

it.each([
    ['', ''],
    ['', 'append-to-body'],
    ['append-to-body', ''],
    ['append-to-body', 'append-to-body'],
])(
    'keeps a dropdown open with a click in the menu of one inside: "%s", "%s"',
    async (outerAttribute, innerAttribute) => {
        const inner = `
            <b-dropdown ${innerAttribute}>
                <template #trigger><button class="inner">Inner</button></template>
                <b-dropdown-item class="item">Item</b-dropdown-item>
            </b-dropdown>`
        mount(outer(inner, outerAttribute))
        await click('.outer')
        await click('.inner')
        expect(isVisible('.item')).toBe(true)
        await click('.item')
        await becomesHidden('.item')
        expect(isVisible('.inner')).toBe(true)
        await click('p')
        await becomesHidden('.inner')
    },
)

it.each(['', 'append-to-body'])(
    'keeps a dropdown open when an autocomplete inside selects an item: "%s"',
    async (attribute) => {
        const inner = `<b-autocomplete ${attribute} open-on-focus :data="['Angular', 'Vue']" />`
        mount(outer(inner))
        await click('.outer')
        await click('input')
        await click(`${part('autocomplete')} a${anyPart('dropdown.item', 'autocomplete.option')}`)
        expect(document.querySelector('input')!.value).toBe('Angular')
        expect(isVisible('input')).toBe(true)
    },
)

it('keeps a dropdown open when a date picker inside selects a day', async () => {
    const inner = `<b-datepicker append-to-body :focused-date="new Date(2026, 0, 1)" />`
    mount(outer(inner))
    await click('.outer')
    await click('input')
    await click(`${part('datepicker.day')}[role="button"]`)
    expect(document.querySelector('input')!.value).not.toBe('')
    expect(isVisible('input')).toBe(true)
})

it.each(['', 'append-to-body'])(
    'keeps a dropdown open when a click removes the menu inside: "%s"',
    async (attribute) => {
        const inner = `
            <section v-for="row in rows" :key="row">
                <b-dropdown ${attribute}>
                    <template #trigger><button class="inner">{{ row }}</button></template>
                    <b-dropdown-item class="item" @click="rows = []">Delete</b-dropdown-item>
                </b-dropdown>
            </section>
            <i class="rest">Rest</i>`
        mount(outer(inner), { rows: ['Row'] })
        await click('.outer')
        await click('.inner')
        await click('.item')
        expect(document.querySelector('.inner')).toBeNull()
        expect(isVisible('.rest')).toBe(true)
    },
)

it.each(['', 'append-to-body'])(
    'keeps a sidebar open with a click in a menu inside: "%s"',
    async (attribute) => {
        mount(
            `<b-sidebar :model-value="true" :can-cancel="['outside']">
                <b-dropdown ${attribute}>
                    <template #trigger><button class="inner">Inner</button></template>
                    <b-dropdown-item class="item">Item</b-dropdown-item>
                </b-dropdown>
            </b-sidebar>
            <p style="margin: 400px">Outside</p>`,
        )
        await click('.inner')
        await click('.item')
        expect(isVisible('.inner')).toBe(true)
        await click('p')
        await becomesHidden('.inner')
    },
)
