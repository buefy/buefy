// Not in `data()`, because that is part of the published types
const closed = new WeakSet<object>()

/**
 * Makes `close()` of a component with `programmatic` run once, also when its own handlers call it
 * (#4704).
 *
 * @remarks
 * Call it before `close()` emits anything. It sets `isActive` to `false`. When something opens the
 * component again, such as `modelValue`, it can also close again.
 *
 * Don't use it for a component that the app closes by updating `v-model`: the app can keep it
 * open, and `close()` has to work each time.
 *
 * @returns `false` if it is closed already, and `close()` has to do nothing
 */
export function startClosing(vm: { isActive: boolean }): boolean {
    // `isActive` alone isn't enough: it is also `false` before `mounted()`
    if (closed.has(vm) && !vm.isActive) return false
    closed.add(vm)
    vm.isActive = false
    return true
}

/**
 * Whether `close()` ran before `mounted()`, which must not open the component then.
 *
 * @remarks
 * Vue delays `mounted()` when an app opens and closes something in `mounted()` of a component.
 */
export function isClosedBeforeMounted(vm: object): boolean {
    return closed.has(vm)
}
