import { afterEach, describe, expect, it } from 'vitest'
import {
    addTypedCharacter,
    findTypedItem,
    getItemForKey,
    getMenuItems,
    getSelectedItem,
    isTypedCharacter,
} from './menuKeys'

const item = (text: string, attributes = '') =>
    `<a class="dropdown-item" tabindex="0" ${attributes}>${text}</a>`

function createItems(content: string) {
    document.body.innerHTML = `<div class="dropdown-menu">${content}</div>`
    return getMenuItems(document.querySelector('.dropdown-menu')!)
}
const textOf = (element?: Element) => element?.textContent?.trim()

describe('menuKeys', () => {
    afterEach(() => {
        document.body.innerHTML = ''
    })

    describe('getMenuItems', () => {
        it('finds what Tab stops at, in the order of the page', () => {
            const items = createItems(`
                ${item('One')}
                <hr class="dropdown-divider">
                <div class="dropdown-item" tabindex="0">Custom</div>
                <div class="dropdown-item">Not focusable</div>
                <div class="has-link"><a href="#a">Link</a></div>
                <div class="has-link"><a>No address</a></div>
                <div class="has-link"><span>No link</span></div>
                <button>Not an item</button>
                ${item('Off', 'aria-disabled="true"')}`)
            expect(items.map(textOf)).toEqual(['One', 'Custom', 'Link', 'Off'])
        })

        it('leaves the items of a menu inside to that menu', () => {
            const items = createItems(`
                ${item('One')}
                <div class="dropdown-item">
                    <div class="dropdown-menu">${item('Inner')}</div>
                </div>`)
            expect(items.map(textOf)).toEqual(['One'])
        })

        it('skips hidden items', () => {
            const items = createItems(item('One') + item('Two'))
            items[0].checkVisibility = () => false
            expect(getMenuItems(document.querySelector('.dropdown-menu')!)).toEqual([items[1]])
        })
    })

    it.each([
        ['ArrowDown', 'A', 'B'],
        ['ArrowDown', 'C', 'C'],
        ['ArrowUp', 'B', 'A'],
        ['ArrowUp', 'A', 'A'],
        ['Home', 'C', 'A'],
        ['End', 'A', 'C'],
        ['ArrowLeft', 'B', undefined],
        ['Tab', 'B', undefined],
    ])('%s on %s goes to %s', (key, from, to) => {
        const items = createItems(item('A') + item('B') + item('C'))
        const current = items.find((element) => textOf(element) === from)!
        expect(textOf(getItemForKey(items, current, key))).toBe(to)
    })

    it('finds the selected item, also with a link', () => {
        const link = '<div class="has-link is-active"><a href="#a">Link</a></div>'
        expect(textOf(getSelectedItem(createItems(item('A') + link)))).toBe('Link')
        expect(getSelectedItem(createItems(item('A')))).toBeUndefined()
    })

    it.each([
        ['a', true],
        ['É', true],
        ['7', true],
        ['字', true],
        [' ', false],
        ['/', false],
        ['Enter', false],
        ['Dead', false],
    ])('knows whether "%s" is a letter or a digit: %s', (key, expected) => {
        expect(isTypedCharacter(key)).toBe(expected)
    })

    it('starts a new word after a pause', () => {
        const first = addTypedCharacter(undefined, 'N', 1000)
        const second = addTypedCharacter(first, 'e', 1500)
        expect(second.text).toBe('ne')
        expect(addTypedCharacter(second, 'x', 2001).text).toBe('x')
    })

    it.each([
        ['c', 'Apple', 'Cherry'],
        ['c', 'Cherry', 'Citron'],
        ['c', 'Citron', 'Cherry'],
        ['cc', 'Cherry', 'Citron'],
        ['ci', 'Cherry', 'Citron'],
        ['ci', 'Citron', 'Citron'],
        ['a', 'Apple', 'Apple'],
        ['x', 'Apple', undefined],
    ])('finds "%s" from %s: %s', (typed, from, to) => {
        const items = createItems(item('Apple') + item(' Cherry ') + item('<b>Citron</b>'))
        const current = items.find((element) => textOf(element) === from)!
        expect(textOf(findTypedItem(items, current, typed))).toBe(to)
    })
})
