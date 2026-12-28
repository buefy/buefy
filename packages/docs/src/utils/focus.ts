/** Whether an element can take the focus, which one inside of a closed menu can't. */
export const isShown = (element: Element | null | undefined): element is HTMLElement =>
    !!element && element.isConnected && element.getClientRects().length > 0

/**
 * Puts the focus on the title of the page. Call it after a menu or a dialog has opened another
 * page, because the link that had the focus is gone. A screen reader then reads the title.
 */
export function focusPageTitle() {
    const main = document.getElementById('main-content')
    const title = main?.querySelector<HTMLElement>('h1') ?? main
    if (!title) return
    title.tabIndex = -1
    title.focus({ preventScroll: true })
}
