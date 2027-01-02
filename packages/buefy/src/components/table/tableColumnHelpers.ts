// Pure column-computation helpers shared by `TableColumn.vue` (a real
// component, used for `<b-table-column>` slot children) and
// `mockTableColumn.ts` (a plain object, used for the `columns` prop).
// Both need identical derived column state, so the logic lives here once.

import { toCssWidth } from '../../utils/helpers'
import type { VueClassAttribute } from '../../utils/config'
import type { ITableColumn, StyleValue, StyleValueUnit, TableRow } from './types'

export function computeIsHeaderUnselectable(column: ITableColumn): boolean {
    return !column.headerSelectable && !!column.sortable
}

export function computeColumnStyle(column: ITableColumn): StyleValueUnit {
    return {
        width: toCssWidth(column.width) ?? undefined, // null → undefined to satisfy StyleValue
    }
}

/** The classes of Buefy for the header of a column, without those that depend on the sorting. */
export const getHeaderClasses = (column: ITableColumn) => ({
    'is-sortable': column.sortable,
    'is-sticky': column.sticky,
    'is-unselectable': computeIsHeaderUnselectable(column),
})

/** The classes of Buefy for the text in a header. */
export const getAlignment = ({ numeric, centered }: ITableColumn) => ({
    'is-numeric': numeric,
    'is-centered': centered,
})

/** The classes of Buefy for the cells of a column. */
export const getCellClasses = ({ numeric, centered, sticky }: ITableColumn) => ({
    'has-text-right': numeric && !centered,
    'has-text-centered': centered,
    'is-sticky': sticky,
})

/** The table doesn't use it. It is for apps that read `column.thClasses` in a slot. */
export function computeThClasses(column: ITableColumn): VueClassAttribute {
    const attrs = column.thAttrs(column)
    const classes = [column.headerClass, getHeaderClasses(column)]
    if (attrs && attrs.class) {
        classes.push(attrs.class)
    }
    return classes
}

export function computeThStyle(column: ITableColumn): StyleValue {
    const attrs = column.thAttrs(column)
    const style = [computeColumnStyle(column)]
    if (attrs && attrs.style) {
        style.push(attrs.style)
    }
    return style
}

export function computeRootClasses(column: ITableColumn): VueClassAttribute {
    return [column.cellClass, getCellClasses(column)]
}

/** The table doesn't use it. It is for apps that call `column.getRootClasses()` in a slot. */
export function computeRootClassesForRow(column: ITableColumn, row: TableRow): VueClassAttribute[] {
    const attrs = column.tdAttrs(row, column)
    const classes = [computeRootClasses(column)]
    if (attrs && attrs.class) {
        classes.push(attrs.class)
    }
    return classes
}

export function computeRootStyleForRow(column: ITableColumn, row: TableRow): StyleValue {
    const attrs = column.tdAttrs(row, column)
    const style: StyleValueUnit[] = []
    if (attrs && attrs.style) {
        style.push(attrs.style)
    }
    return style
}
