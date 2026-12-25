// When a component is unmounted in the same scheduler flush that rendered it (e.g. a parent `v-if`
// flips while it is mounting), Vue 3.4 runs `beforeUnmount()` before `mounted()`. Anything that
// `mounted()` sets up then happens after the teardown and is never undone (#4402). Vue 3.5 skips
// `mounted()` in that case, but Buefy supports Vue 3.4.
const unmounting = new WeakSet<object>()

/**
 * Call it at the start of `beforeUnmount()`, so that {@link isUnmounting} knows about it. Vue's own
 * `isUnmounted` is still false when a late `mounted()` or `activated()` runs (#4402).
 */
export function markUnmounting(vm: object) {
    unmounting.add(vm)
}

/**
 * Whether `beforeUnmount()` has already run.
 *
 * @remarks
 * Return early from `mounted()` and `activated()` when it has. Vue can still call both afterwards,
 * and nothing would undo what they set up (#4402).
 */
export function isUnmounting(vm: object): boolean {
    return unmounting.has(vm)
}
