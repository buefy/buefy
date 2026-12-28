import { queuePostFlushCb } from 'vue'

/** A row of a table on the page. */
export interface NamedRow {
    /** Finds out the name of its checkbox, and changes nothing. */
    readCheckboxName(): CheckboxName | undefined
}

interface CheckboxName {
    input: Element
    name: string
}

// shared by all tables, so that they don't make each other wait for the styles
const rows = new Set<NamedRow>()

/**
 * Names the checkbox of a row soon, because what it shows may have changed.
 *
 * @remarks
 * The names are there as soon as Vue has updated the page, so after an `await nextTick()`. Only
 * call it in a browser.
 */
export function queueCheckboxName(row: NamedRow) {
    if (!rows.size) queuePostFlushCb(() => nameCheckboxes())
    rows.add(row)
}

/** For a row that leaves the page. */
export function forgetCheckboxName(row: NamedRow) {
    rows.delete(row)
}

/**
 * Names the checkboxes of all rows that wait for it.
 *
 * @remarks
 * Reads everything before it writes anything. If each row did both, the browser could have to work
 * out the styles again for every row.
 */
export function nameCheckboxes() {
    const waiting = Array.from(rows)
    // first, so that an error doesn't keep later rows from being named
    rows.clear()
    const names = waiting.map((row) => row.readCheckboxName())
    for (const found of names) found?.input.setAttribute('aria-label', found.name)
}
