<template>
    <div class="autocomplete control" :class="{ 'is-expanded': expanded }" v-bind="rootAttrs">
        <b-input
            v-model="newValue"
            ref="input"
            :type="type"
            :size="size"
            :loading="loading"
            :rounded="rounded"
            :icon="icon"
            :icon-right="newIconRight"
            :icon-right-clickable="newIconRightClickable"
            :icon-pack="iconPack"
            :maxlength="maxlength"
            :autocomplete="newAutocomplete"
            :use-html5-validation="false"
            :aria-autocomplete="ariaAutocomplete"
            v-bind="fallthroughAttrs"
            :compat-fallthrough="false"
            @update:model-value="onInput"
            @focus="focused"
            @blur="onBlur"
            @keydown="keydown"
            @keydown.up="
                (event: KeyboardEvent) => {
                    if (type !== 'textarea') event.preventDefault()
                    keyArrows('up', event)
                }
            "
            @keydown.down="
                (event: KeyboardEvent) => {
                    if (type !== 'textarea') event.preventDefault()
                    keyArrows('down', event)
                }
            "
            @icon-right-click="rightIconClick"
            @icon-click="(event: MouseEvent) => $emit('icon-click', event)" />

        <transition name="fade">
            <div
                class="dropdown dropdown-menu"
                :class="{ 'is-opened-top': isOpenedTop && !appendToBody }"
                :style="style"
                v-show="isActive && (!isEmpty || hasEmptySlot || hasHeaderSlot || hasFooterSlot)"
                ref="dropdown">
                <div class="dropdown-content" v-show="isActive" :style="contentStyle">
                    <div
                        v-if="hasHeaderSlot"
                        class="dropdown-item dropdown-header"
                        role="button"
                        tabindex="0"
                        :class="{ 'is-hovered': headerHovered }"
                        @click="selectHeaderOrFoterByClick($event, 'header')">
                        <slot name="header" />
                    </div>
                    <template v-for="(element, groupindex) in computedData">
                        <div v-if="element.group" :key="groupindex + 'group'" class="dropdown-item">
                            <slot
                                v-if="hasGroupSlot"
                                name="group"
                                :group="element.group"
                                :index="groupindex" />
                            <span class="has-text-weight-bold" v-else>
                                {{ element.group }}
                            </span>
                        </div>
                        <a
                            v-for="(option, index) in element.items"
                            :key="groupindex + ':' + index"
                            class="dropdown-item"
                            role="button"
                            tabindex="0"
                            :class="{ 'is-hovered': isHovered(option) }"
                            @click.stop="setSelected(option, !keepOpen, $event)">
                            <slot v-if="hasDefaultSlot" :option="option" :index="index" />
                            <span v-else>
                                {{ getValue(option) }}
                            </span>
                        </a>
                    </template>
                    <div v-if="isEmpty && hasEmptySlot" class="dropdown-item is-disabled">
                        <slot name="empty" />
                    </div>
                    <div
                        v-if="hasFooterSlot"
                        class="dropdown-item dropdown-footer"
                        role="button"
                        tabindex="0"
                        :class="{ 'is-hovered': footerHovered }"
                        @click="selectHeaderOrFoterByClick($event, 'footer')">
                        <slot name="footer" />
                    </div>
                </div>
            </div>
        </transition>
    </div>
</template>

<script lang="ts">
import { defineComponent, toRaw } from 'vue'
import type { ComponentPublicInstance, CSSProperties, PropType } from 'vue'

import { getTargetInside } from '../../utils/getTargetInside'
import {
    getValueByPath,
    removeElement,
    createAbsoluteElement,
    toCssWidth,
} from '../../utils/helpers'
import { getBodyPosition, opensUpward } from '../../utils/menuPosition'
import { isUnmounting, markUnmounting } from '../../utils/unmountGuard'
import CompatFallthroughMixin from '../../utils/CompatFallthroughMixin'
import { useFormElementMixin } from '../../utils/FormElementMixin'
import BInput from '../input/Input.vue'

type BInputComponent = InstanceType<typeof BInput>
// `$data` interface of `Taginput` component.
// we cannot directly import `Taginput` because it depends on `Autocomplete`.
interface TaginputData {
    _isTaginput: boolean
}

interface DataItem {
    group?: string
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    items: any[]
}

/** Whether a key belongs to an input method, for example Enter to accept Japanese text. */
const isComposing = (event: KeyboardEvent) =>
    // Safari ends the composition before this event, and only leaves the old code 229
    event.isComposing || event.keyCode === 229

/** Scrolls only the list: `scrollIntoView()` would move the page too. */
const scrollToItem = (list: Element, element: HTMLElement) => {
    const visMin = list.scrollTop
    const visMax = list.scrollTop + list.clientHeight - element.clientHeight

    if (element.offsetTop < visMin) {
        list.scrollTop = element.offsetTop
    } else if (element.offsetTop >= visMax) {
        list.scrollTop = element.offsetTop - list.clientHeight + element.clientHeight
    }
}

/** The element that the list opens next to. In a Taginput that is the whole box with the tags. */
const getTrigger = ({
    $parent,
    $refs,
}: Pick<ComponentPublicInstance, '$parent' | '$refs'>): Element =>
    ($parent?.$data as TaginputData | undefined)?._isTaginput
        ? $parent!.$el
        : ($refs.input as BInputComponent).$el

/** Per open list. Not in `data()`, which is public. */
const listObservers = new WeakMap<Element, ResizeObserver>()

/** What `observeList()` needs of an Autocomplete. */
type AutocompleteWithList = Parameters<typeof getTrigger>[0] & {
    appendToBody: boolean
    isListInViewportVertically: boolean
    style: CSSProperties
    updateAppendToBody: () => void
}

/**
 * Moves an open list above the input once it doesn't fit below and there is more room above.
 *
 * @remarks
 * Only a list that grows does that, for example because its items load later or the user deletes
 * a letter. It never moves back down, and scrolling doesn't move it, or it would jump while the
 * user reads it (#4707).
 *
 * This isn't a method, because components that extend Autocomplete could override it. It observes
 * the size instead of the updates of the list: that includes images that load, and a slot with
 * another height in each update can't freeze the page, because the browser calls this at most once
 * per frame. It does so before it paints, so nobody sees the list below first.
 */
const observeList = (autocomplete: AutocompleteWithList, list: HTMLElement) => {
    // missing in jsdom, where nothing has a size
    if (typeof ResizeObserver === 'undefined') return
    let height = 0
    const observer = new ResizeObserver(() => {
        const hasGrown = list.offsetHeight > height
        height = list.offsetHeight
        if (hasGrown && opensUpward(getTrigger(autocomplete), height)) {
            autocomplete.isListInViewportVertically = false
        }
        // a list above the input has to stay next to it
        if (autocomplete.appendToBody) {
            // Another width would change the observed size again, which the browser reports as an
            // error of the page. The width is right again when the list opens the next time.
            const { width, maxWidth } = autocomplete.style
            autocomplete.updateAppendToBody()
            Object.assign(autocomplete.style, { width, maxWidth })
        }
    })
    observer.observe(list)
    listObservers.set(list, observer)
}

export default defineComponent({
    name: 'BAutocomplete',
    components: { BInput },
    // In vue/compat mode, INSTANCE_LISTENERS defaults to true and strips
    // event listeners out of $attrs, breaking the v-bind="fallthroughAttrs" forwarding below.
    compatConfig: { INSTANCE_LISTENERS: false },
    mixins: [CompatFallthroughMixin, useFormElementMixin<HTMLInputElement | HTMLTextAreaElement>()],
    props: {
        modelValue: [Number, String, null] as PropType<number | string | null>,
        data: {
            type: Array,
            default: () => [],
        },
        field: {
            type: String,
            default: 'value',
        },
        keepFirst: Boolean,
        clearOnSelect: Boolean,
        openOnFocus: Boolean,
        customFormatter: {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            type: Function as PropType<(option: any) => string>,
        },
        checkInfiniteScroll: Boolean,
        keepOpen: Boolean,
        selectOnClickOutside: Boolean,
        clearable: Boolean,
        maxHeight: [String, Number],
        dropdownPosition: {
            type: String,
            default: 'auto',
        },
        groupField: String,
        groupOptions: String,
        iconRight: String,
        iconRightClickable: Boolean,
        appendToBody: Boolean,
        type: {
            type: String,
            default: 'text',
        },
        confirmKeys: {
            type: Array,
            default: () => ['Tab', 'Enter'],
        },
        selectableHeader: Boolean,
        selectableFooter: Boolean,
        // Native options to use in HTML5 validation
        autocomplete: String,
    },
    emits: {
        /* eslint-disable @typescript-eslint/no-unused-vars, @typescript-eslint/no-explicit-any */
        active: (active: boolean) => true,
        blur: (event: Event) => true,
        // internal: used by Taginput, not part of the public API
        'click-outside': () => true,
        focus: (event?: Event) => true,
        'icon-click': (event: MouseEvent) => true,
        'icon-right-click': (event: MouseEvent) => true,
        'infinite-scroll': () => true,
        select: (selected: any, event?: Event) => true,
        'select-footer': (event: Event) => true,
        'select-header': (event: Event) => true,
        typing: (value: number | string | null | undefined) => true,
        'update:modelValue': (value: number | string) => true,
        /* eslint-enable @typescript-eslint/no-unused-vars, @typescript-eslint/no-explicit-any */
    },
    data() {
        return {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            selected: null as any,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            hovered: null as any,
            headerHovered: null as boolean | null,
            footerHovered: null as boolean | null,
            isActive: false,
            newValue: this.modelValue,
            newAutocomplete: this.autocomplete || 'off',
            ariaAutocomplete: this.keepFirst ? 'both' : 'list',
            isListInViewportVertically: true, // false opens the list upward
            hasFocus: false,
            style: {},
            _isAutocomplete: true,
            _elementRef: 'input',
            _bodyEl: undefined as Element | undefined, // Used to append to body
            timeOutID: undefined as ReturnType<typeof setTimeout> | undefined,
        }
    },
    computed: {
        computedData(): DataItem[] {
            const { groupField, groupOptions } = this
            if (groupField) {
                if (groupOptions) {
                    const newData: DataItem[] = []
                    this.data.forEach((option) => {
                        const group = getValueByPath(option, groupField)
                        const items = getValueByPath(option, groupOptions)
                        newData.push({ group, items })
                    })
                    return newData
                } else {
                    // a Map keeps the order of the data, also for groups like "2024"
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    const groups = new Map<string, any[]>()
                    this.data.forEach((option) => {
                        const group = `${getValueByPath(option, groupField)}`
                        const items = groups.get(group)
                        if (items) items.push(option)
                        else groups.set(group, [option])
                    })
                    return Array.from(groups, ([group, items]) => ({ group, items }))
                }
            }
            return [{ items: this.data }]
        },
        isEmpty() {
            if (!this.computedData) return true
            return !this.computedData.some((element) => element.items && element.items.length)
        },
        /*
         * White-listed items to not close when clicked.
         * Add input, dropdown and all children.
         */
        whiteList() {
            // access computedData to make this property reactive when data changes
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const _ = this.computedData
            const whiteList = []
            whiteList.push(
                (this.$refs.input as BInputComponent).$el.querySelector('input, textarea'),
            )
            whiteList.push(this.$refs.dropdown)
            if (this.$refs.dropdown != null) {
                const children = (this.$refs.dropdown as Element).querySelectorAll('*')
                for (const child of children) {
                    whiteList.push(child)
                }
            }
            if ((this.$parent?.$data as TaginputData)._isTaginput) {
                whiteList.push(this.$parent!.$el)
                const tagInputChildren = this.$parent!.$el.querySelectorAll('*')
                for (const tagInputChild of tagInputChildren) {
                    whiteList.push(tagInputChild)
                }
            }

            return whiteList
        },

        /*
         * Check if exists default slot
         */
        hasDefaultSlot() {
            return !!this.$slots.default
        },

        /*
         * Check if exists group slot
         */
        hasGroupSlot() {
            return !!this.$slots.group
        },

        /*
         * Check if exists "empty" slot
         */
        hasEmptySlot() {
            return !!this.$slots.empty
        },

        /*
         * Check if exists "header" slot
         */
        hasHeaderSlot() {
            return !!this.$slots.header
        },

        /*
         * Check if exists "footer" slot
         */
        hasFooterSlot() {
            return !!this.$slots.footer
        },

        /*
         * Apply dropdownPosition property
         */
        isOpenedTop() {
            return (
                this.dropdownPosition === 'top' ||
                (this.dropdownPosition === 'auto' && !this.isListInViewportVertically)
            )
        },

        newIconRight() {
            if (this.clearable && this.newValue) {
                return 'close-circle'
            }
            return this.iconRight
        },

        newIconRightClickable() {
            if (this.clearable) {
                return true
            }
            return this.iconRightClickable
        },

        contentStyle() {
            return {
                maxHeight: toCssWidth(this.maxHeight) || undefined,
            }
        },
    },
    watch: {
        /*
         * A list that opens needs its place for every `dropdownPosition`: while it was hidden it
         * had no size, and the input may have been hidden too (#4707).
         */
        isActive(active) {
            const list = this.$refs.dropdown as HTMLElement | undefined
            if (list) listObservers.get(list)?.disconnect()
            if (active) {
                this.isListInViewportVertically = true
                if (list) observeList(this, list)
                this.calcDropdownInViewportVertical()
            } else if (this.dropdownPosition === 'auto') {
                // a closed list needs no side, but components that extend this one may use the call
                this.timeOutID = setTimeout(() => {
                    this.calcDropdownInViewportVertical()
                }, 100)
            }

            this.$nextTick(() => {
                this.$emit('active', active)
            })
        },

        /*
         * When checkInfiniteScroll property changes scroll event should be removed or added
         */
        checkInfiniteScroll(checkInfiniteScroll) {
            if (!this.$refs.dropdown) return
            const list = (this.$refs.dropdown as Element).querySelector('.dropdown-content')
            if (!list) return

            if (checkInfiniteScroll === true) {
                list.addEventListener('scroll', this.checkIfReachedTheEndOfScroll)
                return
            }

            list.removeEventListener('scroll', this.checkIfReachedTheEndOfScroll)
        },

        /*
         * When updating input's value
         *   1. Emit changes
         *   2. If value isn't the same as selected, set null
         *   3. Close dropdown if value is clear or else open it
         */
        newValue(value) {
            this.$emit('update:modelValue', value)
            // Check if selected is invalid
            const currentValue = this.getValue(this.selected)
            if (currentValue !== undefined && currentValue !== null && currentValue !== value) {
                this.setSelected(null, false)
            }
            // Close dropdown if input is clear or else open it
            if (this.hasFocus && (!this.openOnFocus || value !== '')) {
                this.isActive = value !== '' && value !== undefined && value !== null
            }
        },

        /*
         * When v-model is changed:
         *   1. Update internal value.
         *   2. If it's invalid, validate again.
         */
        modelValue(value) {
            this.newValue = value
        },

        keepFirst(value) {
            this.ariaAutocomplete = value ? 'both' : 'list'
        },

        /*
         * Select first option if "keep-first
         */
        data(value?: unknown[], oldValue?: unknown[]) {
            // The same items again, or others that infinite scroll adds at the end, leave the user
            // where they are. Going back to the first one would scroll up (#4710).
            const { groupField, groupOptions } = this
            const flatten = (data: unknown[] | undefined): unknown[] =>
                groupField && groupOptions
                    ? (data ?? []).reduce<unknown[]>(
                          (items, group) => items.concat(getValueByPath(group, groupOptions) ?? []),
                          [],
                      )
                    : (data ?? [])
            const items = flatten(value)
            const oldItems = flatten(oldValue)
            const isSame = (a: unknown, b: unknown) => {
                if (toRaw(a) === toRaw(b)) return true
                // often new objects, which only their text can tell apart
                const text = this.getValue(a)
                return text != null && text === this.getValue(b)
            }
            if (
                oldItems.length > 0 &&
                (this.checkInfiniteScroll || items.length === oldItems.length) &&
                oldItems.every((item, index) => index < items.length && isSame(item, items[index]))
            ) {
                if (this.headerHovered || this.footerHovered) return
                const index = this.findHoveredIndex(oldItems)
                if (index !== -1) {
                    this.setHovered(items[index])
                    return
                }
            }

            // Keep first option always pre-selected
            if (this.keepFirst) {
                this.$nextTick(() => {
                    if (this.isActive) {
                        this.selectFirstOption(this.computedData)
                    } else {
                        this.setHovered(null)
                    }
                })
            } else {
                if (this.hovered) {
                    // reset hovered if list doesn't contain it
                    const hoveredValue = this.getValue(this.hovered)
                    const data = this.computedData
                        .map((d) => d.items || [])
                        .reduce((a, b) => [...a, ...b], [])
                    if (!data.some((d) => this.getValue(d) === hoveredValue)) {
                        this.setHovered(null)
                    }
                }
            }
        },

        /*
         * When appendToBody property changes, handle the transition properly
         */
        appendToBody(newValue, oldValue) {
            if (newValue && !oldValue) {
                // also while closed, because opening only places the list (#4707)
                if (this.$refs.dropdown && !this.$data._bodyEl) {
                    this.$data._bodyEl = createAbsoluteElement(this.$refs.dropdown as Element)
                    this.updateAppendToBody()
                }
            } else if (!newValue && oldValue) {
                // Changing from true to false - need to clean up _bodyEl
                if (this.$data._bodyEl) {
                    // move the dropdown back first, or it is removed with _bodyEl (#4413);
                    // it is the root's last child, and the body positioning no longer applies
                    const dropdown = this.$refs.dropdown as Element | undefined
                    if (dropdown) (this.$el as Element).appendChild(dropdown)
                    this.style = {}
                    removeElement(this.$data._bodyEl)
                    this.$data._bodyEl = undefined
                }
            }
            this.syncWindowListeners()
        },
        dropdownPosition() {
            this.syncWindowListeners()
        },
    },
    methods: {
        /*
         * Attach or detach the window listeners to match the current props, so
         * changing them after mount neither leaks nor skips listeners (#4401).
         * Adding is idempotent because the handler reference is stable.
         */
        syncWindowListeners() {
            if (typeof window === 'undefined') return
            if (this.dropdownPosition === 'auto') {
                window.addEventListener('resize', this.calcDropdownInViewportVertical)
            } else {
                window.removeEventListener('resize', this.calcDropdownInViewportVertical)
            }
            if (this.appendToBody) {
                window.addEventListener('scroll', this.calcDropdownInViewportVertical)
            } else {
                window.removeEventListener('scroll', this.calcDropdownInViewportVertical)
            }
        },
        /*
         * Set which option is currently hovered.
         */
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        setHovered(option: any) {
            if (option === undefined) return

            this.hovered = option
        },
        /*
         * Whether an option is the hovered one. Reading `hovered` gives a reactive
         * proxy, while options from a computed or plain array are raw objects, so
         * compare both sides raw (#4098).
         */
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        isHovered(option: any) {
            return this.hovered != null && toRaw(option) === toRaw(this.hovered)
        },

        /*
         * Set which option is currently selected, update v-model,
         * update input value and close dropdown.
         */
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        setSelected(option: any, closeDropdown = true, event?: Event) {
            if (option === undefined) return
            if (option !== null && this.getElement()?.matches(':disabled')) return
            this.selected = option
            this.$emit('select', this.selected, event)
            if (this.selected !== null) {
                if (this.clearOnSelect) {
                    this.newValue = ''
                } else {
                    this.newValue = this.getValue(this.selected)
                }
                this.setHovered(null)
            }
            closeDropdown &&
                this.$nextTick(() => {
                    this.isActive = false
                })
            this.checkValidity()
        },

        /*
         * Select first option
         */
        selectFirstOption(computedData: DataItem[]) {
            this.$nextTick(() => {
                const nonEmptyElements = computedData.filter(
                    (element) => element.items && element.items.length,
                )
                if (nonEmptyElements.length) {
                    const option = nonEmptyElements[0].items[0]
                    this.setHovered(option)
                    // the list may still be scrolled down from before (#4710)
                    const list = (this.$refs.dropdown as Element | undefined)?.querySelector(
                        '.dropdown-content',
                    )
                    const element = list?.querySelector<HTMLElement>('a.dropdown-item')
                    if (list && element) {
                        // up to the header and the name of the group, if there is room for them
                        list.scrollTop = 0
                        scrollToItem(list, element)
                    }
                } else {
                    this.setHovered(null)
                }
            })
        },

        /*
         * Find index of hovered item in data array by comparing display values
         * instead of object references. This fixes the bug with computed data
         * where proxy objects cause indexOf to fail.
         */
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        findHoveredIndex(data: any[]) {
            if (this.hovered === null || this.hovered === undefined) {
                return -1
            }

            // First try to find by object identity, ignoring reactive proxies
            const hovered = toRaw(this.hovered)
            const exactIndex = data.findIndex((item) => toRaw(item) === hovered)
            if (exactIndex !== -1) {
                return exactIndex
            }

            // Fallback to value comparison for computed data with proxy objects
            const hoveredValue = this.getValue(this.hovered)
            if (hoveredValue === null || hoveredValue === undefined) {
                return -1
            }

            return data.findIndex((item) => {
                if (item === null || item === undefined) {
                    return hoveredValue === null || hoveredValue === undefined
                }
                return this.getValue(item) === hoveredValue
            })
        },

        keydown(event: KeyboardEvent) {
            const { key } = event // cannot destructure preventDefault (https://stackoverflow.com/a/49616808/2774496)
            const wasActive = this.isActive // Tab closes the list below
            if (this.type === 'textarea') {
                if (isComposing(event)) return
                const canSelect =
                    this.isActive &&
                    this.confirmKeys.indexOf(key) >= 0 &&
                    ((this.hovered !== null && !this.isEmpty) ||
                        (this.selectableHeader && this.headerHovered) ||
                        (this.selectableFooter && this.footerHovered))
                // a new line (#4743)
                if (key === 'Enter' && (event.shiftKey || !canSelect)) return
            }
            // prevent emit submit event
            if (key === 'Enter') event.preventDefault()
            // Close dropdown on Tab & no hovered
            if (key === 'Escape' || key === 'Tab') {
                this.isActive = false
            }

            if (this.confirmKeys.indexOf(key) >= 0) {
                // If adding by comma, don't add the comma to the input
                if (key === ',') event.preventDefault()
                // `hovered` outlives the list, but the user can't see it anymore (#4710)
                if (!wasActive) return
                // Close dropdown on select by Tab
                const closeDropdown = !this.keepOpen || key === 'Tab'
                // items removed from the same array leave `hovered` behind
                if (this.hovered === null || this.isEmpty) {
                    // header and footer uses headerHovered && footerHovered. If header or footer
                    // was selected then fire event otherwise just return so a value isn't selected
                    this.checkIfHeaderOrFooterSelected(event, null, closeDropdown)
                    return
                }
                this.setSelected(this.hovered, closeDropdown, event)
            }
        },

        selectHeaderOrFoterByClick(event: MouseEvent, origin: 'header' | 'footer') {
            this.checkIfHeaderOrFooterSelected(event, { origin })
        },

        /*
         * Check if header or footer was selected.
         */
        checkIfHeaderOrFooterSelected(
            event: Event,
            triggerClick: { origin: 'header' | 'footer' } | null,
            closeDropdown = true,
        ) {
            if (
                this.selectableHeader &&
                (this.headerHovered || (triggerClick && triggerClick.origin === 'header'))
            ) {
                this.$emit('select-header', event)
                this.headerHovered = false
                if (triggerClick) this.setHovered(null)
                if (closeDropdown) this.isActive = false
            }
            if (
                this.selectableFooter &&
                (this.footerHovered || (triggerClick && triggerClick.origin === 'footer'))
            ) {
                this.$emit('select-footer', event)
                this.footerHovered = false
                if (triggerClick) this.setHovered(null)
                if (closeDropdown) this.isActive = false
            }
        },

        /*
         * Close dropdown if clicked outside.
         */
        clickedOutside(event: MouseEvent) {
            if (!this.hasFocus && !getTargetInside(event, this.whiteList)) {
                const canSelect = this.isActive && this.keepFirst && this.selectOnClickOutside
                if (canSelect && this.hovered && !this.isEmpty) {
                    this.setSelected(this.hovered, true)
                } else {
                    this.isActive = false
                    this.$emit('click-outside')
                }
            }
        },

        /*
         * Return display text for the input.
         * If object, get value from path, or else just the value.
         */
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        getValue(option: any) {
            if (option === null) return

            if (typeof this.customFormatter !== 'undefined') {
                return this.customFormatter(option)
            }
            return typeof option === 'object' ? getValueByPath(option, this.field) : option
        },

        /*
         * Check if the scroll list inside the dropdown
         * reached it's end.
         */
        checkIfReachedTheEndOfScroll() {
            const list = (this.$refs.dropdown as Element).querySelector('.dropdown-content')!
            const footerHeight = this.hasFooterSlot
                ? list.querySelectorAll('div.dropdown-footer')[0].clientHeight
                : 0
            if (
                list.clientHeight !== list.scrollHeight &&
                list.scrollTop + list.parentElement!.clientHeight + footerHeight >=
                    list.scrollHeight
            ) {
                this.$emit('infinite-scroll')
            }
        },

        /*
         * Move a list in the body to its place. `observeList()` chooses the side.
         */
        async calcDropdownInViewportVertical() {
            await this.$nextTick()
            /*
             * this.$refs.dropdown may be undefined
             * when Autocomplete is conditional rendered
             */
            if (this.$refs.dropdown == null) return
            // This may run without a DOM (SSR, or a torn-down test environment).
            // Only `typeof` can guard an undeclared global.
            if (typeof window === 'undefined') return

            if (this.appendToBody) {
                this.updateAppendToBody()
            }
        },

        /*
         * Arrows keys listener.
         * If dropdown is active, set hovered option, or else just open.
         *
         * In a textarea they move the cursor if there is no item to go to. Typing opens the list
         * too (#4743).
         */
        keyArrows(direction: 'down' | 'up', event?: KeyboardEvent) {
            const sum = direction === 'down' ? 1 : -1
            if (event && this.type === 'textarea') {
                const canMove =
                    !this.isEmpty ||
                    (this.hasHeaderSlot && this.selectableHeader) ||
                    (this.hasFooterSlot && this.selectableFooter)
                if (!this.isActive || !canMove || isComposing(event)) return
                event.preventDefault()
            }
            if (this.isActive) {
                const data = this.computedData
                    .map((d) => d.items || [])
                    .reduce((a, b) => [...a, ...b], [])
                if (this.hasHeaderSlot && this.selectableHeader) {
                    data.unshift(undefined)
                }
                if (this.hasFooterSlot && this.selectableFooter) {
                    data.push(undefined)
                }

                let index
                if (this.headerHovered) {
                    index = 0 + sum
                } else if (this.footerHovered) {
                    index = data.length - 1 + sum
                } else {
                    index = this.findHoveredIndex(data) + sum
                }

                index = index > data.length - 1 ? data.length - 1 : index
                index = index < 0 ? 0 : index

                this.footerHovered = false
                this.headerHovered = false
                this.setHovered(data[index] !== undefined ? data[index] : null)
                if (this.hasFooterSlot && this.selectableFooter && index === data.length - 1) {
                    this.footerHovered = true
                }
                if (this.hasHeaderSlot && this.selectableHeader && index === 0) {
                    this.headerHovered = true
                }

                const list = (this.$refs.dropdown as Element).querySelector('.dropdown-content')!
                let querySelectorText = 'a.dropdown-item:not(.is-disabled)'
                if (this.hasHeaderSlot && this.selectableHeader) {
                    querySelectorText += ',div.dropdown-header'
                }
                if (this.hasFooterSlot && this.selectableFooter) {
                    querySelectorText += ',div.dropdown-footer'
                }
                const element = list.querySelectorAll(querySelectorText)[
                    index
                ] as HTMLElement | null

                if (!element) return

                scrollToItem(list, element)
            } else {
                this.isActive = true
            }
        },

        /*
         * Focus listener.
         * If value is the same as selected, select all text.
         */
        focused(event?: Event) {
            if (this.getValue(this.selected) === this.newValue) {
                this.$el.querySelector('input, textarea').select()
            }
            if (this.openOnFocus) {
                this.openList()
            }
            this.hasFocus = true
            this.$emit('focus', event)
        },

        /*
         * Open the list for open-on-focus.
         */
        openList() {
            this.isActive = true
            if (this.keepFirst) {
                // If open on focus, update the hovered
                this.selectFirstOption(this.computedData)
            }
        },

        /*
         * Blur listener.
         */
        onBlur(event: Event) {
            this.hasFocus = false
            this.$emit('blur', event)
        },
        onInput() {
            const currentValue = this.getValue(this.selected)
            if (
                currentValue !== undefined &&
                currentValue !== null &&
                currentValue === this.newValue
            ) {
                return
            }
            this.$emit('typing', this.newValue)
            this.checkValidity()
        },
        rightIconClick(event: MouseEvent) {
            if (this.clearable) {
                this.newValue = ''
                this.setSelected(null, false)
                // an input that already has the focus gets no focus event to open the list
                if (this.openOnFocus && this.hasFocus && !this.getElement()?.matches(':disabled')) {
                    this.openList()
                }
            } else {
                this.$emit('icon-right-click', event)
            }
        },
        checkValidity() {
            if (this.useHtml5Validation) {
                this.$nextTick(() => {
                    this.checkHtml5Validity()
                })
            }
        },
        updateAppendToBody() {
            const dropdownMenu = this.$refs.dropdown as Element
            const trigger = getTrigger(this)
            if (dropdownMenu && trigger) {
                // Ensure _bodyEl exists before trying to update it
                if (!this.$data._bodyEl) {
                    this.$data._bodyEl = createAbsoluteElement(dropdownMenu)
                }
                // update wrapper dropdown
                const root = this.$data._bodyEl!
                root.className = ''
                root.classList.add('autocomplete')
                root.classList.add('control')
                if (this.expanded) {
                    root.classList.add('is-expanded')
                }
                this.style = {
                    ...getBodyPosition(trigger, dropdownMenu, { upward: this.isOpenedTop }),
                    width: `${trigger.clientWidth}px`,
                    maxWidth: `${trigger.clientWidth}px`,
                }
            }
        },
    },
    created() {
        if (typeof window !== 'undefined') {
            document.addEventListener('click', this.clickedOutside)
            this.syncWindowListeners()
        }
    },
    mounted() {
        // already unmounting: rendered and removed in the same flush (#4402)
        if (isUnmounting(this)) return
        if (
            this.checkInfiniteScroll &&
            this.$refs.dropdown &&
            (this.$refs.dropdown as Element).querySelector('.dropdown-content')
        ) {
            const list = (this.$refs.dropdown as Element).querySelector('.dropdown-content')!
            list.addEventListener('scroll', this.checkIfReachedTheEndOfScroll)
        }
        if (this.appendToBody) {
            this.$data._bodyEl = createAbsoluteElement(this.$refs.dropdown as Element)
            this.updateAppendToBody()
        }
    },
    updated() {
        // `disabled` is no prop here, so it can't be watched. It can also come from a fieldset.
        if (!this.isActive || !this.getElement()?.matches(':disabled')) return
        // later, or `active` with `false` comes before the `true` of a list that just opened
        this.$nextTick(() => {
            this.isActive = false
        })
    },
    deactivated() {
        // the page is hidden by <keep-alive>, but not a list in the body
        this.isActive = false
        // not every browser fires blur for an input that leaves the page
        this.hasFocus = false
    },
    beforeUnmount() {
        markUnmounting(this)
        if (typeof window !== 'undefined') {
            document.removeEventListener('click', this.clickedOutside)
            // always remove: the props may have changed since the listeners were added
            window.removeEventListener('resize', this.calcDropdownInViewportVertical)
            window.removeEventListener('scroll', this.calcDropdownInViewportVertical)
        }
        if (
            this.checkInfiniteScroll &&
            this.$refs.dropdown &&
            (this.$refs.dropdown as Element).querySelector('.dropdown-content')
        ) {
            const list = (this.$refs.dropdown as Element).querySelector('.dropdown-content')!
            list.removeEventListener('scroll', this.checkIfReachedTheEndOfScroll)
        }
        if (this.appendToBody && this.$data._bodyEl) {
            removeElement(this.$data._bodyEl)
        }
        clearTimeout(this.timeOutID)
        listObservers.get(this.$refs.dropdown as Element)?.disconnect()
    },
})
</script>
