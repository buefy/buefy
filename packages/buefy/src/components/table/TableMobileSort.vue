<template>
    <div class="field table-mobile-sort">
        <div class="field has-addons">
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
            <div class="control">
                <template v-if="sortMultiple && sortMultipleData!.length > 0">
                    <button
                        class="button is-primary"
                        :aria-label="buefyTexts.sortDirection"
                        @click="sort">
                        <b-icon
                            :class="{ 'is-desc': columnIsDesc(sortMultipleSelect) }"
                            :icon="sortIcon"
                            :pack="iconPack"
                            :size="sortIconSize"
                            both />
                    </button>
                    <button
                        class="button is-primary"
                        :aria-label="buefyTexts.removeSort"
                        @click="removePriority">
                        <b-icon icon="delete" :size="sortIconSize" both />
                    </button>
                </template>
                <button
                    v-else-if="!sortMultiple"
                    class="button is-primary"
                    :aria-label="buefyTexts.sortDirection"
                    @click="sort">
                    <b-icon
                        v-show="isSameColumn(currentSortColumn, mobileSort)"
                        :class="{ 'is-desc': !isAsc }"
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
import { textsOf, tableTexts } from '../../utils/texts'
import type { BuefyTexts } from '../../utils/texts'
import BSelect from '../select/Select.vue'
import BIcon from '../icon/Icon.vue'
import { isSameColumn } from './mockTableColumn'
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
            sortMultipleSelectIndex: -1,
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
            ignoreSort: false,
        }
    },
    computed: {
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
    },
    watch: {
        sortMultipleSelect(column, old) {
            if (this.ignoreSort) {
                this.ignoreSort = false
            } else if (!isSameColumn(column, old)) {
                // otherwise only the list of columns has changed
                this.$emit('sort', column, this.defaultEvent)
            }
        },
        sortMultipleSelectIndex(index) {
            if (index !== -1) {
                this.sortMultipleSelect = this.sortableColumns![index]
            } else {
                this.sortMultipleSelect = null
            }
        },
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
        sortableColumns(newColumns: ITableColumn[]) {
            if (this.sortMultiple) {
                this.sortMultipleSelectIndex = newColumns.findIndex((column) =>
                    isSameColumn(column, this.sortMultipleSelect),
                )
            } else {
                this.mobileSortIndex = newColumns.findIndex((column) =>
                    isSameColumn(column, this.mobileSort),
                )
            }
        },
    },
    methods: {
        isSameColumn,
        removePriority() {
            this.$emit('removePriority', this.sortMultipleSelect!)
            // ignore the watcher to sort when we just change whats displayed in the select
            // otherwise the direction will be flipped
            // The sort event is already triggered by the emit
            this.ignoreSort = true
            // Select one of the other options when we reset one
            const remainingFields = this.sortMultipleData!.filter(
                (data) => data.field !== this.sortMultipleSelect!.field,
            ).map((data) => data.field)
            this.sortMultipleSelectIndex = this.sortableColumns!.findIndex((column) =>
                remainingFields.includes(column.field!),
            )
            // the watcher doesn't run if the choice stays the same
            this.$nextTick(() => {
                this.ignoreSort = false
            })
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
