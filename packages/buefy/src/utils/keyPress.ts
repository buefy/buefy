import type { MenuEdge } from './menuKeys'

/**
 * A press of a key on the trigger of a dropdown, until it is released. One that asks for a context
 * menu lasts until the menu opens or the user does something else, because on Windows, the menu
 * comes after the release.
 */
export interface KeyPress {
    /** Where the focus goes if the menu opens during the press, whoever opens it. */
    focusOnOpen?: MenuEdge
    /** For a hover menu: it would toggle a menu with the click trigger. */
    isClick: boolean
    /** The app has called `toggle()` meanwhile, which opens the menu only a moment later. */
    isHandled: boolean
    /** Whether a `contextmenu` event can come from this key. */
    asksForMenu: boolean
    cancel: () => void
}

/** What a press needs of its dropdown. */
interface KeyPressOptions extends Pick<KeyPress, 'focusOnOpen'> {
    isOpen: () => boolean
    toggle: () => void
    onEnd: () => void
}

/** Whether the browser asks for a context menu with this key. */
export const isMenuKey = ({ key, shiftKey }: KeyboardEvent) =>
    key === 'ContextMenu' || (key === 'F10' && shiftKey)

/**
 * Watches a key until it is released, because a button in the trigger or the app can open the menu at
 * any time until then.
 *
 * Toggles a hover menu at the end, unless it changed meanwhile. Before 3.11 only the app could, with
 * a listener for the click, the `keydown` or the `keyup`.
 */
export function watchKeyPress(
    event: KeyboardEvent,
    { focusOnOpen, isOpen, toggle, onEnd }: KeyPressOptions,
): KeyPress {
    const { key } = event
    const asksForMenu = isMenuKey(event)
    const wasOpen = isOpen()
    let timer: ReturnType<typeof setTimeout> | undefined
    const onNextPress = (next: KeyboardEvent) => {
        // If it is the same key, its `keyup` never arrived, as on a Mac with Cmd
        if (!next.repeat && (asksForMenu || next.key === key)) press.cancel()
    }
    const onRelease = (release: Event) => {
        const isKeyup = release.type === 'keyup'
        // the key before this one can be released later
        if (isKeyup && (asksForMenu || (release as KeyboardEvent).key !== key)) return
        clearTimeout(timer)
        // after the listeners of the app, and after the click, which follows the `keyup` of Space
        timer = setTimeout(() => {
            const isUnchanged = !press.isHandled && isOpen() === wasOpen
            if (press.isClick && isUnchanged) toggle()
            press.isClick = false
            // `toggle()` opens the menu in a timeout, which comes before this one
            timer = setTimeout(press.cancel)
        })
    }
    const press: KeyPress = {
        focusOnOpen,
        isClick: false,
        isHandled: false,
        asksForMenu,
        cancel: () => {
            clearTimeout(timer)
            document.removeEventListener('keydown', onNextPress, true)
            document.removeEventListener('keyup', onRelease, true)
            document.removeEventListener('pointerdown', press.cancel, true)
            window.removeEventListener('blur', onRelease)
            onEnd()
        },
    }
    document.addEventListener('keydown', onNextPress, true)
    document.addEventListener('keyup', onRelease, true)
    // a long touch, or Ctrl and a click on a Mac, asks for a context menu too
    if (asksForMenu) document.addEventListener('pointerdown', press.cancel, true)
    // the window doesn't get the `keyup` anymore
    window.addEventListener('blur', onRelease)
    return press
}
