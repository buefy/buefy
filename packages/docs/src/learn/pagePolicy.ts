/** Full address of this version of the docs, with its folder and a final slash. */
export const siteUrl = () => new URL(import.meta.env.BASE_URL, window.location.origin).href

/**
 * Pause after a frame that hung, in ms, before there is another one. Chromium has all our frames
 * in one process, and needs this long to end it when the last of them has gone. A new frame
 * before that would get the same process, and never load.
 */
export const PAUSE_AFTER_HANG = 1200

let isProtected = false

/**
 * Limits what a frame with the reader's code can do to this page. Call it before the first one.
 *
 * @remarks
 * No sandbox stops a frame from opening another site in its own place, which could then ask for
 * anything under the name of the docs, or get what the reader has typed. Only a policy of this
 * page can. It is not a header, because a visit that starts on another page of the docs gets
 * the header of that page, and all of them would need it. No page of the docs has other frames.
 * Our own have their page as text, which this policy lets through.
 */
export function protectPage() {
    if (isProtected) return
    isProtected = true
    const policy = document.createElement('meta')
    policy.httpEquiv = 'Content-Security-Policy'
    policy.content = "frame-src 'none'"
    document.head.append(policy)
    // A site that has opened this page would be in reach of the frames as `top.opener`
    window.opener = null
}
