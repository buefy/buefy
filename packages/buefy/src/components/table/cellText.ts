/** What is no part of the text, or tells what a control does and not what the row is about. */
const SKIPPED = new Set(
    'audio button canvas input noscript object script select style svg template textarea video'.split(
        ' ',
    ),
)

/** Enough to tell rows apart, and short enough to listen to for each of them. */
const MAX_LENGTH = 100

// Not one selector for `matches()`: a table can ask this for thousands of cells at once
const isSkipped = (element: Element) =>
    SKIPPED.has(element.localName) ||
    element.hasAttribute('hidden') ||
    element.getAttribute('aria-hidden') === 'true' ||
    element.getAttribute('role') === 'button' ||
    element.classList.contains('icon')

/**
 * The text that people see in a cell, on one line and not longer than 100 characters. Empty if there
 * is none.
 *
 * @remarks
 * Reads the styles, so call it only for a cell on the page. Leaves out what is hidden, such as the
 * full number next to a masked one, because the result is read aloud. Text for screen readers only
 * (`is-sr-only`) isn't hidden in that sense.
 */
export function getCellText(cell: Element): string {
    if (!cell.firstChild) return ''
    const text = readText(cell, '').replace(/\s+/g, ' ').trim()
    if (text.length <= MAX_LENGTH) return text
    // not by UTF-16 units, which would cut an emoji in half
    const characters = Array.from(text)
    return characters.length > MAX_LENGTH
        ? `${characters.slice(0, MAX_LENGTH).join('').trimEnd()}…`
        : text
}

/** Adds the text of an element to the text before it. */
function readText(element: Element, before: string): string {
    if (isSkipped(element)) return before
    const { display, visibility } = getComputedStyle(element)
    if (display === 'none') return before
    // off the page a browser has no styles, so nothing tells whether the text is hidden (jsdom does
    // the same for some elements, but not for cells)
    if (!display && element.localName === 'td') return before
    // its children can be visible again, but its own text isn't
    const isVisible = visibility !== 'hidden' && visibility !== 'collapse'
    const isClosed = element.localName === 'details' && !element.hasAttribute('open')
    const isInline = /^(inline|contents)/.test(display) && element.localName !== 'br'
    const gap = isInline ? '' : ' '
    let text = before + gap
    for (let child = element.firstChild as Node | null; child; child = child.nextSibling) {
        // the rest would be cut off, and a cell can hold a whole document
        if (text.length > MAX_LENGTH * 4) break
        if (child.nodeType === Node.TEXT_NODE) {
            if (isVisible && !isClosed) text += child.nodeValue!.replace(/\s+/g, ' ')
        } else if (child instanceof Element && (!isClosed || child.localName === 'summary')) {
            text = readText(child, text)
        }
    }
    return text + gap
}
