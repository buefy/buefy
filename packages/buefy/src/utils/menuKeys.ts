import { findClosest, getKnown, isKnown } from './knownElements'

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

const SEARCH_TYPES = ['text', 'search', 'email', 'url', 'tel', 'password']

const isItem = (element: Element) => isKnown(element, 'item', '.dropdown-item, .has-link')

const isLinkItem = (element: Element) =>
    !!getKnown(element, 'item')?.hasLink?.() || element.matches('.has-link')

const isMenu = (element: Element) => isKnown(element, 'menu', '.dropdown-menu')

/** The menu that an element is in. An autocomplete has one too. */
const getMenu = (element: Element) => findClosest(element, isMenu)

/** The app can hide an item with `v-show`. jsdom and older browsers can't tell. */
const isVisible = (element: Element) =>
    element.checkVisibility?.({ visibilityProperty: true }) !== false

/** Whether an element is an item of this menu, or the link of one. */
function isStop(element: HTMLElement, menu: Element): boolean {
    let isFound = isItem(element) && !isLinkItem(element)
    let parent = element.parentElement
    while (parent && parent !== menu) {
        // what is inside belongs to that menu
        if (isMenu(parent)) isFound = false
        else if (!isFound && isLinkItem(parent)) {
            isFound = parent.querySelector('a[href], a[tabindex="0"]') === element
        }
        parent = parent.parentElement
    }
    return isFound
}

/**
 * The items that the arrow keys reach, in the order of the page: those that Tab stops at.
 *
 * @remarks
 * It reads the page, because the order in which items are created isn't the order in which they
 * are shown. Of an item with a link, it returns the link. A menu inside this one keeps its items.
 *
 * @param menu - What a dropdown opens, with the class `dropdown-menu`.
 */
export function getMenuItems(menu: Element): HTMLElement[] {
    // Not all elements: a menu can have thousands, and each key press asks for the items
    return Array.from(menu.querySelectorAll<HTMLElement>('a[href], [tabindex="0"]'))
        .filter((element) => isStop(element, menu))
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

/**
 * Whether it is a field to type in, such as the search of a menu, that has no use for the up and
 * down arrow. A number, a date or an autocomplete has, and so has a field that opens a menu itself.
 *
 * @remarks
 * A field in an item to choose belongs to that item, unlike one in a custom item, which is a `div`.
 */
export function isSearchField(element: Element, menu: Element): boolean {
    if (!element.matches('input:read-write') || element.matches('[tabindex="-1"]')) return false
    if (!SEARCH_TYPES.includes((element as HTMLInputElement).type)) return false
    if (element.matches('[list], [aria-autocomplete], [role]:not([role="searchbox"])')) return false
    if (getMenu(element) !== menu) return false
    const trigger = findClosest(element, (parent) =>
        isKnown(parent, 'trigger', '.dropdown-trigger'),
    )
    if (trigger && menu.contains(trigger)) return false
    const item = findClosest(
        element,
        (parent) => isLinkItem(parent) || (parent.matches('a') && isItem(parent)),
    )
    return !item && isVisible(element)
}

const isBefore = (element: Element, other: Element) =>
    !!(element.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING)

/** The first item after a search field. */
export const getItemAfterField = (items: HTMLElement[], field: Element) =>
    items.find((item) => isBefore(field, item))

/**
 * The search field above the first item. A custom item around the field doesn't count as the first.
 *
 * @param current - One of the items.
 */
export function getFieldBeforeItem(
    menu: Element,
    items: HTMLElement[],
    current: HTMLElement,
): HTMLElement | undefined {
    const above = items.slice(0, items.indexOf(current))
    return Array.from(menu.querySelectorAll<HTMLElement>('input'))
        .filter((field) => isBefore(field, current) && above.every((item) => item.contains(field)))
        .filter((field) => isSearchField(field, menu))
        .pop()
}

/** What a form has more of. Also if it is disabled, as a button often is until a form is filled in. */
const CONTROL = 'a, button, input, select, textarea, [contenteditable], [tabindex]'

/**
 * The search field that a menu starts with.
 *
 * @remarks
 * Without an item to choose, it can be a search that has no results yet, or a form. So it only counts
 * if the menu has nothing else to use, except for a button in the field itself that clears it.
 */
export function getFirstField(menu: Element, items: HTMLElement[]): HTMLElement | undefined {
    const field = Array.from(menu.querySelectorAll<HTMLElement>('input')).find((input) =>
        isSearchField(input, menu),
    )
    if (!field) return undefined
    if (items.every((item) => item.contains(field))) {
        const controls = Array.from(menu.querySelectorAll(CONTROL)).filter(isVisible)
        const box = findClosest(field, (parent) => isKnown(parent, 'control', '.control'))
        // the whole menu can be in the box of another field
        const ownBox = box && menu.contains(box) ? box : field
        const isOther = (control: Element) => !control.contains(field) && !ownBox.contains(control)
        return controls.some(isOther) ? undefined : field
    }
    return isBefore(field, items[0]) || items[0].contains(field) ? field : undefined
}

/**
 * Calls back when Tab leaves the menu. Call it for the `keydown`.
 *
 * @remarks
 * Only the browser knows where Tab stops: at one radio button of a group, in web components, at boxes
 * that scroll. For a menu in the body, it finds an empty element after the last stop, or before the
 * first one, because the focus could otherwise go to the browser itself.
 *
 * @param onLeave - Gets what has the focus next. `undefined` if that is up to the caller.
 */
export function watchTab(
    menu: HTMLElement,
    { shiftKey }: KeyboardEvent,
    isInBody: boolean,
    onLeave: (next?: Node | null) => void,
) {
    const onFocusout = ({ relatedTarget }: FocusEvent) => {
        if (!menu.contains(relatedTarget as Node | null)) onLeave(relatedTarget as Node | null)
    }
    const end = document.createElement('span')
    if (isInBody) {
        end.tabIndex = 0
        // the page must not scroll to it
        end.style.cssText = 'position: fixed; top: 0; outline: none'
        end.addEventListener('focus', () => onLeave())
        shiftKey ? menu.before(end) : menu.after(end)
    } else menu.addEventListener('focusout', onFocusout)
    // the browser moves the focus right after this event
    setTimeout(() => {
        end.remove()
        menu.removeEventListener('focusout', onFocusout)
    })
}

/** Ends the watch of the item that had the focus before, for each menu. */
const watches = new WeakMap<Element, () => void>()

/** Call it when the menu goes away itself. */
export const unwatchFocusedItem = (menu: Element | undefined) => menu && watches.get(menu)?.()

/**
 * Whether the user has moved the focus here with a key, and not with a click or a tap. Browsers that
 * don't know `:focus-visible` throw.
 */
export function isFocusFromKey(element: Element): boolean {
    try {
        return element.matches(':focus-visible')
    } catch {
        return false
    }
}

/**
 * Calls back if the item with the focus is removed or hidden, for example by a search. The browser
 * gives the focus to the page then, where no key of the menu works.
 *
 * It doesn't if something else has the focus since, or if the app took it away.
 *
 * @param onLost - Gets the item that was next to it.
 */
export function watchFocusedItem(
    menu: Element,
    items: HTMLElement[],
    item: HTMLElement,
    onLost: (neighbor?: HTMLElement) => void,
) {
    watches.get(menu)?.()
    const root = item.getRootNode() as Document | ShadowRoot
    const isThere = (element: Element) => element.isConnected && isVisible(element)
    const getActive = () => root.activeElement ?? document.activeElement
    const stop = () => {
        observer.disconnect()
        item.removeEventListener('focusout', onFocusout)
        watches.delete(menu)
    }
    const observer = new MutationObserver(() => {
        if (isThere(item)) return
        stop()
        const active = getActive()
        if (active && active !== document.body && active !== item) return
        const index = items.indexOf(item)
        onLost(items.slice(index).find(isThere) ?? items.slice(0, index).filter(isThere).pop())
    })
    const onFocusout = () => {
        // Chrome also fires it for an item that is about to be removed, and all browsers do when
        // the window loses the focus
        queueMicrotask(() => {
            if (isThere(item) && getActive() !== item) stop()
        })
    }
    observer.observe(menu, {
        attributeFilter: ['class', 'hidden', 'style'],
        childList: true,
        subtree: true,
    })
    item.addEventListener('focusout', onFocusout)
    watches.set(menu, stop)
}

/** The first item that has the selected value. */
export const getSelectedItem = (items: HTMLElement[]) =>
    items.find((element) => {
        const item = findClosest(element, isItem)
        return item && (getKnown(item, 'item')?.isActive?.() || item.matches('.is-active'))
    })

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
