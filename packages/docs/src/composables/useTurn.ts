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

/** Paper has all of the page. */
function finish() {
    while (waiting.length) giveTurn()
}

/**
 * For the heavy parts of a page, such as its examples. Those in the window are `true` before the
 * page is on screen. The others become `true` in the order of the page, each in a task of its own.
 *
 * @remarks
 * A page with 18 examples kept the browser busy for seconds before anything was on screen. Now
 * the top of the page shows first, and a click or a key gets its turn between two examples. All
 * of them are there soon after, whether they are in view or not, so that searching in the page
 * finds them. Headings must not wait: links go to them. After a link to one everything is `true`
 * at once, or the page would move under the reader.
 */
export function useTurn(): Readonly<Ref<boolean>> {
    // The old page is gone before the parts of the next one ask
    const turn = ref(count < AT_ONCE || window.location.hash !== '')
    const part = { turn, instance: getCurrentInstance()! }
    count++
    if (!turn.value) {
        if (!waiting.length) {
            window.addEventListener('beforeprint', finish, { once: true })
            void fillWindow()
        }
        waiting.push(part)
    }
    onBeforeUnmount(() => {
        count--
        waiting = waiting.filter((other) => other !== part)
    })
    return readonly(turn)
}
