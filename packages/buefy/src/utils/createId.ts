// one counter for the page, so that separate apps can't use the same id
let nextId = 1

/**
 * An id that no other element of the page has, such as `b-list-1`.
 *
 * @remarks
 * Only call it in the browser, after mounting. A server counts the requests of all users, so its
 * ids would differ from those of the browser. Vue's `useId()` needs Vue 3.5 (#4660).
 */
export function createId(prefix: string): string {
    let id
    // another copy of Buefy may count too
    do id = `${prefix}-${nextId++}`
    while (document.getElementById(id))
    return id
}
