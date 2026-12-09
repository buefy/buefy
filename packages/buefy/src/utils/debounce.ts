/* eslint-disable @typescript-eslint/no-explicit-any */
export type Debounced<This, Args extends any[]> = ((this: This, ...args: Args) => void) & {
    /** Drops a pending call, e.g. when the owning component unmounts. */
    cancel(): void
    /** Runs a pending call right away, e.g. before replacing the debouncer. */
    flush(): void
}

export default function <This, Args extends any[]>(
    func: (this: This, ...args: Args) => unknown,
    wait: number,
    immediate?: boolean,
): Debounced<This, Args> {
    let timeout: ReturnType<typeof setTimeout> | undefined
    let pending: (() => void) | undefined
    const debounced = function (this: This, ...args: Args) {
        // eslint-disable-next-line @typescript-eslint/no-this-alias
        const context = this
        const later = function () {
            timeout = undefined
            pending = undefined
            if (!immediate) func.apply(context, args)
        }
        const callNow = immediate && !timeout
        clearTimeout(timeout)
        timeout = setTimeout(later, wait)
        pending = later
        if (callNow) func.apply(context, args)
    }
    debounced.cancel = () => {
        clearTimeout(timeout)
        timeout = undefined
        pending = undefined
    }
    debounced.flush = () => {
        const run = pending
        debounced.cancel()
        run?.()
    }
    return debounced
}
