/** The same selector as `$rtl` in `scss/utils/_direction.scss`, which explains it. */
const RIGHT_TO_LEFT =
    ':where(:where([dir="rtl"], [dir="rtl"] *):not([dir="rtl"] [dir="ltr"], [dir="rtl"] [dir="ltr"] *), ' +
    ':where([dir="rtl"] [dir="ltr"] [dir="rtl"], [dir="rtl"] [dir="ltr"] [dir="rtl"] *)' +
    ':not([dir="rtl"] [dir="ltr"] [dir="rtl"] [dir="ltr"], [dir="rtl"] [dir="ltr"] [dir="rtl"] [dir="ltr"] *))'

/**
 * Tells whether the styles of Buefy mirror an element, for scripts that belong to such a style:
 * what they place with `left` or a `transform`, as in Slider and the carousels.
 *
 * @remarks
 * Uses the selector of the styles, so that both always agree. The answer follows `dir="rtl"` and
 * `dir="ltr"`, also when they change at runtime, but not what the browser chooses for
 * `dir="auto"`, a `dir` outside the shadow root of the element, or a `direction` that is only in
 * CSS. For the order of tabs, days or other text, ask {@link isLaidOutRightToLeft}. Call it when
 * something happens, and not while rendering: a server doesn't know the direction (#4753).
 */
export function isMirrored(element: Element): boolean {
    try {
        return element.matches(RIGHT_TO_LEFT)
    } catch (error) {
        // the browser doesn't know `:where()`, so the styles don't apply either; anything else is
        // a wrong argument
        if ((error as Error).name === 'SyntaxError') return false
        throw error
    }
}

/**
 * Tells whether the browser puts the next item in an element on the left, for arrow keys that
 * move to it.
 *
 * @remarks
 * Unlike {@link isMirrored}, it also follows `dir="auto"`, a `dir` outside the shadow root and a
 * `direction` in CSS, because the browser does too. Call it when something happens, and not while
 * rendering.
 */
export function isLaidOutRightToLeft(element: Element): boolean {
    return getComputedStyle(element).direction === 'rtl'
}
