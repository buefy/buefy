<template>
    <tr
        ref="row"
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
                :aria-label="firstCheckLabel"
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
                    @vue:before-update="queueName"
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
                :aria-label="firstCheckLabel"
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
import { defineComponent, getCurrentInstance, inject } from 'vue'
import type { PropType } from 'vue'

import BCheckbox from '../checkbox/Checkbox.vue'
import BIcon from '../icon/Icon.vue'
import BSlotComponent from '../../utils/SlotComponent'
import BTableDetail from './TableDetail'
import { getCellText } from './cellText'
import { forgetCheckboxName, queueCheckboxName } from './checkboxNames'
import type { NamedRow } from './checkboxNames'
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
    setup(props) {
        const table = inject('$table') as TableRowHost
        const instance = getCurrentInstance()!
        return {
            table,
            /**
             * What a server renders. It never changes, because a new prop would render the checkbox
             * again, and sorting changes the names of all rows. `queueName()` does the rest.
             */
            firstCheckLabel: table.checkable
                ? (props.checkLabel ??
                  table.getBuefyCheckLabel(table.getBuefyRowNumber(props.index)))
                : undefined,
            /**
             * Also for a cell, which can change without its row. It reads nothing reactive, because
             * Vue would remember that for every cell.
             */
            queueName: () => queueCheckboxName(instance.proxy as unknown as NamedRow),
        }
    },
    methods: {
        /**
         * The checkbox, if it needs another name: the first text that the row shows, or else its
         * place.
         *
         * @remarks
         * Not the value of a field: a slot may mask or translate it, and then the name would tell
         * what the cell hides.
         */
        readCheckboxName() {
            if (!this.table.checkable) return
            const row = this.$refs.row as HTMLElement
            const isLeft = this.table.checkboxPosition === 'left'
            const cell = isLeft ? row.querySelector('.checkbox-cell') : row.lastElementChild
            const input = cell?.querySelector('input')
            if (!input) return
            const name = this.checkLabel ?? this.table.getBuefyCheckLabel(this.getShownName(row))
            return name === input.getAttribute('aria-label') ? undefined : { input, name }
        },
        getShownName(row: HTMLElement): string | number {
            for (let cell = row.firstElementChild; cell; cell = cell.nextElementSibling) {
                const { classList } = cell
                if (classList.contains('checkbox-cell') || classList.contains('chevron-cell')) {
                    continue
                }
                const text = getCellText(cell)
                if (text) return text
            }
            return this.table.getBuefyRowNumber(this.index)
        },
    },
    mounted() {
        this.queueName()
    },
    // <KeepAlive> takes rows off the page, where they have no styles to tell what is hidden
    activated() {
        this.queueName()
    },
    // earlier than `updated()`, which Vue would have to put in order for each row and cell
    beforeUpdate() {
        this.queueName()
    },
    beforeUnmount() {
        forgetCheckboxName(this)
    },
})
</script>
