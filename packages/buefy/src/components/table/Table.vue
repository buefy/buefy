<template>
    <div :class="rootPartClass" v-bind="rootAttrs">
        <b-table-columns :update="getRowsUpdate($props, $slots)"><slot /></b-table-columns>

        <b-table-content :update="getRowsUpdate()" @columns-ready="checkSort" v-slot="{ update }">
            <b-table-mobile-sort
                v-if="mobileCards && hasSortablenewColumns"
                :current-sort-column="currentSortColumn"
                :sort-multiple="sortMultiple"
                :sort-multiple-data="sortMultipleDataComputed"
                :is-asc="isAsc"
                :columns="newColumns"
                :placeholder="mobileSortPlaceholder"
                :icon-pack="iconPack"
                :sort-icon="sortIcon"
                :sort-icon-size="sortIconSize"
                @sort="(column, event) => sort(column, null, event)"
                @remove-priority="(column) => removeSortingPriority(column)" />

            <template
                v-if="paginated && (paginationPosition === 'top' || paginationPosition === 'both')">
                <slot name="pagination">
                    <b-table-pagination
                        v-bind="fallthroughAttrs"
                        :per-page="perPage"
                        :paginated="paginated"
                        :rounded="paginationRounded"
                        :pagination-simple="paginationSimple"
                        :pagination-size="paginationSize"
                        :icon-pack="iconPack"
                        :total="newDataTotal"
                        v-model:current-page="newCurrentPage"
                        :aria-pagination-label="ariaPaginationLabel"
                        :aria-next-label="ariaNextLabel"
                        :aria-previous-label="ariaPreviousLabel"
                        :aria-page-label="ariaPageLabel"
                        :aria-current-label="ariaCurrentLabel"
                        @page-change="(event) => $emit('page-change', event)"
                        :page-input="pageInput"
                        :pagination-order="paginationOrder"
                        :page-input-position="pageInputPosition"
                        :debounce-page-input="debouncePageInput">
                        <slot name="top-left" />
                    </b-table-pagination>
                </slot>
            </template>

            <div
                ref="wrapper"
                :class="wrapperPartClass"
                :style="tableStyle"
                v-bind="buefyScrollStop">
                <table
                    :class="tablePartClass"
                    :tabindex="!focusable ? undefined : 0"
                    @keydown.up="onArrowKey($event, -1)"
                    @keydown.down="onArrowKey($event, 1)">
                    <caption v-if="caption" :class="captionPartClass">
                        {{
                            caption
                        }}
                    </caption>
                    <thead v-if="newColumns.length && showHeader">
                        <tr>
                            <th v-if="showDetailRowIcon" width="40px" />
                            <th
                                :class="getCheckboxCellPartClass(true)"
                                v-if="checkable && checkboxPosition === 'left'">
                                <template v-if="headerCheckable">
                                    <slot
                                        name="check-all"
                                        :is-all-checked="isAllChecked"
                                        :is-all-uncheckable="isAllUncheckable"
                                        :check-all="checkAll">
                                        <b-checkbox
                                            autocomplete="off"
                                            :model-value="isAllChecked"
                                            :type="checkboxType"
                                            :disabled="isAllUncheckable"
                                            :aria-label="ariaCheckAllLabel ?? buefyTexts.checkAll"
                                            @change="checkAll" />
                                    </slot>
                                </template>
                            </th>
                            <th
                                v-for="(column, index) in visibleColumns"
                                :key="column.newKey + ':' + index + 'header'"
                                :tabindex="column.sortable ? 0 : undefined"
                                :aria-sort="getAriaSort(column)"
                                v-bind="withColumnTouchListeners(column.thAttrs(column))"
                                :class="getHeaderCellPartClass(column)"
                                :style="[column.thStyle, stickyLeftStyles[index]]"
                                @click.stop="sort(column, null, $event)"
                                @keydown.enter.self="sort(column, null, $event)"
                                @keydown.space.self.prevent="sort(column, null, $event)"
                                :draggable="canDragColumn"
                                @dragstart="handleColumnDragStart($event, column, index)"
                                @dragend="handleColumnDragEnd($event, column, index)"
                                @drop="handleColumnDrop($event, column, index)"
                                @dragover="handleColumnDragOver($event, column, index)"
                                @dragleave="handleColumnDragLeave($event, column, index)">
                                <div
                                    :class="getHeaderContentPartClass(column)"
                                    :style="column.thWrapStyle">
                                    <template v-if="column.$slots.header">
                                        <b-slot-component
                                            :component="column"
                                            scoped
                                            name="header"
                                            tag="span"
                                            :props="{ column, index }" />
                                    </template>
                                    <template v-else>
                                        {{ column.label }}
                                    </template>

                                    <template v-if="sortMultiple && getMultiSortEntry(column)">
                                        <span
                                            :class="
                                                buefyClass('table.multi-sort', 'multi-sort-icons')
                                            ">
                                            <b-icon
                                                :icon="sortIcon"
                                                :pack="iconPack"
                                                both
                                                :size="sortIconSize"
                                                v-bind="getMultiSortIconPartAttrs(column)" />
                                            {{ findIndexOfSortData(column) }}
                                            <button
                                                :class="
                                                    buefyClass(
                                                        'table.multi-sort-remove',
                                                        'delete is-small multi-sort-cancel-icon',
                                                    )
                                                "
                                                :aria-label="buefyTexts.removeSort"
                                                type="button"
                                                @click.stop="removeSortingPriority(column)" />
                                        </span>
                                    </template>
                                    <b-icon
                                        v-else
                                        :icon="sortIcon"
                                        :pack="iconPack"
                                        both
                                        :size="sortIconSize"
                                        v-bind="getSortIconPartAttrs(column)" />
                                </div>
                            </th>
                            <th
                                :class="getCheckboxCellPartClass(true)"
                                v-if="checkable && checkboxPosition === 'right'">
                                <template v-if="headerCheckable">
                                    <slot
                                        name="check-all"
                                        :is-all-checked="isAllChecked"
                                        :is-all-uncheckable="isAllUncheckable"
                                        :check-all="checkAll">
                                        <b-checkbox
                                            autocomplete="off"
                                            :model-value="isAllChecked"
                                            :type="checkboxType"
                                            :disabled="isAllUncheckable"
                                            :aria-label="ariaCheckAllLabel ?? buefyTexts.checkAll"
                                            @change="checkAll" />
                                    </slot>
                                </template>
                            </th>
                        </tr>
                        <tr
                            v-if="hasCustomSubheadings"
                            :class="buefyClass('table.subheading-row', 'is-subheading')">
                            <th v-if="showDetailRowIcon" width="40px" />
                            <th v-if="checkable && checkboxPosition === 'left'" />
                            <th
                                v-for="(column, index) in visibleColumns"
                                :key="column.newKey + ':' + index + 'subheading'"
                                :style="[column.style, stickyLeftStyles[index]]"
                                :class="
                                    buefyClass(
                                        'table.subheading-cell',
                                        { 'is-sticky': column.sticky },
                                        column,
                                    )
                                ">
                                <div
                                    :class="getSubheadingContentPartClass(column)"
                                    :style="column.thWrapStyle">
                                    <template v-if="column.$slots.subheading">
                                        <b-slot-component
                                            :component="column"
                                            scoped
                                            name="subheading"
                                            tag="span"
                                            :props="{ column, index }" />
                                    </template>
                                    <template v-else>
                                        {{ column.subheading }}
                                    </template>
                                </div>
                            </th>
                            <th v-if="checkable && checkboxPosition === 'right'" />
                        </tr>
                        <tr v-if="hasSearchablenewColumns">
                            <th v-if="showDetailRowIcon" width="40px" />
                            <th v-if="checkable && checkboxPosition === 'left'" />
                            <th
                                v-for="(column, index) in visibleColumns"
                                :key="column.newKey + ':' + index + 'searchable'"
                                v-bind="column.thAttrs(column)"
                                :style="[column.thStyle, stickyLeftStyles[index]]"
                                :class="
                                    buefyClass(
                                        'table.search-cell',
                                        { 'is-sticky': column.sticky },
                                        column,
                                    )
                                ">
                                <div
                                    :class="buefyClass('table.search-content', 'th-wrap', column)"
                                    :style="column.thWrapStyle">
                                    <template v-if="column.searchable">
                                        <template v-if="column.$slots.searchable">
                                            <b-slot-component
                                                :component="column"
                                                :scoped="true"
                                                name="searchable"
                                                tag="span"
                                                :props="{ column, filters }" />
                                        </template>
                                        <b-input
                                            v-else
                                            @[filtersEvent]="onFiltersEvent"
                                            v-model="filters[column.field!]"
                                            :aria-label="getBuefySearchLabel(column)"
                                            :type="column.numeric ? 'number' : 'text'" />
                                    </template>
                                </div>
                            </th>
                            <th v-if="checkable && checkboxPosition === 'right'" />
                        </tr>
                    </thead>
                    <tbody>
                        <b-table-row
                            v-for="(row, index) in visibleData"
                            :key="customRowKey ? row[customRowKey] : index"
                            :row="row"
                            :index="index"
                            :row-class="_normalizedRowClass(row, index)"
                            :is-selected="isRowSelected(row, selected)"
                            :is-checked="isRowChecked(row)"
                            :is-checkable="checkable && isRowCheckable(row)"
                            :check-label="checkable ? ariaCheckRowLabel?.(row, index) : undefined"
                            :has-details="showDetailRowIcon && hasDetailedVisible(row)"
                            :is-open="detailed && isVisibleDetailRow(row)"
                            :update="update"
                            :rows="newData" />

                        <tr
                            v-if="!visibleData.length"
                            :class="buefyClass('table.empty-row', 'is-empty')">
                            <td :colspan="columnCount">
                                <slot name="empty" />
                            </td>
                        </tr>
                    </tbody>

                    <tfoot v-if="$slots.footer !== undefined">
                        <tr :class="buefyClass('table.footer-row', 'table-footer')">
                            <slot name="footer" v-if="hasCustomFooterSlot()" />
                            <th :colspan="columnCount" v-else>
                                <slot name="footer" />
                            </th>
                        </tr>
                    </tfoot>
                </table>

                <template v-if="loading">
                    <slot name="loading">
                        <b-loading :is-full-page="false" :model-value="loading" />
                    </slot>
                </template>
            </div>

            <template
                v-if="
                    (checkable && hasBottomLeftSlot()) ||
                    (paginated &&
                        (paginationPosition === 'bottom' || paginationPosition === 'both'))
                ">
                <slot name="pagination">
                    <b-table-pagination
                        v-bind="fallthroughAttrs"
                        :per-page="perPage"
                        :paginated="paginated"
                        :rounded="paginationRounded"
                        :pagination-simple="paginationSimple"
                        :pagination-size="paginationSize"
                        :icon-pack="iconPack"
                        :total="newDataTotal"
                        v-model:current-page="newCurrentPage"
                        :aria-pagination-label="ariaPaginationLabel"
                        :aria-next-label="ariaNextLabel"
                        :aria-previous-label="ariaPreviousLabel"
                        :aria-page-label="ariaPageLabel"
                        :aria-current-label="ariaCurrentLabel"
                        @page-change="(event) => $emit('page-change', event)"
                        :page-input="pageInput"
                        :pagination-order="paginationOrder"
                        :page-input-position="pageInputPosition"
                        :debounce-page-input="debouncePageInput">
                        <slot name="bottom-left" />
                    </b-table-pagination>
                </slot>
            </template>

            <!-- eslint-disable vue/no-v-html -->
            <div
                v-show="mayBeTouchDragging && (isDraggingRow || isDraggingColumn)"
                ref="draggedCell"
                :class="dragImagePartClass"
                v-html="draggedCellContent" />
            <!-- eslint-enable vue/no-v-html -->

            <span v-for="{ id, text } in buefyRowNames.texts" :key="id" :id="id" hidden>{{
                text
            }}</span>
        </b-table-content>
    </div>
</template>

<script lang="ts">
import { camelize, defineComponent, normalizeClass, toHandlerKey, toRaw } from 'vue'
import type { PropType } from 'vue'

import { getConfig } from '../../utils/appConfig'
import { createId } from '../../utils/createId'
import { buefyClass, findParts, getAdapters, getRootPartAttrs } from '../../utils/cssAdapter'
import type { CssClasses } from '../../utils/cssAdapter'
import { isHydrating } from '../../utils/ssr'
import { fillText, textsOf, tableTexts } from '../../utils/texts'
import type { BuefyTexts } from '../../utils/texts'
import type { VueClassAttribute } from '../../utils/config'
import { toCssWidth, isFragment } from '../../utils/helpers'
import CompatFallthroughMixin from '../../utils/CompatFallthroughMixin'
import TableCheckableMixin from './mixins/TableCheckableMixin'
import TableDetailMixin from './mixins/TableDetailMixin'
import TableDragMixin from './mixins/TableDragMixin'
import TableSortMixin from './mixins/TableSortMixin'
import TableFilterMixin from './mixins/TableFilterMixin'
import BCheckbox from '../checkbox/Checkbox.vue'
import BIcon from '../icon/Icon.vue'
import BInput from '../input/Input.vue'
import BLoading from '../loading/Loading.vue'
import BSlotComponent from '../../utils/SlotComponent'
import BTableColumns from './TableColumns'
import BTableContent from './TableContent'
import BTableMobileSort from './TableMobileSort.vue'
import BTablePagination from './TablePagination.vue'
import BTableRow from './TableBodyRow.vue'
import mockTableColumn, { findColumn } from './mockTableColumn'
import { getAlignment, getCellClasses, getHeaderClasses } from './tableColumnHelpers'
import { createRowsUpdate } from './tableRowsUpdate'
import { followOverflow } from './tableScrollStop'
import { computeStickyOffsets, followCheckboxWidth } from './tableStickyOffsets'
import type { ITableColumn, TableColumnProps, TableRow } from './types'

/** The classes of Bulma that hide an element, on some screens or on all. */
const isHiddenByClass = (classes = '') => /(^|\s)is-(hidden|invisible)/.test(classes)

/** The start of the ids of one table. The ids themselves have an end, which `createId` can't see. */
const createRowNamesId = () => {
    let id: string
    do id = createId('b-table')
    while (['before', 'after', '1'].some((end) => document.getElementById(`${id}-${end}`)))
    return id
}

export default defineComponent({
    name: 'BTable',
    // In vue/compat mode, INSTANCE_LISTENERS defaults to true and strips
    // event listeners out of $attrs, breaking the v-bind="fallthroughAttrs" forwarding below.
    compatConfig: { INSTANCE_LISTENERS: false },
    components: {
        BCheckbox,
        BIcon,
        BInput,
        BLoading,
        BSlotComponent,
        BTableColumns,
        BTableContent,
        BTableMobileSort,
        BTablePagination,
        BTableRow,
    },
    mixins: [
        CompatFallthroughMixin,
        TableCheckableMixin,
        TableDetailMixin,
        TableDragMixin,
        TableSortMixin,
        TableFilterMixin,
    ],
    provide() {
        return {
            $table: this,
            // the label of a field around it isn't for the controls inside
            BLabelScope: this as unknown,
        }
    },
    props: {
        data: {
            type: Array as PropType<TableRow[]>,
            default: () => [],
        },
        columns: {
            type: Array as PropType<TableColumnProps[]>,
            default: () => [],
        },
        bordered: Boolean,
        striped: Boolean,
        narrowed: Boolean,
        hoverable: Boolean,
        loading: Boolean,
        selected: Object as PropType<TableRow>,
        isRowSelectable: {
            type: Function,
            default: () => true,
        },
        focusable: Boolean,
        mobileCards: {
            type: Boolean,
            default: true,
        },
        paginated: Boolean,
        currentPage: {
            type: Number,
            default: 1,
        },
        perPage: {
            type: [Number, String],
            default: 20,
        },
        paginationPosition: {
            type: String,
            default: 'bottom',
            validator: (value) => {
                return ['bottom', 'top', 'both'].indexOf(value as string) >= 0
            },
        },
        paginationRounded: Boolean,
        paginationSimple: Boolean,
        paginationSize: String,
        rowClass: {
            type: Function as PropType<(row: TableRow, index: number) => VueClassAttribute>,
            default: () => '',
        },
        backendPagination: Boolean,
        total: {
            type: [Number, String],
            default: 0,
        },
        iconPack: String,
        customRowKey: String,
        /**
         * Scrolls a table that is wider than its box at every screen width. Otherwise, it only does
         * so on small screens, because the box then cuts off menus, and headers can't stick to the
         * page.
         */
        scrollable: Boolean,
        ariaPaginationLabel: String,
        ariaNextLabel: String,
        ariaPreviousLabel: String,
        ariaPageLabel: String,
        ariaCurrentLabel: String,
        stickyHeader: Boolean,
        height: [Number, String],
        cardLayout: Boolean,
        showHeader: {
            type: Boolean,
            default: true,
        },
        caption: String,
        /** Without it, only screen readers get the caption, as the name of the table. */
        showCaption: {
            type: Boolean,
            default: true,
        },
        pageInput: {
            type: Boolean,
            default: false,
        },
        paginationOrder: String,
        pageInputPosition: String,
        debouncePageInput: [Number, String],
    },
    emits: {
        /* eslint-disable @typescript-eslint/no-unused-vars */
        cellclick: (_row: TableRow, _column: ITableColumn, _rowIndex: number, _colIndex: number) =>
            true,
        click: (_row: TableRow) => true,
        contextmenu: (_row: TableRow, _event: MouseEvent) => true,
        dblclick: (_row: TableRow) => true,
        'page-change': (_page: string | number) => true,
        select: (_new: TableRow, _old: TableRow) => true,
        'update:currentPage': (_page: string | number) => true,
        'update:selected': (_row: TableRow) => true,
        /* eslint-enable @typescript-eslint/no-unused-vars */
    },
    data() {
        return {
            // an app may pass `null` until its rows are there
            newData: this.data ?? [],
            newDataTotal: this.backendPagination ? this.total : (this.data?.length ?? 0),
            newCurrentPage: this.currentPage,
            defaultSlots: [] as ITableColumn[],
            // counts the changes of columns that only their own component notices
            columnsUpdate: 0,
            getRowsUpdate: createRowsUpdate(),
            /**
             * Starts the ids of what names the checkboxes of the rows. A server has none, because
             * its ids would differ from those of the browser.
             */
            buefyRowNamesId: undefined as string | undefined,
            // row tapped before a touch-drag may begin; see `TableDragMixin`
            _selectedRow: null,
            _needsScrollStop: false, // see `followOverflow()`
            _checkboxWidth: undefined as number | undefined, // on the page, if it is sticky
        }
    },
    computed: {
        buefyTexts(): BuefyTexts['table'] {
            return textsOf(getConfig(this.$.appContext), 'table', tableTexts)
        },
        /**
         * What the name of the checkbox of each row is made of, apart from its cell.
         *
         * @remarks
         * The checkbox points to the texts around `{row}` and to the cell with `aria-labelledby`,
         * so the browser reads the cell whenever it needs the name. A copy of its text would have
         * to follow everything that can change or hide it.
         */
        buefyRowNames() {
            const [before, ...rest] = this.buefyTexts.checkRow.split('{row}')
            const after = rest.join(' ')
            const id = this.checkable ? this.buefyRowNamesId : undefined
            const beforeId = id && before.trim() ? `${id}-before` : undefined
            const afterId = id && after.trim() ? `${id}-after` : undefined
            const columns = this.visibleColumns.filter((column) => column.$slots.default)
            return {
                id,
                /** With the id of a cell between them, they are the `aria-labelledby` of a row. */
                idsBefore: beforeId ? `${beforeId} ` : '',
                idsAfter: afterId ? ` ${afterId}` : '',
                /** For a browser that finds none of the ids. */
                label: `${before} ${after}`.replace(/\s+/g, ' ').trim(),
                /**
                 * Hidden elements in the table, which names can still point to. With `v-for`,
                 * because `v-if` would leave a comment in every table that has none.
                 */
                texts: [
                    { id: beforeId, text: before.trim() },
                    { id: afterId, text: after.trim() },
                ].filter(({ id }) => id),
                /**
                 * The first column with cells names the checkbox of each row. Not one that a class
                 * can hide, if there is another: of a hidden cell, the browser also reads what is
                 * hidden in it, such as a masked number.
                 */
                column: (columns.find(({ cellClass }) => !isHiddenByClass(cellClass)) ??
                    columns[0]) as ITableColumn | undefined,
            }
        },
        tableClasses() {
            return {
                'is-bordered': this.bordered,
                'is-striped': this.striped,
                'is-narrow': this.narrowed,
                'is-hoverable': (this.hoverable || this.focusable) && this.visibleData.length,
                'is-sort-multiple': this.sortMultiple,
            }
        },
        tableWrapperClasses() {
            return {
                'has-mobile-cards': this.mobileCards,
                'has-sticky-header': this.stickyHeader,
                'is-card-list': this.cardLayout,
                'table-container': this.isScrollable,
            }
        },
        tableStyle() {
            return {
                height: toCssWidth(this.height)!,
            }
        },
        buefyScrollStop() {
            if (!this.$data._needsScrollStop) return undefined
            return {
                tabindex: 0,
                role: 'group',
                'aria-label': this.caption || this.buefyTexts.scrollArea,
            }
        },
        touchDraggedCellClasses() {
            return {
                'has-mobile-cards': this.mobileCards,
            }
        },

        /**
         * As text: it depends on the columns, which come after the first render. An equal array
         * would be a change for Vue, and all rows would render again.
         */
        rootPartClass(): string {
            return normalizeClass(this.buefyClass('table', 'b-table'))
        },
        wrapperPartClass(): CssClasses {
            return this.buefyClass('table.wrapper', [
                'table-wrapper',
                this.tableWrapperClasses,
                // for the styles of the overlay, which need a class that no adapter takes away
                { 'b-table-scrollable': this.isScrollable && getAdapters(this).length > 0 },
            ])
        },
        tablePartClass(): CssClasses {
            return this.buefyClass('table.table', ['table', this.tableClasses])
        },
        captionPartClass(): CssClasses {
            return this.buefyClass('table.caption', { 'is-caption-hidden': !this.showCaption })
        },
        dragImagePartClass(): CssClasses {
            const classes = ['touch-dragged-cell', this.touchDraggedCellClasses]
            return this.buefyClass('table.drag-image', classes)
        },
        /*
         * The classes of the rows and cells. They are here and not in the rows, because a table can
         * have thousands of these, but only a few different ones: a row just picks its own.
         */
        /** For each visible column, with the class that the app gives its cells. */
        cellPartClasses(): string[] {
            return this.visibleColumns.map((column) => {
                const classes = getCellClasses(column)
                return normalizeClass([
                    column.cellClass,
                    this.buefyClass('table.cell', classes, column),
                ])
            })
        },
        /** In the order: neither, selected, checked, both. */
        rowPartClasses(): CssClasses[] {
            return [0, 1, 2, 3].map((kind) => {
                const [selected, checked] = [kind % 2 === 1, kind > 1]
                const classes = { 'is-selected': selected, 'is-checked': checked }
                return this.buefyClass('table.row', classes, { selected, checked })
            })
        },
        checkboxCellPartClass(): CssClasses {
            return this.getCheckboxCellPartClass(false)
        },
        toggleCellPartClass(): CssClasses {
            return this.buefyClass('table.toggle-cell', 'chevron-cell')
        },
        /** For a row with closed details, and for one with open ones. */
        toggleIconPartAttrs() {
            return [false, true].map((isOpen) =>
                getRootPartAttrs(this, 'table.toggle-icon', { 'is-expanded': isOpen }, isOpen),
            )
        },

        /**
         * A new object when `data` is another array, or when rows are added, removed, replaced or
         * moved in it. Vue 3 doesn't call a watcher of `data` for these. A changed field of a row
         * doesn't count, so that a row doesn't move away while someone edits it.
         */
        dataChange() {
            // Finds nothing, but Vue then follows each place in the array. A loop would do that too,
            // but make every row reactive, also those on other pages.
            this.data?.indexOf(NaN as never)
            return { data: this.data ?? [] }
        },

        /*
         * Splitted data based on the pagination.
         */
        visibleData() {
            if (!this.paginated) return this.newData

            const currentPage = this.newCurrentPage
            const perPage = +this.perPage

            if (this.newData.length <= perPage) {
                return this.newData
            } else {
                const start = (currentPage - 1) * perPage
                const end = parseInt(start + '', 10) + parseInt(perPage + '', 10)
                return this.newData.slice(start, end)
            }
        },

        visibleColumns() {
            // a new array for the headers and rows, because Vue doesn't track slots of columns
            void this.columnsUpdate
            if (!this.newColumns) return this.newColumns
            return this.newColumns.filter((column) => {
                return column.visible || column.visible === undefined
            })
        },

        /*
         * Check if has any column using subheading.
         */
        hasCustomSubheadings() {
            if (this.$slots && this.$slots.subheading) return true
            return this.newColumns.some((column) => {
                return column.subheading || column.$slots.subheading
            })
        },

        /*
         * Return total column count based if it's checkable or expanded
         */
        columnCount() {
            let count = this.visibleColumns.length
            count += this.checkable ? 1 : 0
            count += this.detailed && this.showDetailIcon ? 1 : 0

            return count
        },

        /*
         * return if detailed row tabled
         * will be with chevron column & icon or not
         */
        showDetailRowIcon() {
            return this.detailed && this.showDetailIcon
        },

        /*
         * return if scrollable table
         */
        isScrollable() {
            if (this.scrollable) return true
            if (!this.newColumns) return false
            return this.newColumns.some((column) => {
                return column.sticky
            })
        },

        /*
         * Cumulative `left` px offset for each visible column, so stacked
         * sticky columns don't all pin to `left: 0` and overlap.
         * See https://github.com/buefy/buefy/discussions/4028.
         */
        stickyOffsetsPx() {
            return computeStickyOffsets(this.visibleColumns, {
                hasStickyCheckboxLeft:
                    this.checkable && this.stickyCheckbox && this.checkboxPosition === 'left',
                checkboxWidth: this.$data._checkboxWidth,
            })
        },
        /**
         * Sets the side of a left-to-right page. In a right-to-left page, the styles use the
         * variable for the other side, so that a server doesn't have to know the direction.
         */
        stickyLeftStyles() {
            return this.visibleColumns.map((column, index) => {
                if (!column.sticky) return undefined
                const offset = `${this.stickyOffsetsPx[index]}px`
                return { left: offset, '--b-table-sticky-start': offset }
            })
        },

        newColumns() {
            if (this.columns && this.columns.length) {
                return this.columns.map((column) => {
                    return mockTableColumn(this, column)
                })
            }
            return this.defaultSlots
        },
    },
    watch: {
        /*
         * When the data changes, also in place:
         *   1. Update internal value.
         *   2. Filter data if it's not backend-filtered.
         *   3. Sort again if it's not backend-sorted.
         *   4. Set new total if it's not backend-paginated.
         */
        dataChange({ data }, { data: oldData }) {
            const isFiltered = !this.backendFiltering && Object.values(this.filters).some(Boolean)
            const rows = isFiltered ? data.filter((row: TableRow) => this.isRowFiltered(row)) : data
            // A copy would only cost time if no row is left out
            this.newData = rows.length === data.length ? data : rows
            if (!this.backendSorting) {
                if (this.sortMultiple && this.sortMultipleDataLocal.length > 0) {
                    this.doSortMultiColumn()
                } else if (data !== oldData) {
                    this.sort(this.currentSortColumn, true)
                } else if (this.currentSortColumn.sortable) {
                    // without a `sort` event: its listener may be what changed the rows
                    this.doSortSingleColumn(this.currentSortColumn)
                }
            }
            if (!this.backendPagination) {
                this.newDataTotal = this.newData.length
            }
        },

        /*
         * The header and the select above the cards compare the sorted column with the others.
         */
        newColumns(columns: ITableColumn[]) {
            const column = findColumn(columns, this.currentSortColumn)
            if (column) this.currentSortColumn = column
        },

        /*
         * Sort by default when a table without columns gets its first ones. This runs
         * after the watcher of `data`, which may change at the same time.
         */
        'newColumns.length': {
            handler() {
                if (this.firstTimeSort) this.checkSort()
            },
            flush: 'post',
        },

        /*
         * When Pagination total change, update internal total
         * only if it's backend-paginated.
         */
        total(newTotal) {
            if (!this.backendPagination) return

            this.newDataTotal = newTotal
        },

        currentPage(newVal) {
            this.newCurrentPage = newVal
        },

        newCurrentPage(newVal) {
            this.$emit('update:currentPage', newVal)
        },
    },
    methods: {
        buefyClass,
        getHeaderCellPartClass(column: ITableColumn) {
            const classes = [
                getHeaderClasses(column),
                { 'is-current-sort': !this.sortMultiple && this.isCurrentSortColumn(column) },
            ]
            const attrs = column.thAttrs(column)
            return [
                column.headerClass,
                this.buefyClass('table.header-cell', classes, column, attrs?.class),
            ]
        },
        getHeaderContentPartClass(column: ITableColumn) {
            const classes = ['th-wrap is-relative', getAlignment(column)]
            return this.buefyClass('table.header-content', classes, column)
        },
        getSubheadingContentPartClass(column: ITableColumn) {
            const classes = ['th-wrap', getAlignment(column)]
            return this.buefyClass('table.subheading-content', classes, column)
        },
        getSortIconPartAttrs(column: ITableColumn) {
            const isCurrent = this.isCurrentSortColumn(column)
            const classes = ['sort-icon', { 'is-desc': !this.isAsc, 'is-invisible': !isCurrent }]
            return getRootPartAttrs(this, 'table.sort-icon', classes, column)
        },
        getMultiSortIconPartAttrs(column: ITableColumn) {
            const isDesc = this.getMultiSortEntry(column)?.order === 'desc'
            return getRootPartAttrs(this, 'table.multi-sort-icon', { 'is-desc': isDesc }, isDesc)
        },
        getCheckboxCellPartClass(isHeader: boolean) {
            const classes = ['checkbox-cell', { 'is-sticky': this.stickyCheckbox }]
            return this.buefyClass('table.checkbox-cell', classes, isHeader)
        },
        /** As text, so that a row can tell whether it has changed. */
        _normalizedRowClass(row: TableRow, index: number) {
            return normalizeClass(this.rowClass(row, index))
        },
        getBuefySearchLabel({ label, field = '' }: ITableColumn) {
            return fillText(this.buefyTexts.search, { column: label || field })
        },
        /**
         * The name of the checkbox of a row without a cell to name it, and on a server: with the
         * place of the row.
         */
        getBuefyCheckLabel(index: number) {
            return fillText(this.buefyTexts.checkRow, { row: this.getBuefyRowNumber(index) })
        },
        /** The place of a row, counted over all pages. */
        getBuefyRowNumber(index: number) {
            // like `visibleData`, which shows all rows on any page if they fit on one
            const hasPages =
                this.paginated && (this.backendPagination || this.newData.length > +this.perPage)
            return (hasPages ? (this.newCurrentPage - 1) * +this.perPage : 0) + index + 1
        },
        isRowSelected(row: TableRow, selected: TableRow | undefined) {
            if (!selected) {
                return false
            }
            if (this.customRowKey) {
                return row[this.customRowKey] === selected[this.customRowKey]
            }
            return toRaw(row) === toRaw(selected)
        },

        /*
         * Row click listener.
         * Emit all necessary events.
         */
        selectRow(row: TableRow) {
            this.$emit('click', row)

            this._selectedRow = row // row must be clicked before dragging by touch
            if (this.selected && toRaw(this.selected) === toRaw(row)) return
            if (!this.isRowSelectable(row)) return

            // Emit new and old row
            this.$emit('select', row, this.selected)

            // Emit new row to update user variable
            this.$emit('update:selected', row)
        },

        /*
         * Check if footer slot has custom content.
         *
         * Assumes that `$slots.footer` is specified.
         */
        hasCustomFooterSlot() {
            const footer = this.$slots.footer!()
            if (footer.length > 1) return true

            // if a template is specified to `footer`, `footer.length` is 1
            // but should contain multiple elements.
            if (isFragment(footer[0])) return true

            const tag = footer[0].el?.tag
            if (tag !== 'th' && tag !== 'td') return false

            return true
        },

        /*
         * Check if bottom-left slot exists.
         */
        hasBottomLeftSlot() {
            return typeof this.$slots['bottom-left'] !== 'undefined'
        },

        /*
         * Table arrow keys listener, change selection.
         */
        onArrowKey(event: KeyboardEvent, pos: number) {
            const table = event.currentTarget
            const target = event.target as HTMLElement
            // a click on a header or a chevron moves the focus there, instead of to the table
            const isControl =
                this.focusable &&
                (target.matches('th') || this.isBuefyToggle(target)) &&
                target.closest('table') === table
            if (target !== table && !isControl) return
            event.preventDefault()
            this.pressedArrow(pos)
        },

        /** Whether it is the button that opens the details of a row. */
        isBuefyToggle(target: HTMLElement) {
            const row = target.closest('tr')
            if (!row || !this.showDetailRowIcon) return false
            const toggle = ':scope > :first-child > a[aria-expanded]'
            return [...findParts(this, row, ':scope > .chevron-cell > a', toggle)].includes(target)
        },

        pressedArrow(pos: number) {
            if (!this.visibleData.length) return

            const selected = this.selected && toRaw(this.selected)
            let index = this.visibleData.findIndex((row) => toRaw(row) === selected) + pos

            // Prevent from going up from first and down from last
            index =
                index < 0
                    ? 0
                    : index > this.visibleData.length - 1
                      ? this.visibleData.length - 1
                      : index

            const row = this.visibleData[index]

            if (!this.isRowSelectable(row)) {
                let newIndex = null
                if (pos > 0) {
                    for (let i = index; i < this.visibleData.length && newIndex === null; i++) {
                        if (this.isRowSelectable(this.visibleData[i])) newIndex = i
                    }
                } else {
                    for (let i = index; i >= 0 && newIndex === null; i--) {
                        if (this.isRowSelectable(this.visibleData[i])) newIndex = i
                    }
                }
                if (newIndex! >= 0) {
                    this.selectRow(this.visibleData[newIndex!])
                }
            } else {
                this.selectRow(row)
            }
        },

        /*
         * Focus table element if has selected prop.
         */
        focus() {
            if (!this.focusable) return

            this.$el.querySelector('table').focus()
        },

        // this method is for "mouseenter", and "mouseleave" events.
        // the original idea of this method was introduced by the PR
        // https://github.com/buefy/buefy/pull/2150
        // to address some performance issues related to these events.
        // I am not sure whether the justification made at the PR is still
        // relevant to Vue 3.
        // btw, this function was made by the PR https://github.com/buefy/buefy/pull/3236
        emitEventForRow(eventName: string, event: Event, row: TableRow) {
            // eventName should not be in `emits` because it won't be included
            // in `$attrs` if it is listed in `emits`.
            // less known `toHandlerKey` helps us to make a proper name for the
            // listener. the following code also supports camelCase event names
            // but may be too much for our use case.
            // reference: https://github.com/vuejs/core/blob/a48ffdad65d9c97eb0a342a6cd53836a16289afe/packages/runtime-core/src/componentEmits.ts#L194-L197
            const listener =
                this.$attrs[toHandlerKey(eventName)] ||
                this.$attrs[toHandlerKey(camelize(eventName))]
            // @ts-expect-error $emit expects a name in the `emits` list
            return listener != null ? this.$emit(eventName, row, event) : null
        },

        _registerTableColumn(column: ITableColumn) {
            if (column._isTableColumn) {
                this.defaultSlots.push(column)
            }
        },
        _unregisterTableColumn(column: ITableColumn) {
            const index = this.defaultSlots.indexOf(column)
            if (index !== -1) {
                this.defaultSlots.splice(index, 1)
            }
        },
        _updateTableColumn() {
            this.columnsUpdate++
        },
    },
    created() {
        followCheckboxWidth(this)
        followOverflow(this)
    },
    beforeMount() {
        // before the first render, so that the rows don't render twice
        if (!isHydrating(this)) this.buefyRowNamesId = createRowNamesId()
    },
    mounted() {
        this.checkPredefinedDetailedRows()
        // columns in an async component may not have been there before the first render
        if (!this.currentSortColumn.sortable && !this.sortMultipleDataLocal.length) {
            this.firstTimeSort = true
            this.checkSort()
        }
        // the server had no ids, so its HTML has none: the rows render again with them
        this.buefyRowNamesId ??= createRowNamesId()
    },
})
</script>
