/** What a key press can move the focus to when the focus isn't on an item yet. */
export type MenuEdge = 'first' | 'last'

/** What the user has typed to find an item. */
export interface TypedText {
    text: string
    /** In milliseconds. */
    time: number
}

/** A longer pause starts a new word. */
const TYPING_PAUSE = 500

const ITEM = '.dropdown-item, .has-link'

/** The app can hide an item with `v-show`. jsdom and older browsers can't tell. */
const isVisible = (element: Element) =>
    element.checkVisibility?.({ visibilityProperty: true }) !== false

/**
 * The items that the arrow keys reach, in the order of the page: those that Tab stops at.
 *
 * @remarks
 * It reads the page, because the order in which items are created isn't the order in which they
 * are shown. Of an item with a link, it returns the link. A menu inside this one keeps its items.
 *
 * @param menu - The element with the class `dropdown-menu`.
 */
export function getMenuItems(menu: Element): HTMLElement[] {
    return Array.from(menu.querySelectorAll(ITEM))
        .filter((item) => item.closest('.dropdown-menu') === menu)
        .map((item) =>
            item.matches('.has-link')
                ? item.querySelector<HTMLElement>('a[href], a[tabindex="0"]')
                : (item as HTMLElement),
        )
        .filter((item): item is HTMLElement => !!item && item.matches('[tabindex="0"], a[href]'))
        .filter(isVisible)
}

/**
 * The item that a key moves the focus to. The ends of the menu are the last stop, because a screen
 * reader doesn't tell its user that the focus went back to the start.
 *
 * @param current - One of the items.
 * @returns `undefined` for any other key.
 */
export function getItemForKey(
    items: HTMLElement[],
    current: HTMLElement,
    key: string,
): HTMLElement | undefined {
    const index = items.indexOf(current)
    switch (key) {
        case 'ArrowDown':
            return items[Math.min(index + 1, items.length - 1)]
        case 'ArrowUp':
            return items[Math.max(index - 1, 0)]
        case 'Home':
            return items[0]
        case 'End':
            return items[items.length - 1]
        default:
            return undefined
    }
}

/** The first item that has the selected value. */
export const getSelectedItem = (items: HTMLElement[]) =>
    items.find((item) => item.closest(ITEM)?.matches('.is-active'))

/** Whether a key types a letter or a digit, in any script. See {@link isTypingName} for Space. */
export const isTypedCharacter = (key: string) => /^[\p{L}\p{M}\p{N}]$/u.test(key)

/** Whether a name is being typed. Space is then a part of it, instead of choosing the item. */
export const isTypingName = (typed: TypedText | undefined, time = Date.now()) =>
    !!typed && time - typed.time <= TYPING_PAUSE

/** Adds a character to what was typed shortly before. */
export function addTypedCharacter(
    previous: TypedText | undefined,
    character: string,
    time = Date.now(),
): TypedText {
    const start = previous && isTypingName(previous, time) ? previous.text : ''
    return { text: start + character.toLowerCase(), time }
}

/** Line breaks and indents of a template are one space on the page. */
const getName = (item: HTMLElement) =>
    (item.textContent ?? '').replace(/\s+/g, ' ').trim().toLowerCase()

/**
 * The next item that starts with the typed text, from the current one on and then from the top.
 *
 * The same letter again and again goes from one match to the next.
 */
export function findTypedItem(
    items: HTMLElement[],
    current: HTMLElement,
    typed: string,
): HTMLElement | undefined {
    const characters = Array.from(typed)
    const isRepeated = characters.every((character) => character === characters[0])
    const text = isRepeated ? characters[0] : typed
    // while a word is typed, the current item can still be the right one
    const start = items.indexOf(current) + (isRepeated ? 1 : 0)
    return [...items.slice(start), ...items.slice(0, start)].find((item) =>
        getName(item).startsWith(text),
    )
}
