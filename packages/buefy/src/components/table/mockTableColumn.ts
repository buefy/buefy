import { h as createElement, toRaw } from 'vue'
import type { Slots } from 'vue'

import { getValueByPath } from '../../utils/helpers'
import {
    computeColumnStyle,
    computeIsHeaderUnselectable,
    computeRootClasses,
    computeRootClassesForRow,
    computeRootStyleForRow,
    computeThClasses,
    computeThStyle,
} from './tableColumnHelpers'
import type { VueClassAttribute } from '../../utils/config'
import type {
    ITableColumn,
    StyleValue,
    StyleValueUnit,
    TableColumnHost,
    TableColumnProps,
    TableColumnSlotProps,
    TableRow,
} from './types'

// The object in the `columns` prop that a column was made from.
const sources = new WeakMap<object, object>()

/*
 * Whether two objects stand for the same column. Vue may wrap one in a proxy, and the table
 * makes new objects from the `columns` prop when Vue computes them again. On a server, Vue 3.5
 * does that even if they haven't changed.
 */
export function isSameColumn(a: object | null | undefined, b: object | null | undefined) {
    const [first, second] = [a, b].map((column) => {
        const raw = toRaw(column)
        return (raw && sources.get(raw)) ?? raw
    })
    return first === second
}

/**
 * The text that a browser makes of a value for `innerHTML`. Vue would show an object as JSON, and a
 * server would show nothing for `0` and `false`.
 */
function toCellText(value: unknown): string {
    if (value == null) return ''
    try {
        return String(value)
    } catch {
        // an object without a prototype has no text, and one cell must not stop the whole page
        return ''
    }
}

/**
 * Finds a column in a new list of columns. An app that builds its `columns` again passes other
 * objects, and then the field tells, unless several columns have the same one.
 */
export function findColumn<T extends ITableColumn>(
    columns: T[],
    column: ITableColumn | null | undefined,
): T | undefined {
    const same = columns.find((other) => isSameColumn(other, column))
    if (same || !column?.field) return same
    const withField = columns.filter((other) => other.field === column.field)
    return withField.length === 1 ? withField[0] : undefined
}

export default function mockTableColumn(table: TableColumnHost, column: TableColumnProps) {
    const defaultProps = {
        label: undefined,
        customKey: undefined,
        field: undefined,
        meta: undefined,
        width: undefined,
        numeric: undefined,
        centered: undefined,
        searchable: undefined,
        sortable: undefined,
        visible: true,
        renderHtml: undefined,
        subheading: undefined,
        customSort: undefined,
        customSearch: undefined,
        sticky: undefined,
        headerSelectable: undefined,
        headerClass: undefined,
        /* eslint-disable @typescript-eslint/no-explicit-any */
        thAttrs: () => ({}) as Record<string, any>,
        tdAttrs: () => ({}) as Record<string, any>,
        /* eslint-enable @typescript-eslint/no-explicit-any */
    }
    const mock = {
        // props
        ...defaultProps,
        ...column,
        // data
        newKey: column.customKey || column.label,
        _isTableColumn: true,
        // public computed
        get thClasses(): VueClassAttribute {
            return computeThClasses(this as unknown as ITableColumn)
        },
        get thStyle(): StyleValue {
            return computeThStyle(this as unknown as ITableColumn)
        },
        // NOTE: unlike `TableColumn.vue`'s `thWrapStyle`, this does not skip
        // percentage widths. That's a pre-existing inconsistency between
        // `columns`-prop tables and `<b-table-column>`-slot tables (see
        // Table.spec.ts's "holds columns" test, which asserts this exact
        // percentage-width behavior) — left as-is to avoid a behavior change.
        get thWrapStyle(): StyleValue {
            return this.style
        },
        get style(): StyleValueUnit {
            return computeColumnStyle(this as unknown as ITableColumn)
        },
        getRootClasses(row: TableRow) {
            return computeRootClassesForRow(this as unknown as ITableColumn, row)
        },
        getRootStyle(row: TableRow) {
            return computeRootStyleForRow(this as unknown as ITableColumn, row)
        },
        $slots: {
            default: (props: TableColumnSlotProps) => {
                const value = getValueByPath(props.row, column.field!)
                const text = toCellText(value)
                // The value may come from a user of the app, so it is only HTML if the app
                // says that it trusts it.
                // The key makes Vue replace the element when `renderHtml` changes. Vue can't
                // patch an element between `innerHTML` and children: it throws or empties it.
                const vnode =
                    column.renderHtml === true
                        ? createElement('span', { key: 'html', innerHTML: text })
                        : createElement('span', text)
                return [vnode]
            },
        } as Slots,
        // private properties
        get rootClasses(): VueClassAttribute {
            return computeRootClasses(this as unknown as ITableColumn)
        },
        get isHeaderUnSelectable(): boolean {
            return computeIsHeaderUnselectable(this as unknown as ITableColumn)
        },
    }
    sources.set(mock, toRaw(column))
    return mock
}
