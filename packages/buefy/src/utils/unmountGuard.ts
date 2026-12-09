/*
 * Guards setup done in `mounted()` against a component that is already being
 * unmounted.
 *
 * When a component is unmounted in the same scheduler flush that rendered it
 * (e.g. a parent `v-if` flips while it is mounting), Vue 3.4 runs
 * `beforeUnmount()` before `mounted()`. Anything `mounted()` sets up then
 * happens after the teardown and is never undone (#4402). Vue 3.5 skips
 * `mounted()` in that case, but Buefy supports Vue 3.4.
 *
 * Call `markUnmounting(this)` at the start of `beforeUnmount()`, and return
 * early from `mounted()` when `isUnmounting(this)` is true.
 */
const unmounting = new WeakSet<object>()

export function markUnmounting(vm: object) {
    unmounting.add(vm)
}

export function isUnmounting(vm: object): boolean {
    return unmounting.has(vm)
}
