/*
 * Page scroll lock shared by all overlays (Modal, Sidebar, Dropdown).
 *
 * Each lock mode is reference counted, so closing one of two open overlays
 * keeps the page locked until the last one releases it (#4407):
 *
 * - `clip`: `is-clipped` on `<html>`
 * - `clip-touch`: `is-clipped-touch` on `<html>` (mobile dropdowns)
 * - `keep`: `is-noscroll` on `<body>`, shifted by the scroll position, which
 *   the first lock saves and the last release restores
 *
 * Callers must release only a lock they acquired, once per acquire.
 */
export type ScrollLockMode = 'clip' | 'clip-touch' | 'keep'

const counts: Record<ScrollLockMode, number> = { clip: 0, 'clip-touch': 0, keep: 0 }
let savedScrollTop = 0

export function lockScroll(mode: ScrollLockMode) {
    if (typeof window === 'undefined') return
    if (counts[mode]++ > 0) return

    if (mode === 'clip') {
        document.documentElement.classList.add('is-clipped')
    } else if (mode === 'clip-touch') {
        document.documentElement.classList.add('is-clipped-touch')
    } else {
        savedScrollTop = document.documentElement.scrollTop
        document.body.classList.add('is-noscroll')
        document.body.style.top = `-${savedScrollTop}px`
    }
}

export function unlockScroll(mode: ScrollLockMode) {
    if (typeof window === 'undefined') return
    if (counts[mode] === 0) return
    if (--counts[mode] > 0) return

    if (mode === 'clip') {
        document.documentElement.classList.remove('is-clipped')
    } else if (mode === 'clip-touch') {
        document.documentElement.classList.remove('is-clipped-touch')
    } else {
        document.body.classList.remove('is-noscroll')
        document.documentElement.scrollTop = savedScrollTop
        document.body.style.top = ''
    }
}
