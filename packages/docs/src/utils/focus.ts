/** Whether an element can take the focus, which one inside of a closed menu can't. */
export const isShown = (element: Element | null | undefined): element is HTMLElement =>
    !!element && element.isConnected && element.getClientRects().length > 0

/**
 * Puts the focus on the heading that a link leads to, or on the title of the page. A screen reader
 * then reads it. `focusTitle` of the router does it for another page. Call it when a menu or a
 * dialog closes and the page stays.
 */
export function focusPageTitle(hash = '') {
    const main = document.getElementById('main-content')
    const heading = document.getElementById(hash.slice(1))
    const target = heading ?? main?.querySelector<HTMLElement>('h1') ?? main
    if (!target) return
    if (target.tabIndex < 0) target.tabIndex = -1
    target.focus({ preventScroll: true })
}
