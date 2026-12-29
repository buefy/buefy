import { CODE_HASH } from '@/learn/codeHash'

/** Whether an element can take the focus, which one inside of a closed menu can't. */
export const isShown = (element: Element | null | undefined): element is HTMLElement =>
    !!element && element.isConnected && element.getClientRects().length > 0

/** The properties that move the rest of a page. Colors don't, and loops such as a spinner never end. */
const MOVES_OTHERS = /^(margin|padding|min-|max-|width|height|font-size|line-height)/

const isMoving = () =>
    // Not in jsdom
    (document.getAnimations?.() ?? []).some(
        (animation) =>
            'transitionProperty' in animation &&
            MOVES_OTHERS.test(String(animation.transitionProperty)),
    )

/** In frames, half a second on most screens. */
const LONGEST_MOVE = 30

/**
 * Waits until a place of a new page keeps its position. For people who want less motion, the site
 * gives every property a very short transition, so even margins get their size some frames later.
 *
 * @remarks
 * The same position twice isn't enough, because a busy browser starts such a transition late.
 */
export async function untilSteady(place: Element) {
    let last: number | undefined
    for (let frame = 0; frame < LONGEST_MOVE; frame++) {
        // In a tab in the background the frames come when somebody looks at it
        await new Promise(requestAnimationFrame)
        const top = place.getBoundingClientRect().top + window.scrollY
        if (top === last && !isMoving()) return
        last = top
    }
}

/** How long a part of a page may take to show, such as one that is built after the rest. */
const LONGEST_WAIT = 2000

/** While a tab slides in, the last one still takes up room, and the margins are different. */
const isSettled = ({ parentElement: tabs }: Element) =>
    !tabs!.matches('.is-transitioning') && [...tabs!.children].filter(isShown).length === 1

/**
 * Finds the heading or the row that a link leads to, once it can be seen. Opens the tab that it is
 * in, and waits for it if the page isn't complete yet.
 *
 * @returns `null` when there is no such place, or when another address was opened meanwhile.
 */
export async function findPlace(hash: string) {
    const id = hash.slice(1)
    // The hash of the Playground is code, not a place
    if (!id || hash.startsWith(CODE_HASH)) return null
    const { href } = location
    const end = performance.now() + LONGEST_WAIT
    while (location.href === href) {
        const place: Element | null = document.getElementById(id)
        const panel = place?.closest('[role="tabpanel"]')
        if (!isShown(place)) {
            document.getElementById(panel?.getAttribute('aria-labelledby') ?? '')?.click()
        } else if (!panel || isSettled(panel)) {
            return place
        }
        if (performance.now() > end) break
        // Not `requestAnimationFrame`, which stops in a tab in the background
        await new Promise((resolve) => setTimeout(resolve, 20))
    }
    return null
}

/**
 * Waits until the page can scroll down to `top`, because some parts are built after the rest.
 *
 * @param start - Where the page was when the waiting for it began.
 * @returns `false` when the reader has scrolled since then.
 */
export async function untilLongEnough(top: number, start = window.scrollY) {
    const end = performance.now() + LONGEST_WAIT
    const { documentElement } = document
    while (
        documentElement.scrollHeight - window.innerHeight < top &&
        performance.now() < end &&
        window.scrollY === start
    ) {
        await new Promise((resolve) => setTimeout(resolve, 20))
    }
    return window.scrollY === start
}

/**
 * Scrolls to a place again when the fonts of the site have loaded. Until then the text above it
 * has another height. Does nothing when the reader, or the browser itself, has scrolled meanwhile.
 *
 * @param place - What the page is being scrolled to right now.
 */
export async function keepPlace(place: Element) {
    // The router scrolls right after this call
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    const { scrollY } = window
    await document.fonts?.ready
    await untilSteady(place)
    if (place.isConnected && window.scrollY === scrollY) place.scrollIntoView()
}

function focus(target: HTMLElement) {
    if (target.tabIndex < 0) target.tabIndex = -1
    target.focus({ preventScroll: true })
}

/**
 * Puts the focus on the heading or the row that a link leads to, or on the title of the page. A
 * screen reader then reads it. `focusTitle` of the router does it for another page. Call it when a
 * menu or a dialog closes and the page stays.
 *
 * @remarks
 * The title also has the focus while the place takes long to show, so that it is never lost.
 */
export async function focusPageTitle(hash = '') {
    const { href } = location
    const search = hash ? findPlace(hash) : null
    const soon = new Promise<null>((resolve) => setTimeout(() => resolve(null), 100))
    const early = search && (await Promise.race([search, soon]))
    if (location.href !== href) return
    if (early) return focus(early)

    const main = document.getElementById('main-content')
    const title = main?.querySelector<HTMLElement>('h1') ?? main
    if (!title) return
    focus(title)
    const late = await search
    if (late && document.activeElement === title) focus(late)
}
