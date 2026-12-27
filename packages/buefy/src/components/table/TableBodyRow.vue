<template>
    <tr
        v-bind="table.rowTouchListeners(row)"
        :class="[rowClass, { 'is-selected': isSelected, 'is-checked': isChecked }]"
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
        <td v-if="table.showDetailRowIcon" class="chevron-cell">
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
                    :class="{ 'is-expanded': isOpen }" />
            </a>
        </td>

        <td
            :class="['checkbox-cell', { 'is-sticky': table.stickyCheckbox }]"
            v-if="table.checkable && table.checkboxPosition === 'left'">
            <b-checkbox
                autocomplete="off"
                :model-value="isChecked"
                :type="table.checkboxType"
                :disabled="!isCheckable"
                @click.prevent.stop="table.checkRow(row, index, $event)" />
        </td>

        <template
            v-for="(column, colindex) in table.visibleColumns"
            :key="column.newKey + ':' + colindex">
            <template v-if="column.$slots.default">
                <b-slot-component
                    :component="column"
                    v-bind="column.tdAttrs(row, column)"
                    scoped
                    name="default"
                    tag="td"
                    :class="column.getRootClasses(row)"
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
            :class="['checkbox-cell', { 'is-sticky': table.stickyCheckbox }]"
            v-if="table.checkable && table.checkboxPosition === 'right'">
            <b-checkbox
                autocomplete="off"
                :model-value="isChecked"
                :type="table.checkboxType"
                :disabled="!isCheckable"
                @click.prevent.stop="table.checkRow(row, index, $event)" />
        </td>
    </tr>

    <transition v-if="table.detailed" :name="table.detailTransition">
        <tr v-if="isOpen && !table.customDetailRow" class="detail">
            <td :colspan="table.columnCount">
                <div class="detail-container">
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
import type { TableRow, TableRowHost } from './types'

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
        /** Whether it has a button for its details. */
        hasDetails: Boolean,
        isOpen: Boolean,
        /** A new value renders the row again, for changes that Vue can't notice. */
        update: null,
        /** Like `update`. A new array may hold the same rows with other values. */
        rows: Array as PropType<TableRow[]>,
    },
    setup() {
        return { table: inject('$table') as TableRowHost }
    },
})
</script>
