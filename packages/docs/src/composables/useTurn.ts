import { getCurrentInstance, nextTick, onBeforeUnmount, readonly, ref } from 'vue'
import type { ComponentInternalInstance, Ref } from 'vue'

interface Part {
    turn: Ref<boolean>
    instance: ComponentInternalInstance
}

/** So many parts nearly always start inside the window, so they needn't be measured. */
const AT_ONCE = 2

let count = 0
let waiting: Part[] = []
let timer: number | undefined

function giveTurn() {
    waiting.shift()!.turn.value = true
    if (!waiting.length) stopListening()
}

/**
 * Continues before the browser paints until the window is full. A part above something that is on
 * screen would push it down later.
 */
async function fillWindow() {
    await nextTick()
    while (waiting.length) {
        const element = waiting[0].instance.proxy?.$el as Element | undefined
        if (!element || element.getBoundingClientRect().top >= window.innerHeight) break
        giveTurn()
        await nextTick()
    }
    timer ??= window.setTimeout(next)
}

function next() {
    timer = undefined
    if (waiting.length) giveTurn()
    if (waiting.length) timer = window.setTimeout(next)
}

/** Builds the rest of the page now, for paper or for a place further down. */
export function finishParts() {
    while (waiting.length) giveTurn()
}

/** The reader is faster than the page: what comes in later would move it under them. */
function onScroll() {
    const element = waiting[0]?.instance.proxy?.$el as Element | undefined
    if (element && element.getBoundingClientRect().top < window.innerHeight) finishParts()
}

/** The browser reads where the end is right after the event. */
function onKeydown({ key, metaKey }: KeyboardEvent) {
    if (key === 'End' || (metaKey && key === 'ArrowDown')) finishParts()
}

/** The browser reads how long the page is when a drag of the scrollbar starts. */
function onPointerdown({ clientX }: PointerEvent) {
    if (clientX >= document.documentElement.clientWidth) finishParts()
}

let isListening = false

function listen() {
    if (isListening) return
    isListening = true
    window.addEventListener('beforeprint', finishParts)
    window.addEventListener('pointerdown', onPointerdown, { capture: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('keydown', onKeydown, { capture: true })
}

function stopListening() {
    isListening = false
    window.removeEventListener('beforeprint', finishParts)
    window.removeEventListener('pointerdown', onPointerdown, { capture: true })
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('keydown', onKeydown, { capture: true })
}

/**
 * For the heavy parts of a page, such as its examples. Those in the window are `true` before the
 * page is on screen. The others become `true` in the order of the page, each in a task of its own.
 *
 * @remarks
 * A page with 18 examples kept the browser busy for seconds before anything was on screen. Now
 * the top of the page shows first, and a click or a key gets its turn between two examples. All
 * of them are there soon after, whether they are in view or not, so that searching in the page
 * finds them. Headings must not wait: links go to them. After a link to one, or when the reader
 * scrolls to a part that isn't there yet, everything is `true` at once, or the page would move
 * under them.
 */
export function useTurn(): Readonly<Ref<boolean>> {
    // The old page is gone before the parts of the next one ask
    const turn = ref(count < AT_ONCE || window.location.hash !== '')
    const part = { turn, instance: getCurrentInstance()! }
    count++
    if (!turn.value) {
        if (!waiting.length) {
            listen()
            void fillWindow()
        }
        waiting.push(part)
    }
    onBeforeUnmount(() => {
        count--
        waiting = waiting.filter((other) => other !== part)
        if (!waiting.length) stopListening()
    })
    return readonly(turn)
}
