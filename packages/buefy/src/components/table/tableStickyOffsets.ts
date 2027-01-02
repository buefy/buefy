// Helpers for computing per-column `left` pixel offsets for stacked
// sticky ("fixed") columns. See https://github.com/buefy/buefy/discussions/4028.
//
// Unlike `tableColumnHelpers.ts`, these need the *entire* ordered column
// list, because a sticky column's offset depends on the widths of the
// sticky columns before it. `Table.vue` (via `visibleColumns`) is the only
// place with that context, so it's the only caller.

import { onBeforeUnmount, onMounted, onUpdated } from 'vue'
import type { ComponentPublicInstance } from 'vue'

import { findPart } from '../../utils/cssAdapter'
import { isUnmounting, markUnmounting } from '../../utils/unmountGuard'
import type { ITableColumn } from './types'

/**
 * The width of a sticky checkbox column until the browser knows the real one, which also depends on
 * its padding and content. The same as the default of `$table-checkbox-cell-width`.
 */
export const STICKY_CHECKBOX_WIDTH_PX = 40

/*
 * Resolve a column's declared `width` prop to a concrete pixel number, for
 * summing sticky-column offsets only.
 *
 * Only bare numbers (`40`), numeric strings (`"40"`), and `"<number>px"`
 * strings (`"40px"`) resolve to a number; everything else (percentages,
 * `auto`, other CSS units, no width at all) resolves to `0`. This is a
 * documented constraint: a sticky column needs a pixel-resolvable `width`
 * to participate correctly in the stack; otherwise it (and anything after
 * it) falls back toward `left: 0`.
 */
export function widthToStickyPx(width: string | number | undefined): number {
    if (width === undefined || width === null) return 0
    if (typeof width === 'number') return isFinite(width) ? Math.max(0, width) : 0
    const match = /^(\d+(?:\.\d+)?)(px)?$/.exec(width.trim())
    return match ? parseFloat(match[1]) : 0
}

export interface StickyOffsetOptions {
    // true when `checkable && stickyCheckbox && checkboxPosition === 'left'`
    hasStickyCheckboxLeft?: boolean
    /** The width of that column on the page. */
    checkboxWidth?: number
}

/*
 * Compute each column's cumulative `left` px offset, given the ordered,
 * already-visibility-filtered column list. Returns a same-length array;
 * non-sticky columns get `0` (unused — a sticky column's offset only ever
 * sums *preceding sticky* columns' widths, so non-sticky columns in
 * between are skipped, which is what lets fixed columns be non-contiguous).
 */
export function computeStickyOffsets(
    columns: readonly ITableColumn[],
    options: StickyOffsetOptions = {},
): number[] {
    let cumulative = options.hasStickyCheckboxLeft
        ? (options.checkboxWidth ?? STICKY_CHECKBOX_WIDTH_PX)
        : 0
    return columns.map((column) => {
        if (!column.sticky) return 0
        const offset = cumulative
        cumulative += widthToStickyPx(column.width)
        return offset
    })
}

/** What `followCheckboxWidth()` needs of a BTable. */
type TableWithCheckboxes = Pick<ComponentPublicInstance, '$' | '$el' | '$refs'> & {
    checkable: boolean
    stickyCheckbox: boolean
    checkboxPosition: string
    showDetailRowIcon: boolean
    visibleColumns: readonly ITableColumn[]
    $data: { _checkboxWidth?: number }
}

/**
 * A cell of the sticky checkbox column: of the header, or else of the first row. Not one of a table
 * inside of this one.
 */
function findStickyCheckboxCell(table: TableWithCheckboxes) {
    const wrapper = findPart(table, table.$el, ':scope > .table-wrapper', 'wrapper')
    const cells = ':scope > table > :not(tfoot) > tr >'
    return (
        wrapper?.querySelector(`${cells} .checkbox-cell.is-sticky`) ??
        // With an adapter, it has other classes. A cell with `colspan` says that there are no rows
        wrapper?.querySelector(
            `${cells} :nth-child(${table.showDetailRowIcon ? 2 : 1}):not([colspan])`,
        ) ??
        null
    )
}

/**
 * Keeps the first sticky column next to a sticky checkbox column, which would cover it otherwise.
 * Call it once, in `created()`. Does nothing on a server, or if the table has no such columns.
 */
export function followCheckboxWidth(table: TableWithCheckboxes) {
    let cell: Element | null = null
    let observer: ResizeObserver | undefined

    const observe = () => {
        // rendered and removed in the same flush (#4402)
        if (isUnmounting(table)) return
        const isNeeded =
            table.checkable &&
            table.stickyCheckbox &&
            table.checkboxPosition === 'left' &&
            table.visibleColumns.some(({ sticky }) => sticky)
        const next = isNeeded ? findStickyCheckboxCell(table) : null
        if (next === cell) return
        observer?.disconnect()
        cell = next
        // missing in jsdom, where nothing has a size
        if (!cell || typeof ResizeObserver === 'undefined') return
        observer ??= new ResizeObserver(([{ borderBoxSize, target }]) => {
            // Not `getBoundingClientRect()`, which a modal that zooms in changes
            const width = borderBoxSize?.[0]?.inlineSize ?? (target as HTMLElement).offsetWidth
            // the cards of a phone hide the header
            if (width > 0) table.$data._checkboxWidth = width
        })
        observer.observe(cell, { box: 'border-box' })
    }

    onMounted(observe, table.$)
    onUpdated(observe, table.$)
    onBeforeUnmount(() => {
        markUnmounting(table)
        observer?.disconnect()
    }, table.$)
}
