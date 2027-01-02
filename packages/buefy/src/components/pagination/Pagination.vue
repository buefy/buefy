<template>
    <nav
        :class="buefyClass('pagination', ['pagination', rootClasses])"
        :aria-label="ariaLabel ?? ($attrs.title ? undefined : buefyTexts.label)">
        <slot
            v-if="$slots.previous"
            name="previous"
            :page="
                getPage(+modelValue - 1, {
                    disabled: !hasPrev,
                    class: 'pagination-previous',
                    'aria-label': ariaPreviousLabel,
                })
            ">
            <b-icon
                v-bind="getIconPartAttrs('previous')"
                :icon="iconPrev"
                :pack="iconPack"
                both
                aria-hidden="true" />
        </slot>
        <BPaginationButton
            v-else
            v-bind="getButtonPartAttrs('previous')"
            :disabled="!hasPrev"
            :page="getPage(+modelValue - 1)"
            :aria-label="ariaPreviousLabel ?? buefyTexts.previous">
            <b-icon
                v-bind="getIconPartAttrs('previous')"
                :icon="iconPrev"
                :pack="iconPack"
                both
                aria-hidden="true" />
        </BPaginationButton>
        <slot
            v-if="$slots.next"
            name="next"
            :page="
                getPage(+modelValue + 1, {
                    disabled: !hasNext,
                    class: 'pagination-next',
                    'aria-label': ariaNextLabel,
                })
            ">
            <b-icon
                v-bind="getIconPartAttrs('next')"
                :icon="iconNext"
                :pack="iconPack"
                both
                aria-hidden="true" />
        </slot>
        <BPaginationButton
            v-else
            v-bind="getButtonPartAttrs('next')"
            :disabled="!hasNext"
            :page="getPage(+modelValue + 1)"
            :aria-label="ariaNextLabel ?? buefyTexts.next">
            <b-icon
                v-bind="getIconPartAttrs('next')"
                :icon="iconNext"
                :pack="iconPack"
                both
                aria-hidden="true" />
        </BPaginationButton>

        <div :class="buefyClass('pagination.control', 'control pagination-input')">
            <input
                v-if="pageInput"
                :class="buefyClass('pagination.input', 'input')"
                :aria-label="buefyTexts.pageInput"
                :value="inputValue"
                @input="handleAllowableInputPageRange"
                @keypress="handleOnKeyPress"
                :size="pageCount.toString().length"
                :maxlength="pageCount.toString().length" />
        </div>

        <small :class="buefyClass('pagination.info', 'info')" v-if="simple">
            {{ buefyItemsText }}
        </small>
        <ul :class="buefyClass('pagination.list', 'pagination-list')" v-else>
            <!--First-->
            <li v-if="hasFirst">
                <slot v-if="$slots.default" :page="getPage(1)" />
                <BPaginationButton v-else :page="getPage(1)" />
            </li>
            <li v-if="hasFirstEllipsis">
                <span :class="buefyClass('pagination.ellipsis', 'pagination-ellipsis')"
                    >&hellip;</span
                >
            </li>

            <!--Pages-->
            <li v-for="page in pagesInRange" :key="page.number">
                <slot v-if="$slots.default" :page="page" />
                <BPaginationButton v-else :page="page" />
            </li>

            <!--Last-->
            <li v-if="hasLastEllipsis">
                <span :class="buefyClass('pagination.ellipsis', 'pagination-ellipsis')"
                    >&hellip;</span
                >
            </li>
            <li v-if="hasLast">
                <slot v-if="$slots.default" :page="getPage(pageCount)" />
                <BPaginationButton v-else :page="getPage(pageCount)" />
            </li>
        </ul>
    </nav>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import BPaginationButton from './PaginationButton.vue'
import type { PaginationPage } from './types'
import BIcon from '../icon/Icon.vue'
import { currentConfig, getConfig } from '../../utils/appConfig'
import { buefyClass, getRootPartAttrs } from '../../utils/cssAdapter'
import { fillText, textsOf, paginationTexts } from '../../utils/texts'
import type { BuefyTexts } from '../../utils/texts'
import debounce from '../../utils/debounce'

// Options for PaginationPage.
interface PaginationPageOptions {
    disabled?: boolean
    class?: string
    'aria-label'?: string
}

export default defineComponent({
    name: 'BPagination',
    components: {
        BIcon,
        BPaginationButton,
    },
    props: {
        total: [Number, String],
        perPage: {
            type: [Number, String],
            default: 20,
        },
        modelValue: {
            type: [Number, String],
            default: 1,
        },
        rangeBefore: {
            type: [Number, String],
            default: 1,
        },
        rangeAfter: {
            type: [Number, String],
            default: 1,
        },
        size: String,
        simple: Boolean,
        rounded: Boolean,
        order: String,
        iconPack: String,
        iconPrev: {
            type: String,
            default: () => {
                return currentConfig().defaultIconPrev
            },
        },
        iconNext: {
            type: String,
            default: () => {
                return currentConfig().defaultIconNext
            },
        },
        ariaLabel: {
            type: String,
            default: () => currentConfig().defaultPaginationAriaLabel || undefined,
        },
        ariaNextLabel: {
            type: String,
            default: () => currentConfig().defaultPaginationAriaNextLabel || undefined,
        },
        ariaPreviousLabel: {
            type: String,
            default: () => currentConfig().defaultPaginationAriaPreviousLabel || undefined,
        },
        ariaPageLabel: String,
        ariaCurrentLabel: String,
        pageInput: {
            type: Boolean,
            default: false,
        },
        pageInputPosition: String,
        debouncePageInput: [Number, String],
    },
    data() {
        return {
            inputValue: this.modelValue,
            debounceHandlePageInput: undefined as
                (((event: Event) => void) & { cancel(): void; flush(): void }) | undefined,
        }
    },
    emits: {
        /* eslint-disable @typescript-eslint/no-unused-vars */
        change: (_num: number) => true,
        'update:modelValue': (_num: number) => true,
        /* eslint-enable @typescript-eslint/no-unused-vars */
    },
    computed: {
        buefyTexts(): BuefyTexts['pagination'] {
            return textsOf(getConfig(this.$.appContext), 'pagination', paginationTexts)
        },
        /** Which items the page shows, for `simple`. */
        buefyItemsText(): string {
            return fillText(+this.perPage === 1 ? this.buefyTexts.item : this.buefyTexts.items, {
                first: this.firstItem,
                last: Math.min(+this.modelValue * +this.perPage, +this.total!),
                total: this.total ?? '',
            })
        },
        rootClasses() {
            return [
                this.order,
                this.size,
                this.pageInputPosition,
                {
                    'is-simple': this.simple,
                    'is-rounded': this.rounded,
                    'has-input': this.pageInput,
                },
            ]
        },

        beforeCurrent() {
            return parseInt(this.rangeBefore + '')
        },

        afterCurrent() {
            return parseInt(this.rangeAfter + '')
        },

        /*
         * Total page size (count).
         */
        pageCount() {
            return Math.ceil(+this.total! / +this.perPage)
        },

        /*
         * First item of the page (count).
         */
        firstItem() {
            const firstItem = +this.modelValue * +this.perPage - +this.perPage + 1
            return firstItem >= 0 ? firstItem : 0
        },

        /*
         * Check if previous button is available.
         */
        hasPrev() {
            return +this.modelValue > 1
        },

        /*
         * Check if first page button should be visible.
         */
        hasFirst() {
            return +this.modelValue >= 2 + this.beforeCurrent
        },

        /*
         * Check if first ellipsis should be visible.
         */
        hasFirstEllipsis() {
            return +this.modelValue >= this.beforeCurrent + 4
        },

        /*
         * Check if last page button should be visible.
         */
        hasLast() {
            return +this.modelValue <= this.pageCount - (1 + this.afterCurrent)
        },

        /*
         * Check if last ellipsis should be visible.
         */
        hasLastEllipsis() {
            return +this.modelValue < this.pageCount - (2 + this.afterCurrent)
        },

        /*
         * Check if next button is available.
         */
        hasNext() {
            return +this.modelValue < this.pageCount
        },

        /*
         * Get near pages, 1 before and 1 after the current.
         * Also add the click event to the array.
         */
        pagesInRange() {
            if (this.simple) return

            let left = Math.max(1, +this.modelValue - this.beforeCurrent)
            if (left - 1 === 2) {
                left-- // Do not show the ellipsis if there is only one to hide
            }
            let right = Math.min(+this.modelValue + this.afterCurrent, this.pageCount)
            if (this.pageCount - right === 2) {
                right++ // Do not show the ellipsis if there is only one to hide
            }

            const pages = []
            // `i++` changes nothing for a huge page, or `Infinity`, so the loop would never end. Both
            // can come from the address, and with `perPage` 0 no page is too high.
            for (let i = left; i <= right && i + 1 > i; i++) {
                pages.push(this.getPage(i))
            }
            return pages
        },
    },
    watch: {
        /*
         * If current page is trying to be greater than page count, set to last.
         */
        pageCount(value) {
            if (this.modelValue > value) this.last()
        },

        modelValue(value) {
            this.inputValue = value
        },

        debouncePageInput: {
            handler(value) {
                // apply a pending page change now rather than dropping it
                this.debounceHandlePageInput?.flush()
                this.debounceHandlePageInput = debounce(this.handleOnInputPageChange, value)
            },
            immediate: true,
        },
    },
    methods: {
        buefyClass,
        getButtonPartAttrs(direction: 'previous' | 'next') {
            return getRootPartAttrs(this, 'pagination.button', `pagination-${direction}`, direction)
        },
        getIconPartAttrs(direction: 'previous' | 'next') {
            return getRootPartAttrs(this, 'pagination.icon', undefined, direction)
        },
        /*
         * Previous button click listener.
         */
        prev(event?: Event) {
            this.changePage(+this.modelValue - 1, event)
        },
        /*
         * Next button click listener.
         */
        next(event?: Event) {
            this.changePage(+this.modelValue + 1, event)
        },
        /*
         * First button click listener.
         */
        first(event?: Event) {
            this.changePage(1, event)
        },
        /*
         * Last button click listener.
         */
        last(event?: Event) {
            this.changePage(this.pageCount, event)
        },

        changePage(num: number, event?: Event) {
            if (+this.modelValue === num || num < 1 || num > this.pageCount) return

            this.$emit('update:modelValue', num)
            this.$emit('change', num)

            // Set focus on element to keep tab order
            if (event && event.target) {
                this.$nextTick(() => (event.target! as HTMLElement).focus())
            }
        },

        getPage(num: number, options: PaginationPageOptions = {}): PaginationPage {
            return {
                number: num,
                isCurrent: +this.modelValue === num,
                click: (event) => this.changePage(num, event),
                input: (event, inputNum) => this.changePage(+inputNum, event),
                disabled: options.disabled || false,
                class: options.class || '',
                'aria-label':
                    options['aria-label'] || this.getAriaPageLabel(num, +this.modelValue === num),
            }
        },

        /*
         * Get text for aria-label according to page number.
         */
        getAriaPageLabel(pageNumber: number, isCurrent: boolean) {
            if (this.ariaPageLabel && (!isCurrent || !this.ariaCurrentLabel)) {
                return this.ariaPageLabel + ' ' + pageNumber + '.'
            } else if (this.ariaPageLabel && isCurrent && this.ariaCurrentLabel) {
                return this.ariaCurrentLabel + ', ' + this.ariaPageLabel + ' ' + pageNumber + '.'
            }
            return null
        },

        handleOnInputPageChange(event: Event) {
            this.getPage(+this.inputValue).input(event, this.inputValue)
        },

        handleOnInputDebounce(event: Event) {
            if (this.debouncePageInput) {
                this.debounceHandlePageInput!(event)
            } else {
                this.handleOnInputPageChange(event)
            }
        },
        handleOnKeyPress(event: KeyboardEvent) {
            // --- This is required to only allow numeric inputs for the page input - --- //
            // --- size attribute does not work with input type number. --- //
            const ASCIICode = event.which || event.keyCode

            if (ASCIICode >= 48 && ASCIICode <= 57) {
                return true
            } else {
                return event.preventDefault()
            }
        },
        handleAllowableInputPageRange(event: Event) {
            const target = event.target! as HTMLInputElement
            if (+target.value > 0 && +target.value <= this.pageCount) {
                this.handleOnInputValue(event)
            } else {
                // --- It is nessacery to set inputValue to 1 and then to '' so that the DOM- --- //
                // --- will update the input component even when Backspace is used and then-
                // --- 0 us entered. --- //
                this.inputValue = 1
                this.inputValue = ''
            }
        },
        handleOnInputValue(event: Event) {
            const inputValue = +(event.target! as HTMLInputElement).value
            this.inputValue = inputValue
            if (Number.isInteger(this.inputValue)) {
                this.handleOnInputDebounce(event)
            } else {
                // --- if NaN, then set inputValue back to current --- //
                this.inputValue = this.modelValue
            }
        },
    },
    beforeUnmount() {
        // drop a pending debounced page change (#4404)
        this.debounceHandlePageInput?.cancel()
    },
})
</script>
