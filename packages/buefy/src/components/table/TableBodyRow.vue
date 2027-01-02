<template>
    <tr
        v-bind="table.rowTouchListeners(row)"
        :class="[rowClass, table.rowPartClasses[+isSelected + 2 * +isChecked]]"
        @click="table.selectRow(row)"
        @dblclick="table.$emit('dblclick', row)"
        @mouseenter="table.emitEventForRow('mouseenter', $event, row)"
        @mouseleave="table.emitEventForRow('mouseleave', $event, row)"
        @contextmenu="table.$emit('contextmenu', row, $event)"
        :draggable="table.canDragRow"
        @dragstart="table.handleDragStart($event, row, index)"
        @dragend="table.handleDragEnd($event, row, index)"
        @drop="table.handleDrop($event, row, index)"
        @dragover="table.handleDragOver($event, row, index)"
        @dragleave="table.handleDragLeave($event, row, index)">
        <td v-if="table.showDetailRowIcon" :class="table.toggleCellPartClass">
            <a
                v-if="hasDetails"
                role="button"
                tabindex="0"
                :aria-label="table.buefyTexts.details"
                :aria-expanded="isOpen"
                @click.stop="table.toggleDetails(row)"
                @keydown.enter.stop="table.toggleDetails(row)"
                @keydown.space.prevent.stop="table.toggleDetails(row)">
                <b-icon
                    :icon="table.detailIcon"
                    :pack="table.iconPack"
                    both
                    v-bind="table.toggleIconPartAttrs[+isOpen]" />
            </a>
        </td>

        <td
            :class="table.checkboxCellPartClass"
            v-if="table.checkable && table.checkboxPosition === 'left'">
            <b-checkbox
                autocomplete="off"
                :model-value="isChecked"
                :type="table.checkboxType"
                :disabled="!isCheckable"
                v-bind="getCheckNameAttrs()"
                @click.prevent.stop="table.checkRow(row, index, $event)" />
            <span v-if="hasOwnNameText()" :id="getNameId() + '-label'" hidden>
                {{ checkLabel }}
            </span>
        </td>

        <template
            v-for="(column, colindex) in table.visibleColumns"
            :key="column.newKey + ':' + colindex">
            <template v-if="column.$slots.default">
                <b-slot-component
                    :component="column"
                    v-bind="
                        column === table.buefyRowNames.column
                            ? getNameCellAttrs(column)
                            : column.tdAttrs(row, column)
                    "
                    scoped
                    name="default"
                    tag="td"
                    :class="[table.cellPartClasses[colindex], column.tdAttrs(row, column)?.class]"
                    :style="[column.getRootStyle(row), table.stickyLeftStyles[colindex]]"
                    :data-label="column.label"
                    :props="{
                        row,
                        column,
                        index,
                        colindex,
                        toggleDetails: table.toggleDetails,
                        isActiveDetailRow: table.isActiveDetailRow,
                    }"
                    @click="table.$emit('cellclick', row, column, index, colindex)" />
            </template>
        </template>

        <td
            :class="table.checkboxCellPartClass"
            v-if="table.checkable && table.checkboxPosition === 'right'">
            <b-checkbox
                autocomplete="off"
                :model-value="isChecked"
                :type="table.checkboxType"
                :disabled="!isCheckable"
                v-bind="getCheckNameAttrs()"
                @click.prevent.stop="table.checkRow(row, index, $event)" />
            <span v-if="hasOwnNameText()" :id="getNameId() + '-label'" hidden>
                {{ checkLabel }}
            </span>
        </td>
    </tr>

    <transition v-if="table.detailed" :name="table.detailTransition">
        <tr
            v-if="isOpen && !table.customDetailRow"
            :class="table.buefyClass('table.detail-row', 'detail')">
            <td :colspan="table.columnCount">
                <div :class="table.buefyClass('table.detail-content', 'detail-container')">
                    <b-table-detail
                        :slots="table.$slots"
                        :row="row"
                        :index="index"
                        :update="[update, rows]" />
                </div>
            </td>
        </tr>
    </transition>
    <b-table-detail
        v-if="isOpen && table.customDetailRow"
        :slots="table.$slots"
        :row="row"
        :index="index"
        :update="[update, rows]" />
</template>

<script lang="ts">
import { defineComponent, inject } from 'vue'
import type { PropType } from 'vue'

import BCheckbox from '../checkbox/Checkbox.vue'
import BIcon from '../icon/Icon.vue'
import BSlotComponent from '../../utils/SlotComponent'
import BTableDetail from './TableDetail'
import type { ITableColumn, TableRow, TableRowHost } from './types'

const rowCounts = new WeakMap<TableRowHost, number>()

/** The next number of a row in its table, which no other row gets. */
const countRow = (table: TableRowHost) => {
    const count = (rowCounts.get(table) ?? 0) + 1
    rowCounts.set(table, count)
    return count
}

/**
 * A row of `BTable` with its details. Only used inside the table.
 *
 * @remarks
 * It is a component so that Vue can render one row without the others (#4760). What the table
 * finds out for each row comes in props with plain values: a row for which they stay the same
 * doesn't render. Everything else is read from the table while rendering, so Vue notices changes.
 *
 * Each transition is two more components, so rows of a table without details have none.
 */
export default defineComponent({
    name: 'BTableRow',
    components: { BCheckbox, BIcon, BSlotComponent, BTableDetail },
    // vue/compat would leave out `draggable="false"`
    compatConfig: { MODE: 3 },
    props: {
        row: {
            type: null as unknown as PropType<TableRow>,
            required: true,
        },
        index: {
            type: Number,
            required: true,
        },
        rowClass: String,
        isSelected: Boolean,
        isChecked: Boolean,
        isCheckable: Boolean,
        /** The name of the checkbox, if the app gives one. */
        checkLabel: String,
        /** Whether it has a button for its details. */
        hasDetails: Boolean,
        isOpen: Boolean,
        /** A new value renders the row again, for changes that Vue can't notice. */
        update: null,
        /** Like `update`. A new array may hold the same rows with other values. */
        rows: Array as PropType<TableRow[]>,
    },
    setup() {
        const table = inject('$table') as TableRowHost
        let nameNumber: number | undefined
        return {
            table,
            /**
             * Starts the ids of what names the checkbox of this row. None on a server.
             *
             * @remarks
             * It belongs to the row and not to its place or its data, so sorting changes no
             * attribute of the checkbox, which would render it again.
             */
            getNameId: () => {
                const { id } = table.buefyRowNames
                return id ? `${id}-${(nameNumber ??= countRow(table))}` : undefined
            },
        }
    },
    methods: {
        /**
         * Whether the row holds the name that the app gives its checkbox, as a hidden text.
         *
         * @remarks
         * As an attribute of the checkbox, a new name would render the checkbox again, and
         * sorting gives every row a new name.
         */
        hasOwnNameText(): boolean {
            return !!this.checkLabel && !!this.table.buefyRowNames.id
        },
        /**
         * The attributes of the cell that names the checkbox: those of the app, and an id.
         *
         * @remarks
         * An id of the app stays. Vue would let an `id` of `undefined` remove the id, though.
         */
        getNameCellAttrs(column: ITableColumn) {
            const attrs = column.tdAttrs(this.row, column)
            const id = this.checkLabel ? undefined : this.getNameId()
            return id ? { ...attrs, id: attrs?.id ?? id } : attrs
        },
        /**
         * What names the checkbox: the app, or else what the first cell shows.
         *
         * @remarks
         * Not the value of a field: a slot may mask or translate it, and then the name would tell
         * what the cell hides. Not a copy of the text of the cell either, because it would have to
         * change with everything that changes or hides that text. With `aria-labelledby`, the
         * browser reads the cell itself, and leaves out what it hides from screen readers.
         */
        getCheckNameAttrs() {
            const { table, checkLabel } = this
            if (!table.checkable) return undefined
            if (checkLabel) {
                return this.hasOwnNameText()
                    ? { 'aria-labelledby': `${this.getNameId()}-label` }
                    : { 'aria-label': checkLabel }
            }
            const { label, idsBefore, idsAfter, column } = table.buefyRowNames
            const cellId = column && (column.tdAttrs(this.row, column)?.id ?? this.getNameId())
            if (!cellId) return { 'aria-label': table.getBuefyCheckLabel(this.index) }
            return {
                // only for a browser that finds none of the ids. Without the place of the row,
                // which would change the attribute when the rows are sorted
                'aria-label': label || table.getBuefyCheckLabel(this.index),
                'aria-labelledby': idsBefore + cellId + idsAfter,
            }
        },
    },
})
</script>
