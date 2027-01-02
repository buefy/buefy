<template>
    <div :class="buefyClass('table.mobile-sort', 'field table-mobile-sort')">
        <div :class="buefyClass('table.mobile-sort-group', 'field has-addons')">
            <b-select
                v-model="sortMultipleSelectIndex"
                :aria-label="buefyTexts.sortBy"
                expanded
                v-if="sortMultiple">
                <option v-if="placeholder" :value="-1" disabled hidden>
                    {{ placeholder }}
                </option>
                <option v-for="(column, index) in sortableColumns" :key="index" :value="index">
                    {{ getLabel(column) }}
                    <template v-if="getSortingObjectOfColumn(column)">
                        <template v-if="columnIsDesc(column)"> &#8595; </template>
                        <template v-else> &#8593; </template>
                    </template>
                </option>
            </b-select>
            <b-select v-model="mobileSortIndex" :aria-label="buefyTexts.sortBy" expanded v-else>
                <template v-if="placeholder">
                    <option v-show="showPlaceholder" :value="-1" disabled hidden>
                        {{ placeholder }}
                    </option>
                </template>
                <option v-for="(column, index) in sortableColumns" :key="index" :value="index">
                    {{ column.label }}
                </option>
            </b-select>
            <div :class="buefyClass('table.mobile-sort-control', 'control')">
                <template v-if="sortMultiple && sortMultipleData!.length > 0">
                    <button
                        :class="buttonPartClass"
                        :aria-label="buefyTexts.sortDirection"
                        :disabled="!sortMultipleSelect"
                        @click="sort">
                        <b-icon
                            v-bind="getIconPartAttrs(columnIsDesc(sortMultipleSelect))"
                            :icon="sortIcon"
                            :pack="iconPack"
                            :size="sortIconSize"
                            both />
                    </button>
                    <button
                        :class="buttonPartClass"
                        :aria-label="buefyTexts.removeSort"
                        :disabled="!sortMultipleSelect"
                        @click="removePriority">
                        <b-icon icon="delete" :size="sortIconSize" both />
                    </button>
                </template>
                <button
                    v-else-if="!sortMultiple"
                    :class="buttonPartClass"
                    :aria-label="buefyTexts.sortDirection"
                    @click="sort">
                    <b-icon
                        v-show="isSameColumn(currentSortColumn, mobileSort)"
                        v-bind="getIconPartAttrs(!isAsc)"
                        :icon="sortIcon"
                        :pack="iconPack"
                        :size="sortIconSize"
                        both />
                </button>
            </div>
        </div>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { PropType } from 'vue'
import { getConfig } from '../../utils/appConfig'
import { buefyClass, getRootPartAttrs } from '../../utils/cssAdapter'
import type { CssClasses } from '../../utils/cssAdapter'
import { textsOf, tableTexts } from '../../utils/texts'
import type { BuefyTexts } from '../../utils/texts'
import BSelect from '../select/Select.vue'
import BIcon from '../icon/Icon.vue'
import { findColumn, isSameColumn } from './mockTableColumn'
import type { ITableColumn, ModifierKeys, TableColumnOrder } from './types'

export default defineComponent({
    name: 'BTableMobileSort',
    components: {
        BSelect,
        BIcon,
    },
    props: {
        currentSortColumn: Object as PropType<ITableColumn>,
        sortMultipleData: Array<TableColumnOrder>,
        isAsc: Boolean,
        columns: Array<ITableColumn>,
        placeholder: String,
        iconPack: String,
        sortIcon: {
            type: String,
            default: 'arrow-up',
        },
        sortIconSize: {
            type: String,
            default: 'is-small',
        },
        sortMultiple: {
            type: Boolean,
            default: false,
        },
    },
    emits: {
        /* eslint-disable @typescript-eslint/no-unused-vars */
        removePriority: (_column: ITableColumn) => true,
        sort: (_column: ITableColumn | null | undefined, _event: ModifierKeys) => true,
        /* eslint-enable @typescript-eslint/no-unused-vars */
    },
    data() {
        return {
            sortMultipleSelect: null as ITableColumn | null,
            mobileSort: this.currentSortColumn,
            // index in `sortableColumns`, like the options
            mobileSortIndex: this.columns
                ? this.columns
                      .filter((column) => column.sortable)
                      .findIndex((column) => isSameColumn(column, this.currentSortColumn))
                : -1,
            defaultEvent: {
                shiftKey: true,
                altKey: true,
                ctrlKey: true,
            },
        }
    },
    computed: {
        buttonPartClass(): CssClasses {
            return this.buefyClass('table.mobile-sort-button', 'button is-primary')
        },
        buefyTexts(): BuefyTexts['table'] {
            return textsOf(getConfig(this.$.appContext), 'table', tableTexts)
        },
        showPlaceholder() {
            return (
                !this.columns ||
                !this.columns.some((column) => isSameColumn(column, this.mobileSort))
            )
        },
        sortableColumns() {
            return this.columns && this.columns.filter((column) => column.sortable)
        },
        sortMultipleSelectIndex: {
            get(): number {
                return this.sortableColumns && this.sortMultipleSelect
                    ? this.sortableColumns.findIndex((column) =>
                          isSameColumn(column, this.sortMultipleSelect),
                      )
                    : -1
            },
            set(index: number) {
                // sorting again by the same column would turn the direction around
                if (index === this.sortMultipleSelectIndex) return
                this.sortMultipleSelect = this.sortableColumns![index]
                this.$emit('sort', this.sortMultipleSelect, this.defaultEvent)
            },
        },
    },
    watch: {
        mobileSort(column) {
            if (isSameColumn(this.currentSortColumn, column)) return

            this.$emit('sort', column, this.defaultEvent)
        },
        mobileSortIndex(index) {
            if (index !== -1) {
                this.mobileSort = this.sortableColumns![index]
            }
            // `index` becomes -1 if `currentSortColumn` is not in `columns`
            // never resets to null but retains `mobileSort` in that case
        },
        currentSortColumn(column) {
            // replaces `mobileSort` whether `column` is in `columns` or not
            this.mobileSort = column
            this.mobileSortIndex = this.sortableColumns
                ? this.sortableColumns.findIndex((other) => isSameColumn(other, column))
                : -1
        },
        /*
         * Shows a column that the table is sorted by, for example because of `default-sort`.
         */
        sortMultipleData: {
            handler(data: TableColumnOrder[] | undefined) {
                const chosen = this.sortMultipleSelect
                if (!data || (chosen && this.getSortingObjectOfColumn(chosen))) return
                this.showSorted(data)
            },
            deep: true,
            immediate: true,
        },
        sortableColumns(newColumns: ITableColumn[]) {
            if (this.sortMultiple) {
                this.sortMultipleSelect = findColumn(newColumns, this.sortMultipleSelect) ?? null
                if (!this.sortMultipleSelect) this.showSorted(this.sortMultipleData ?? [])
            } else {
                this.mobileSortIndex = newColumns.findIndex((column) =>
                    isSameColumn(column, this.mobileSort),
                )
            }
        },
    },
    methods: {
        buefyClass,
        getIconPartAttrs(isDesc: boolean) {
            return getRootPartAttrs(this, 'table.mobile-sort-icon', { 'is-desc': isDesc }, isDesc)
        },
        isSameColumn,
        showSorted(data: TableColumnOrder[]) {
            this.sortMultipleSelect =
                data
                    .map(({ field }) => this.sortableColumns?.find((c) => c.field === field))
                    .find(Boolean) ?? null
        },
        removePriority() {
            const removed = this.sortMultipleSelect!
            this.$emit('removePriority', removed)
            this.showSorted(this.sortMultipleData!.filter(({ field }) => field !== removed.field))
        },
        getSortingObjectOfColumn(column: ITableColumn) {
            return this.sortMultipleData!.filter((i) => i.field === column.field)[0]
        },
        columnIsDesc(column: ITableColumn | null) {
            const sortingObject = column && this.getSortingObjectOfColumn(column)
            if (sortingObject) {
                return !!(sortingObject.order && sortingObject.order === 'desc')
            }
            return true
        },
        getLabel(column: ITableColumn) {
            const sortingObject = this.getSortingObjectOfColumn(column)
            if (sortingObject) {
                return (
                    column.label + '(' + (this.sortMultipleData!.indexOf(sortingObject) + 1) + ')'
                )
            }
            return column.label
        },
        sort() {
            this.$emit(
                'sort',
                this.sortMultiple ? this.sortMultipleSelect : this.mobileSort,
                this.defaultEvent,
            )
        },
    },
})
</script>
