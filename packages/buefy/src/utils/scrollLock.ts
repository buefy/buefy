/**
 * How the page is kept from scrolling while an overlay is open.
 *
 * @remarks
 * - `clip`: `is-clipped` on `<html>`
 * - `clip-touch`: `is-clipped-touch` on `<html>` (mobile dropdowns)
 * - `keep`: `is-noscroll` on `<body>`, shifted by the scroll position, which
 *   the first lock saves and the last release restores
 */
export type ScrollLockMode = 'clip' | 'clip-touch' | 'keep'

interface ScrollLockState {
    counts: Record<ScrollLockMode, number>
    savedScrollTop: number
}

// The state lives on the document, not in this module: each component's UMD
// bundle includes its own copy of this module, and overlays loaded from
// different bundles must still share one lock.
const STATE_KEY = Symbol.for('buefy.scrollLock')

function getState(): ScrollLockState {
    const holder = document as Document & { [STATE_KEY]?: ScrollLockState }
    return (holder[STATE_KEY] ??= {
        counts: { clip: 0, 'clip-touch': 0, keep: 0 },
        savedScrollTop: 0,
    })
}

/**
 * Keeps the page from scrolling while an overlay is open.
 *
 * @remarks
 * Modal, Sidebar and Dropdown share the locks. Each mode is counted, so closing one of two open
 * overlays keeps the page locked until the last one releases it (#4407). Release only a lock
 * that you acquired, once per acquire. Does nothing on a server.
 */
export function lockScroll(mode: ScrollLockMode) {
    if (typeof window === 'undefined') return
    const state = getState()
    if (state.counts[mode]++ > 0) return

    if (mode === 'clip') {
        document.documentElement.classList.add('is-clipped')
    } else if (mode === 'clip-touch') {
        document.documentElement.classList.add('is-clipped-touch')
    } else {
        state.savedScrollTop = document.documentElement.scrollTop
        document.body.classList.add('is-noscroll')
        document.body.style.top = `-${state.savedScrollTop}px`
    }
}

/**
 * Releases a lock of {@link lockScroll}.
 *
 * @remarks
 * Call it once for each lock, also when the component is unmounted while it is open. One call too
 * many releases the lock of another overlay.
 */
export function unlockScroll(mode: ScrollLockMode) {
    if (typeof window === 'undefined') return
    const state = getState()
    if (state.counts[mode] === 0) return
    if (--state.counts[mode] > 0) return

    if (mode === 'clip') {
        document.documentElement.classList.remove('is-clipped')
    } else if (mode === 'clip-touch') {
        document.documentElement.classList.remove('is-clipped-touch')
    } else {
        document.body.classList.remove('is-noscroll')
        document.documentElement.scrollTop = state.savedScrollTop
        document.body.style.top = ''
    }
}

/** Modal and Sidebar. Their data and methods are published, so apps can use them too. */
interface ScrollLockOwner {
    scroll?: string
    $data: {
        /** The lock that this instance holds, so that it only releases its own (#4403). */
        _scrollLock: ScrollLockMode | null
        /** On a page that `<keep-alive>` hides, which must not lock the page that is shown. */
        _isDeactivated: boolean
    }
}

/** Locks the page for a component, unless it already did. Can be called at any time. */
export function acquireScrollLock({ scroll, $data }: ScrollLockOwner) {
    if ($data._scrollLock || $data._isDeactivated) return
    const mode = scroll === 'clip' ? 'clip' : 'keep'
    lockScroll(mode)
    $data._scrollLock = mode
}

/** Releases the lock of {@link acquireScrollLock}. Does nothing if the component has none. */
export function releaseScrollLock({ $data }: ScrollLockOwner) {
    const lock = $data._scrollLock
    if (!lock) return
    $data._scrollLock = null
    unlockScroll(lock)
}
