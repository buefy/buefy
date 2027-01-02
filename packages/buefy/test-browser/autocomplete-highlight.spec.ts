import { userEvent } from 'vitest/browser'
import { expect, it } from 'vitest'

import { mount } from './mount'
import { part } from '../test-adapters/parts'

/*
 * With `keep-first`, the first item is highlighted for new data. After typing it also has to be
 * visible. Without another text the user stays where they are (#4710).
 */

const items = (name: string, count = 30) => Array.from({ length: count }, (_, i) => `${name} ${i}`)
const list = () => document.querySelector(part('autocomplete.content'))!
const settle = (ms = 50) => new Promise((resolve) => setTimeout(resolve, ms))
const type = (text: string) => userEvent.type(document.querySelector('input')!, text)
const scrollTo = async (top: number) => {
    list().scrollTop = top
    await settle()
}
const chooseInTheMiddle = async () => {
    const { left, top, height } = list().getBoundingClientRect()
    const item = document.elementFromPoint(left + 20, top + height / 2)!
    await userEvent.click(item.closest('a')!)
    // a taginput clears the text in the next frame
    await settle(100)
}
const highlighted = () => {
    const item = document.querySelector(part('autocomplete.option', 'highlighted'))!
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
    await type('n')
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
    await type('n')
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
    await type('n')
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

it('stays where the user is when infinite scroll adds items after a text without results', async () => {
    const state = mount(
        page('check-infinite-scroll @infinite-scroll="data = [...data, ...data]"'),
        { data: items('Item') },
    )
    await userEvent.click(document.querySelector('input')!)
    // the app ignores it, for example because it is too short
    await type('I')
    await settle()
    const end = list().scrollHeight - list().clientHeight
    await scrollTo(end)
    await expect.poll(() => state.data, { timeout: 1000 }).toHaveLength(60)
    expect(list().scrollTop).toBeCloseTo(end, 0)
})

it.each([
    ['new objects', `field="n"`, (names: string[]) => names.map((n) => ({ n }))],
    [
        'a group that grows',
        `field="n" group-field="type" group-options="items"`,
        (names: string[]) => [{ type: 'Group', items: names.map((n) => ({ n })) }],
    ],
    [
        'groups of the component',
        `field="n" group-field="type"`,
        (names: string[]) => names.map((n) => ({ n, type: 'Group' })),
    ],
])('stays where the user is when infinite scroll adds %s', async (_name, attributes, create) => {
    const names = items('Item')
    const state = mount(page(`check-infinite-scroll ${attributes}`), {
        data: create(names) as unknown[],
    })
    await userEvent.click(document.querySelector('input')!)
    await settle()
    for (const scrollTop of [505, 1200, 2000]) {
        list().scrollTop = scrollTop
        await settle()
        names.push(...items(`More ${scrollTop}`))
        state.data = create(names)
        await settle()
        expect(list().scrollTop).toBe(scrollTop)
    }
    expect(
        document.querySelector(part('autocomplete.option', 'highlighted'))!.textContent,
    ).toContain('Item 0')
})

it('stays where the user is when the parent renders again', async () => {
    const state = mount(
        page('').replace(':data="data"', `:data="data.filter((x) => x)" :placeholder="other"`),
        { data: items('Item'), other: 'a' },
    )
    await userEvent.click(document.querySelector('input')!)
    await settle()
    list().scrollTop = 505
    state.other = 'b'
    await settle()
    expect(document.querySelector('input')!.placeholder).toBe('b')
    expect(list().scrollTop).toBe(505)
})

it.each(['', 'Old'])('stays where the user is for other data with the text "%s"', async (text) => {
    const state = mount(page('v-model="text"'), { data: items('Old'), text })
    await userEvent.click(document.querySelector('input')!)
    await scrollTo(505)
    state.data = items('New')
    await settle()
    expect(
        document.querySelector(part('autocomplete.option', 'highlighted'))!.textContent,
    ).toContain('New 0')
    expect(list().scrollTop).toBe(505)
})

it('scrolls to the first item after typing, also if it is the same one', async () => {
    const state = mount(page(''), { data: items('Item') })
    await userEvent.click(document.querySelector('input')!)
    await type('I')
    await scrollTo(505)
    state.data = items('Item')
    await settle()
    expect(highlighted()).toEqual({ text: 'Item 0', isVisible: true })
})

it.each([
    ['a taginput', '<b-taginput v-model="chosen" autocomplete'],
    ['an autocomplete', '<b-autocomplete keep-open @select="(item) => item && chosen.push(item)"'],
])('stays where the user is while they choose items of %s', async (_name, start) => {
    const state = mount(
        `${start} open-on-focus keep-first
            :data="data.filter((item) => !chosen.includes(item))" />`,
        { data: items('Item', 60), chosen: [] as string[] },
    )
    await userEvent.click(document.querySelector('input')!)
    for (const [index, scrollTop] of [500, 600, 700].entries()) {
        await scrollTo(scrollTop)
        await chooseInTheMiddle()
        expect(state.chosen).toHaveLength(index + 1)
        expect(list().scrollTop).toBe(scrollTop)
    }
})

it('shows the first item again when choosing one clears the typed text', async () => {
    const state = mount(
        `<b-taginput v-model="chosen" autocomplete open-on-focus keep-first
            :data="data.filter((item) => item.includes(text) && !chosen.includes(item))"
            @typing="(value) => (text = value)" />`,
        { data: items('Item', 60), chosen: [] as string[], text: '' },
    )
    await userEvent.click(document.querySelector('input')!)
    await scrollTo(500)
    await type('1')
    await settle()
    expect(highlighted()).toEqual({ text: 'Item 1', isVisible: true })

    await scrollTo(150)
    await chooseInTheMiddle()
    expect(state.chosen).toHaveLength(1)
    expect(state.text).toBe('')
    expect(highlighted()).toEqual({ text: 'Item 0', isVisible: true })
})

it('shows the first item of results that arrive later, also of a late older answer', async () => {
    const state = mount(page(''), { data: items('Old') })
    await userEvent.click(document.querySelector('input')!)
    await scrollTo(505)
    await type('a')
    await type('b')
    await settle()
    expect(list().scrollTop).toBe(505)
    for (const text of ['a', 'ab']) {
        state.data = items(text)
        await settle()
        expect(highlighted()).toEqual({ text: `${text} 0`, isVisible: true })
    }
})

it.each([':data="data" v-model="text"', 'v-model="text" :data="data"'])(
    'scrolls once if the app sets the text and the data with %s',
    async (attributes) => {
        const state = mount(`<b-autocomplete ${attributes} open-on-focus keep-first />`, {
            data: items('Old'),
            text: '',
        })
        await userEvent.click(document.querySelector('input')!)
        await scrollTo(505)
        Object.assign(state, { data: items('New'), text: 'New' })
        await settle()
        expect(highlighted()).toEqual({ text: 'New 0', isVisible: true })

        await scrollTo(505)
        state.data = items('New')
        await settle()
        expect(list().scrollTop).toBe(505)
    },
)
