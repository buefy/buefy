type Attributes = Record<string, unknown>

const keyListener = /^onKey(?:down|up|press)/
const clickListener = /^onClick/

const hasListener = (attrs: Attributes, name: RegExp) =>
    Object.keys(attrs).some((key) => name.test(key) && !!attrs[key])

/**
 * Whether the app listens to key presses of a component by itself. Then the component must neither
 * handle Enter and Space nor call itself a button: before components did this, apps called their
 * click handler from such a listener, which would now run twice. `$attrs` doesn't tell which keys
 * the app listens to, so `@keydown.esc` counts too.
 */
export const hasKeyListener = (attrs: Attributes) => hasListener(attrs, keyListener)

/** Whether the app listens to clicks on a component. */
export const hasClickListener = (attrs: Attributes) => hasListener(attrs, clickListener)

/**
 * Whether the browser gives an `<a>` nothing for the keyboard. Without `href` it has no role, Tab
 * skips it and keys do nothing, so a component that lets users click on it has to add all three.
 */
export const isAnchorWithoutHref = (tag: unknown, attrs: Attributes) =>
    tag === 'a' && attrs.href == null

/**
 * Lets Enter and Space click on an element that is not a button for the browser.
 *
 * @remarks
 * It is a real click, so the listeners of the app run too, once, with a `MouseEvent`. Does nothing
 * for keys that were pressed in something inside the element, such as an input in a slot. Call it
 * only if the app has no key listener, see {@link hasKeyListener}.
 */
export const clickWithKey = (event: KeyboardEvent, disabled = false) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    if (event.target !== event.currentTarget) return
    // Space would scroll the page
    event.preventDefault()
    // a held key must not click again
    if (event.repeat || disabled) return
    ;(event.currentTarget as HTMLElement).click()
}
