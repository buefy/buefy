import { stripHtmlTags } from '@/utils'
import { slugify } from './slug'

/** The tables of an API section, in the order of their tabs, and the word for one row of each. */
export const API_KINDS = {
    props: 'prop',
    slots: 'slot',
    events: 'event',
    methods: 'method',
} as const

export type ApiKind = keyof typeof API_KINDS

/** Whether a hash leads to a row of an API table. `#api-view` is the heading above them. */
export const isApiRow = (hash: string) => /^#?api-(?!view$)/.test(hash)

/** `Table` on the page of Table is `table`, and `Column` is `table-column`. */
export function apiSectionId(page: string, title?: string) {
    const name = slugify(title ?? '')
    // "Theme Switcher" is on the page `themeswitcher`
    if (!name || name.replaceAll('-', '') === page.replaceAll('-', '')) return page
    return name.startsWith(`${page}-`) ? name : `${page}-${name}`
}

/** The name in a row without its HTML and, for a method, without its parameters. */
export const apiRowName = (name: string) => stripHtmlTags(name).replace(/\(.*/s, '').trim()

/**
 * The address of one row, such as `api-table-prop-sticky-header`. Links from outside use it, so a
 * change breaks them.
 *
 * @param page - The last part of the page's path.
 * @param name - From {@link apiRowName}. Upper case letters stay, because names have them.
 */
export function apiRowId(page: string, title: string | undefined, kind: ApiKind, name: string) {
    const end = name.replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '')
    return `api-${apiSectionId(page, title)}-${API_KINDS[kind]}-${end}`
}
