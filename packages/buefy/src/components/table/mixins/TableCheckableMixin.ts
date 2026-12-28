import { defineComponent, isReactive, isReadonly, toRaw } from 'vue'
import type { PropType } from 'vue'

import { indexOf } from '../../../utils/helpers'
import type { ModifierKeys, TableCheckableMixinHost, TableRow } from '../types'

/** Also finds a row that Vue has wrapped in a proxy, or one that it can't wrap (#4760). */
function indexOfRow(rows: TableRow[], row: TableRow) {
    const [rawRows, rawRow] = [toRaw(rows), toRaw(row)]
    // much faster than `findIndex`, and right for most rows
    const index = rawRows.indexOf(rawRow)
    return index < 0 ? rawRows.findIndex((item) => toRaw(item) === rawRow) : index
}

export default defineComponent({
    props: {
        checkable: Boolean,
        headerCheckable: {
            type: Boolean,
            default: true,
        },
        checkboxType: {
            type: String,
            default: 'is-primary',
        },
        checkboxPosition: {
            type: String,
            default: 'left',
            validator: (value) => {
                return ['left', 'right'].indexOf(value as string) >= 0
            },
        },
        stickyCheckbox: {
            type: Boolean,
            default: false,
        },
        customIsChecked: Function as PropType<(a: TableRow, b: TableRow) => boolean>,
        isRowCheckable: {
            type: Function as PropType<(row: TableRow) => boolean>,
            default: () => true,
        },
        /** Name of the checkbox in the header. */
        ariaCheckAllLabel: String,
        /** Name of the checkbox of a row, instead of one with the first text in it. */
        ariaCheckRowLabel: Function as PropType<(row: TableRow, index: number) => string>,
        checkedRows: {
            type: Array<TableRow>,
            default: () => [],
        },
    },
    emits: {
        /* eslint-disable @typescript-eslint/no-unused-vars */
        check: (_checkedRows: TableRow[], _row?: TableRow) => true,
        'check-all': (_rows: TableRow[]) => true,
        'update:checkedRows': (_rows: TableRow[]) => true,
        /* eslint-enable @typescript-eslint/no-unused-vars */
    },
    data() {
        return {
            newCheckedRows: [...this.checkedRows] as TableRow[],
            lastCheckedRowIndex: null as number | null,
        }
    },
    computed: {
        /*
         * Check if all rows in the page are checked.
         */
        isAllChecked(): boolean {
            const visibleData = (this as unknown as TableCheckableMixinHost).visibleData
            const validVisibleData = visibleData.filter((row) => this.isRowCheckable(row))
            if (validVisibleData.length === 0) return false
            return validVisibleData.every((row) => this.isRowChecked(row))
        },

        /**
         * Finds a checked row without a search, because each visible row looks for itself (#4760).
         * `null` with `customIsChecked`, which has to compare the rows one by one, and if an app
         * sets `newCheckedRows` to an array that Vue can't follow or must not change.
         */
        checkedRowSet(): Set<TableRow> | null {
            const rows = this.newCheckedRows
            if (this.customIsChecked || !isReactive(rows) || isReadonly(rows)) return null
            return new Set(rows.map((row) => toRaw(row)))
        },

        /*
         * Check if all rows in the page are checkable.
         */
        isAllUncheckable(): boolean {
            const visibleData = (this as unknown as TableCheckableMixinHost).visibleData
            const validVisibleData = visibleData.filter((row) => this.isRowCheckable(row))
            return validVisibleData.length === 0
        },
    },
    watch: {
        /*
         * When checkedRows prop change, update internal value without
         * mutating original data.
         */
        checkedRows(rows: TableRow[]) {
            this.newCheckedRows = [...rows]
        },
    },
    methods: {
        /*
         * Check if the row is checked (is added to the array).
         */
        isRowChecked(row: TableRow) {
            return this.checkedRowSet
                ? this.checkedRowSet.has(toRaw(row))
                : this.findCheckedRow(row) >= 0
        },

        findCheckedRow(row: TableRow) {
            return this.customIsChecked
                ? indexOf(this.newCheckedRows, row, this.customIsChecked)
                : indexOfRow(this.newCheckedRows, row)
        },

        /*
         * Remove a checked row from the array.
         */
        removeCheckedRow(row: TableRow) {
            const index = this.findCheckedRow(row)
            if (index >= 0) {
                this.newCheckedRows.splice(index, 1)
            }
        },

        /**
         * Changes many rows at once, without a search for each row that isn't checked (#4760).
         *
         * @remarks
         * `newCheckedRows` changes in place, row by row. Apps can get it from an event and read it
         * in `isRowCheckable`, for example to allow only three checked rows.
         *
         * @param change - Gets each row, and functions to remove it from the checked rows and to
         * add it.
         */
        changeCheckedRows(
            rows: TableRow[],
            change: (row: TableRow, remove: () => void, add: () => void) => void,
        ) {
            const maybeChecked = this.checkedRowSet && new Set(this.checkedRowSet)
            const raw = toRaw(this.newCheckedRows)
            let firstMoved = Infinity
            for (const row of rows) {
                const remove = () => {
                    if (!maybeChecked) return this.removeCheckedRow(row)
                    if (!maybeChecked.has(toRaw(row))) return
                    const index = indexOfRow(raw, row)
                    if (index < 0) return
                    firstMoved = Math.min(firstMoved, index)
                    // Through the proxy, each row after it would move slowly. So only the end is
                    // removed there, which tells Vue about the new length. Not with `pop()`, which
                    // shows an empty last row to sync watchers before Vue 3.4.
                    raw.push(raw.splice(index, 1)[0])
                    this.newCheckedRows.length = raw.length - 1
                }
                const add = () => {
                    this.newCheckedRows.push(row)
                    maybeChecked?.add(toRaw(row))
                }
                change(row, remove, add)
            }
            // Tells Vue once about each row that has moved. It only notices a value that differs
            // from the one before. Watchers never see the placeholder, because it is gone by then.
            for (let i = firstMoved; i < raw.length; i++) {
                const row = raw[i]
                raw[i] = undefined
                this.newCheckedRows[i] = row
            }
        },

        /*
         * Header checkbox click listener.
         * Add or remove all rows in current page.
         */
        checkAll() {
            const isAllChecked = this.isAllChecked
            const visibleData = (this as unknown as TableCheckableMixinHost).visibleData
            this.changeCheckedRows(visibleData, (row, remove, add) => {
                if (!this.isRowCheckable(row)) return
                remove()
                // again, because the answer can depend on the rows that are checked
                if (!isAllChecked && this.isRowCheckable(row)) add()
            })

            this.$emit('check', this.newCheckedRows)
            this.$emit('check-all', this.newCheckedRows)

            // Emit checked rows to update user variable
            this.$emit('update:checkedRows', this.newCheckedRows)
        },

        /*
         * Row checkbox click listener.
         */
        checkRow(row: TableRow, index: number, event: ModifierKeys) {
            if (!this.isRowCheckable(row)) return
            const lastIndex = this.lastCheckedRowIndex
            this.lastCheckedRowIndex = index

            if (event.shiftKey && lastIndex !== null && index !== lastIndex) {
                this.shiftCheckRow(row, index, lastIndex)
            } else if (!this.isRowChecked(row)) {
                this.newCheckedRows.push(row)
            } else {
                this.removeCheckedRow(row)
            }

            this.$emit('check', this.newCheckedRows, row)

            // Emit checked rows to update user variable
            this.$emit('update:checkedRows', this.newCheckedRows)
        },

        /*
         * Check row when shift is pressed.
         */
        shiftCheckRow(row: TableRow, index: number, lastCheckedRowIndex: number) {
            const visibleData = (this as unknown as TableCheckableMixinHost).visibleData
            // Get the subset of the list between the two indicies
            const subset = visibleData.slice(
                Math.min(index, lastCheckedRowIndex),
                Math.max(index, lastCheckedRowIndex) + 1,
            )

            // Determine the operation based on the state of the clicked checkbox
            const shouldCheck = !this.isRowChecked(row)

            this.changeCheckedRows(subset, (item, remove, add) => {
                remove()
                if (shouldCheck && this.isRowCheckable(item)) add()
            })
        },
    },
})
