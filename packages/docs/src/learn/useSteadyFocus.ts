import { onBeforeUnmount, onMounted } from 'vue'

/** Nobody types and then clicks into the result within this time, in ms. */
const QUICK = 500
/** Longer than from the last key until the new code runs. */
const RECENT = 2000

/**
 * Gives the focus back when the result takes it from somebody who is typing, for example with
 * `focus()` when the code starts. In Firefox the rest of the text would go to the result.
 *
 * @remarks
 * Only shortly after a key. A screen reader can move into the result without any event here,
 * and must not be sent back.
 */
export function useSteadyFocus() {
    let typedAt = -Infinity
    let typedIn: HTMLElement | null = null
    let isOverFrame = false

    function onKey({ key, target }: KeyboardEvent) {
        const element = (target as Element).closest<HTMLElement>(
            'input, textarea, [contenteditable="true"]',
        )
        // Tab may go to the result, and Escape before it lets Tab leave the editor
        typedIn = ['Tab', 'Escape', 'F6'].includes(key) ? null : element
        typedAt = performance.now()
        // A mouse that only rests there says nothing. It has to move again
        isOverFrame = false
    }
    function onPointer({ target }: Event) {
        isOverFrame = target instanceof HTMLIFrameElement
    }
    /** For Chromium, where this page gets no event when the mouse enters the result. */
    function onFramePointer() {
        isOverFrame = true
    }
    function onBlur() {
        const element = typedIn
        const time = performance.now() - typedAt
        if (!element || time > (isOverFrame ? QUICK : RECENT)) return
        // The page knows a moment later where the focus has gone
        setTimeout(() => {
            if (document.activeElement instanceof HTMLIFrameElement) element.focus()
        })
    }

    onMounted(() => {
        window.addEventListener('keydown', onKey, true)
        window.addEventListener('pointerover', onPointer, true)
        window.addEventListener('pointermove', onPointer, true)
        window.addEventListener('blur', onBlur)
    })
    onBeforeUnmount(() => {
        window.removeEventListener('keydown', onKey, true)
        window.removeEventListener('pointerover', onPointer, true)
        window.removeEventListener('pointermove', onPointer, true)
        window.removeEventListener('blur', onBlur)
    })

    return { onFramePointer }
}
