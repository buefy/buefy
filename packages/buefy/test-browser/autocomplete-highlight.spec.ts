import { userEvent } from 'vitest/browser'
import { expect, it } from 'vitest'

import { mount } from './mount'

/*
 * With `keep-first`, the first item is highlighted for new data. It also has to be visible (#4710).
 */

const items = (name: string, count = 30) => Array.from({ length: count }, (_, i) => `${name} ${i}`)
const list = () => document.querySelector('.dropdown-content')!
const settle = () => new Promise((resolve) => setTimeout(resolve, 50))
const highlighted = () => {
    const item = document.querySelector('.is-hovered')!
    const { top, bottom } = item.getBoundingClientRect()
    const box = list().getBoundingClientRect()
    return {
        text: item.textContent?.trim(),
        isVisible: top >= box.top - 1 && bottom <= box.bottom + 1,
    }
}
const page = (attributes: string, slots = '') => `
    <div style="height: 300px"></div>
    <b-autocomplete :data="data" open-on-focus keep-first ${attributes}>${slots}</b-autocomplete>
    <div style="height: 2000px"></div>`

it.each(['', 'append-to-body'])('scrolls to the first item for new data %s', async (attributes) => {
    const state = mount(page(attributes), { data: items('Old') })
    await userEvent.click(document.querySelector('input')!)
    await settle()
    // partly out of the window: showing the item in the page too would scroll the page
    window.scrollTo(0, 400)
    list().scrollTop = 505
    await settle()

    state.data = items('New')
    await settle()
    expect(highlighted()).toEqual({ text: 'New 0', isVisible: true })
    expect(window.scrollY).toBe(400)
})

it('shows the first item below a high header', async () => {
    const header = '<template #header><div style="height: 250px">Header</div></template>'
    const state = mount(page('', header), { data: items('Old') })
    await userEvent.click(document.querySelector('input')!)
    await settle()
    list().scrollTop = 700
    state.data = items('New')
    await settle()
    expect(highlighted()).toEqual({ text: 'New 0', isVisible: true })
})

it('shows the name of the first group too', async () => {
    const group = (name: string) => [{ type: name, items: items(name) }]
    const state = mount(page('group-field="type" group-options="items"'), { data: group('Old') })
    await userEvent.click(document.querySelector('input')!)
    await settle()
    list().scrollTop = 505
    state.data = group('New')
    await settle()
    expect(highlighted()).toEqual({ text: 'New 0', isVisible: true })
    expect(list().scrollTop).toBe(0)
})

it('stays where the user is when infinite scroll adds items', async () => {
    const state = mount(page('check-infinite-scroll'), { data: items('Item') })
    await userEvent.click(document.querySelector('input')!)
    await settle()
    list().scrollTop = 505
    state.data = [...state.data, ...items('More')]
    await settle()
    expect(list().scrollTop).toBe(505)
})
