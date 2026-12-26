// Ten years of days. Without a limit, the search would never end when nothing is selectable.
const MAX_STEPS = 3660

export interface DateFocusOptions {
    /** Returns a new date, the given number of days or months later */
    add: (date: Date, amount: number) => Date
    isSelectable: (date: Date) => boolean
    minDate?: Date | null
    maxDate?: Date | null
}

/*
 * Finds the date that an arrow key moves to: `increment` days or months away (negative to go
 * back), or the next selectable one in that direction. Returns null if there is none.
 *
 * @internal
 */
export function findFocusableDate(
    from: Date,
    increment: number,
    { add, isSelectable, minDate, maxDate }: DateFocusOptions,
): Date | null {
    const step = Math.sign(increment)
    let date = add(from, increment)
    for (let i = 0; i < MAX_STEPS; i++) {
        if (isSelectable(date)) return date
        if (step < 0 ? minDate && date < minDate : maxDate && date > maxDate) return null
        date = add(date, step)
    }
    return null
}
