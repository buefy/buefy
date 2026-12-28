/** The input in which Enter was pressed, until it is released or the focus leaves. */
let pressedIn: EventTarget | null = null

// A single function, so that an input never has more than one of these listeners
const forget = ({ currentTarget }: Event) => {
    if (pressedIn === currentTarget) pressedIn = null
}

/**
 * Remembers where Enter was pressed. Call it on `keydown`.
 *
 * @remarks
 * A picker opens with the release of the key, but Enter on a button of the form can move the focus
 * to it in between. The browser does that too, when it finds a required field empty.
 */
export function startEnter({ repeat, currentTarget }: KeyboardEvent) {
    if (repeat || !currentTarget) return
    pressedIn = currentTarget
    currentTarget.addEventListener('blur', forget, { once: true })
}

/** Whether Enter was also pressed in the input that it is released in. Call it on `keyup`. */
export function endEnter({ currentTarget }: KeyboardEvent): boolean {
    const isSame = pressedIn === currentTarget
    pressedIn = null
    return isSame
}
