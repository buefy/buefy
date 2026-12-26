/**
 * Tells whether an element is in a right-to-left part of the page, for scripts that turn a
 * position on the screen or an arrow key into a value.
 *
 * @remarks
 * Asks for `:dir(rtl)`, because the styles that mirror Slider and Carousel do the same. In a
 * browser without it, such as Chrome before 120, both then stay left-to-right, instead of only
 * one. Where the browser itself puts the next item on the left, such as in a row of tabs, the
 * arrow keys stay left-to-right there, and don't match what the user sees. The answer follows the
 * `dir` attribute, also `dir="auto"` and changes at runtime, but not a `direction` that is only
 * in CSS. Call it when something happens, and not while rendering: a server doesn't know the
 * direction (#4753).
 */
export function isRightToLeft(element: Element): boolean {
    try {
        return element.matches(':dir(rtl)')
    } catch (error) {
        // the browser doesn't know the selector; anything else is a wrong argument
        if ((error as Error).name === 'SyntaxError') return false
        throw error
    }
}
