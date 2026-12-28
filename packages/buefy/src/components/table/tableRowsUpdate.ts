import { toRaw } from 'vue'

/** Props that tell something about single rows, or nothing about them. */
const VALUES_FOR_SINGLE_ROWS = ['selected', 'checkedRows', 'openedDetailed', 'loading']

/**
 * Functions that the table asks for each row, so that the rows only get the results. Apps often
 * write them in the template, and then they are new each time that the app renders.
 */
const FUNCTIONS_FOR_SINGLE_ROWS = [
    'rowClass',
    'isRowSelectable',
    'isRowCheckable',
    'ariaCheckRowLabel',
    'customIsChecked',
    'hasDetailedVisible',
]

const changedKeys = (a: Record<string, unknown>, b: Record<string, unknown>) =>
    Object.keys({ ...a, ...b }).filter((key) => a[key] !== b[key])

/**
 * Decides whether every row has to render again when the table does (#4760).
 *
 * @remarks
 * If in doubt, they do. Apps use `$forceUpdate()` and `triggerRef()` for data that isn't reactive,
 * and new slot functions may show something else. Only a change of
 * {@link VALUES_FOR_SINGLE_ROWS} leaves the rows alone. New functions may come with it. Alone,
 * they mean that the app has rendered for another reason, such as `triggerRef()`.
 *
 * One case can't be noticed: rows that aren't reactive change in place, and `selected` or
 * `checkedRows` change in the same tick. With `triggerRef()`, only the changed prop arrives here.
 * With `$forceUpdate()` on the table, Vue 3.4.13 renders only once, for the prop. Vue 3.2.0 does
 * so if `$forceUpdate()` comes first, and Vue 3.5.48 renders twice. Apps have to wait for
 * `nextTick()` first, or pass a new array as `data`.
 *
 * @returns a function to call once with the props and slots each time the table renders. It
 * returns a new object if the rows have to render again, and the last one if not. Without
 * arguments, it always returns the last one.
 */
export function createRowsUpdate() {
    let last: { props: Record<string, unknown>; slots: Record<string, unknown> } | undefined
    let update = {}
    return (props?: object, slots?: object) => {
        if (!props) return update
        // copies, because Vue changes both in place. Without the proxy, Vue doesn't have to
        // remember each prop: the table renders after a change of any of them anyway
        const next = { props: { ...toRaw(props) }, slots: { ...toRaw(slots) } }
        const changed = last ? changedKeys(last.props, next.props) : []
        const isForSingleRows =
            changed.some((key) => VALUES_FOR_SINGLE_ROWS.includes(key)) &&
            changed.every(
                (key) =>
                    VALUES_FOR_SINGLE_ROWS.includes(key) || FUNCTIONS_FOR_SINGLE_ROWS.includes(key),
            ) &&
            !changedKeys(last!.slots, next.slots).length
        if (!isForSingleRows) update = {}
        last = next
        return update
    }
}
