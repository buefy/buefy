<template>
    <div :class="getRootClass()" v-bind="rootAttrs">
        <b-input
            v-model="newValue"
            ref="input"
            :type="type"
            :size="size"
            :loading="loading"
            :status-icon="statusIcon"
            :rounded="rounded"
            :icon="icon"
            :icon-right="newIconRight"
            :icon-right-clickable="newIconRightClickable"
            :aria-icon-right-label="showsClear ? ariaClearLabel : ariaIconRightLabel"
            :icon-pack="iconPack"
            :maxlength="maxlength"
            :autocomplete="newAutocomplete"
            :use-html5-validation="false"
            :aria-autocomplete="ariaAutocomplete"
            v-bind="comboboxAttrs"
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
                :class="
                    buefyClass(
                        'autocomplete.menu',
                        [
                            'dropdown dropdown-menu',
                            { 'is-opened-top': isOpenedTop && !appendToBody },
                        ],
                        () => ({
                            position: isOpenedTop ? 'top' : 'bottom',
                            inBody: appendToBody,
                        }),
                    )
                "
                :style="style"
                v-show="isActive && (!isEmpty || hasEmptySlot || hasHeaderSlot || hasFooterSlot)"
                ref="dropdown">
                <div
                    ref="content"
                    :class="buefyClass('autocomplete.content', 'dropdown-content', () => ({}))"
                    v-show="isActive"
                    :style="contentStyle">
                    <div
                        v-if="hasHeaderSlot && !selectableHeader"
                        :class="getEdgeClass('header', !!headerHovered)"
                        role="button"
                        tabindex="0"
                        @click="selectHeaderOrFoterByClick($event, 'header')">
                        <slot name="header" />
                    </div>
                    <div role="listbox" :id="$data._listId" v-bind="$data._listLabel">
                        <div
                            v-if="hasHeaderSlot && selectableHeader"
                            :id="$data._listId && `${$data._listId}-header`"
                            :class="getEdgeClass('header', !!headerHovered)"
                            role="option"
                            tabindex="0"
                            :aria-selected="headerHovered ? 'true' : 'false'"
                            @click="selectHeaderOrFoterByClick($event, 'header')">
                            <slot name="header" />
                        </div>
                        <div
                            v-for="(element, groupindex) in renderOnOpen &&
                            !isActive &&
                            !$data._hasRenderedOptions
                                ? []
                                : computedData"
                            :key="groupindex"
                            :role="element.group ? 'group' : undefined"
                            :aria-labelledby="
                                element.group && $data._listId
                                    ? `${$data._listId}-${groupindex}`
                                    : undefined
                            ">
                            <div
                                v-if="element.group"
                                :id="$data._listId && `${$data._listId}-${groupindex}`"
                                :class="
                                    buefyClass('autocomplete.group', 'dropdown-item', () => ({}))
                                ">
                                <slot
                                    v-if="hasGroupSlot"
                                    name="group"
                                    :group="element.group"
                                    :index="groupindex" />
                                <span
                                    v-else
                                    :class="
                                        buefyClass(
                                            'autocomplete.group-label',
                                            'has-text-weight-bold',
                                            () => ({}),
                                        )
                                    ">
                                    {{ element.group }}
                                </span>
                            </div>
                            <a
                                v-for="(option, index) in element.items"
                                :key="index"
                                :id="$data._listId && `${$data._listId}-${groupindex}-${index}`"
                                :class="
                                    buefyClass(
                                        'autocomplete.option',
                                        ['dropdown-item', { 'is-hovered': isHovered(option) }],
                                        () => ({ hovered: isHovered(option) }),
                                    )
                                "
                                role="option"
                                tabindex="0"
                                :aria-selected="isHovered(option) ? 'true' : 'false'"
                                @click.stop="setSelected(option, !keepOpen, $event)">
                                <slot v-if="hasDefaultSlot" :option="option" :index="index" />
                                <span v-else>
                                    {{ getValue(option) }}
                                </span>
                            </a>
                        </div>
                        <div
                            v-if="isEmpty && hasEmptySlot && hasFooterSlot && selectableFooter"
                            :class="
                                buefyClass(
                                    'autocomplete.empty',
                                    'dropdown-item is-disabled',
                                    () => ({}),
                                )
                            ">
                            <slot name="empty" />
                        </div>
                        <div
                            v-if="hasFooterSlot && selectableFooter"
                            ref="footer"
                            :id="$data._listId && `${$data._listId}-footer`"
                            :class="getEdgeClass('footer', !!footerHovered)"
                            role="option"
                            tabindex="0"
                            :aria-selected="footerHovered ? 'true' : 'false'"
                            @click="selectHeaderOrFoterByClick($event, 'footer')">
                            <slot name="footer" />
                        </div>
                    </div>
                    <div
                        v-if="isEmpty && hasEmptySlot && !(hasFooterSlot && selectableFooter)"
                        :class="
                            buefyClass(
                                'autocomplete.empty',
                                'dropdown-item is-disabled',
                                () => ({}),
                            )
                        ">
                        <slot name="empty" />
                    </div>
                    <div
                        v-if="hasFooterSlot && !selectableFooter"
                        ref="footer"
                        :class="getEdgeClass('footer', !!footerHovered)"
                        role="button"
                        tabindex="0"
                        @click="selectHeaderOrFoterByClick($event, 'footer')">
                        <slot name="footer" />
                    </div>
                </div>
            </div>
        </transition>
    </div>
</template>

<script lang="ts">
import { defineComponent, normalizeClass, toRaw } from 'vue'
import type { ComponentPublicInstance, CSSProperties, PropType } from 'vue'

import { currentConfig } from '../../utils/appConfig'
import { autocompleteTexts, textsOf } from '../../utils/texts'
import { createId } from '../../utils/createId'
import { buefyClass, hasCssAdapter } from '../../utils/cssAdapter'
import { getTargetInside } from '../../utils/getTargetInside'
import { trackElement } from '../../utils/knownElements'
import { getMenuLabel } from '../../utils/menuLabel'
import {
    getValueByPath,
    removeElement,
    createAbsoluteElement,
    toCssWidth,
} from '../../utils/helpers'
import {
    followTrigger,
    getBodyPosition,
    opensUpward,
    placeWithSameWidth,
    reuseStyle,
    stopFollowing,
} from '../../utils/menuPosition'
import { isEscapeTarget, losesFocus, trackOverlay } from '../../utils/openOverlays'
import { openWithFocus } from '../../utils/overlayFocus'
import { isUnmounting, markUnmounting } from '../../utils/unmountGuard'
import CompatFallthroughMixin from '../../utils/CompatFallthroughMixin'
import { localeProp, useFormElementMixin } from '../../utils/FormElementMixin'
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

type WithRefs = Pick<ComponentPublicInstance, '$' | '$refs'>

/**
 * The element that scrolls. The class comes first, because a component that extends Autocomplete can
 * have a template of its own, where this `ref` is missing or means something else.
 */
const getScrollBox = ({ $refs }: WithRefs) =>
    ($refs.dropdown as Element | undefined)?.querySelector('.dropdown-content') ??
    ($refs.content as Element | undefined)

/**
 * What the arrow keys go through, in the order of the page.
 *
 * @remarks
 * The classes come first, because such a template may have no roles. The roles are for a page where
 * the classes have other names. They come first with an adapter, because Bootstrap also has a
 * `dropdown-item` and a `dropdown-header`, which can be on other elements.
 *
 * @param withHeader - Whether the header can be selected too. The same for `withFooter`.
 */
const getOptions = (
    autocomplete: WithRefs,
    list: Element,
    withHeader = false,
    withFooter = false,
) => {
    const byRole = list.querySelectorAll<HTMLElement>('[role="option"]')
    if (hasCssAdapter(autocomplete) && byRole.length > 0) return byRole
    let selector = 'a.dropdown-item:not(.is-disabled)'
    if (withHeader) selector += ',div.dropdown-header'
    if (withFooter) selector += ',div.dropdown-footer'
    const options = list.querySelectorAll<HTMLElement>(selector)
    return options.length > 0 ? options : byRole
}

/** Shows the first item of a list that is still scrolled down. */
const scrollToFirstItem = (autocomplete: WithRefs) => {
    const list = getScrollBox(autocomplete)
    const byRole = list?.querySelector<HTMLElement>('a[role="option"]')
    const byClass = list?.querySelector<HTMLElement>('a.dropdown-item')
    const element = hasCssAdapter(autocomplete) ? (byRole ?? byClass) : (byClass ?? byRole)
    if (!list || !element) return
    // up to the header and the name of the group, if there is room for them
    list.scrollTop = 0
    scrollToItem(list, element)
}

/** The element that the list opens next to. In a Taginput that is the whole box with the tags. */
const getTrigger = ({
    $parent,
    $refs,
}: Pick<ComponentPublicInstance, '$parent' | '$refs'>): Element =>
    ($parent?.$data as TaginputData | undefined)?._isTaginput
        ? $parent!.$el
        : ($refs.input as BInputComponent).$el

/** Only these inputs may have `role="combobox"`: not a password, a number or a textarea. */
const COMBOBOX_TYPES = ['text', 'search', 'email', 'tel', 'url']

/** The text that the items are for, per Autocomplete. Not in `data()`, which is public. */
const searchedTexts = new WeakMap<object, unknown>()

/** What `followInput()` needs of an Autocomplete. */
type AutocompleteWithList = Parameters<typeof getTrigger>[0] & {
    isActive: boolean
    appendToBody: boolean
    isListInViewportVertically: boolean
    style: CSSProperties
    calcDropdownInViewportVertical: () => void
    updateAppendToBody: () => void
}

/**
 * Keeps an open list in the body at the input (#4708), and moves any open list above the input
 * once it doesn't fit below and there is more room above. Stops when the list is closed.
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
const followInput = (autocomplete: AutocompleteWithList) => {
    const list = autocomplete.$refs.dropdown as HTMLElement | undefined
    stopFollowing(list)
    if (!list || !autocomplete.isActive) return
    const place = () => autocomplete.calcDropdownInViewportVertical()
    let height = 0
    const onSizeChange = () => {
        const hasGrown = list.offsetHeight > height
        height = list.offsetHeight
        if (hasGrown && opensUpward(getTrigger(autocomplete), height)) {
            autocomplete.isListInViewportVertically = false
        }
        if (autocomplete.appendToBody) placeWithSameWidth(autocomplete)
    }
    followTrigger(getTrigger(autocomplete), list, {
        onResize: place,
        // a list that isn't in the body moves with its input
        onScroll: autocomplete.appendToBody ? place : undefined,
        onSizeChange,
    })
}

/** What `closeWithEscape()` needs of an Autocomplete. */
type AutocompleteWithEscape = Pick<ComponentPublicInstance, '$' | '$el' | '$refs' | '$watch'> & {
    isActive: boolean
    isEmpty: boolean
    hasEmptySlot: boolean
    hasHeaderSlot: boolean
    hasFooterSlot: boolean
    getElement: () => HTMLElement | undefined
}

/** An active Autocomplete without suggestions shows no list. */
const hasList = (autocomplete: AutocompleteWithEscape) =>
    !autocomplete.isEmpty ||
    autocomplete.hasEmptySlot ||
    autocomplete.hasHeaderSlot ||
    autocomplete.hasFooterSlot

/** Closes the list, unless Escape is meant for a menu that was opened later (#4709). */
const closeWithEscape = (autocomplete: AutocompleteWithEscape, event: KeyboardEvent) => {
    if (isEscapeTarget(autocomplete, event)) {
        // before closing, because the focus opens the list with `open-on-focus`
        const list = autocomplete.$refs.dropdown as Element
        if (losesFocus(list)) autocomplete.getElement()?.focus()
        autocomplete.isActive = false
    } else if (!hasList(autocomplete)) {
        // or it would open when the suggestions load
        autocomplete.isActive = false
    }
}

export default defineComponent({
    name: 'BAutocomplete',
    components: { BInput },
    // In vue/compat mode, INSTANCE_LISTENERS defaults to true and strips
    // event listeners out of $attrs, breaking the v-bind="fallthroughAttrs" forwarding below.
    compatConfig: { INSTANCE_LISTENERS: false },
    mixins: [CompatFallthroughMixin, useFormElementMixin<HTMLInputElement | HTMLTextAreaElement>()],
    props: {
        /** @deprecated Has no effect on this component. */
        locale: localeProp,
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
        ariaIconRightLabel: String,
        /** Name of the `clearable` icon for screen readers. */
        ariaClearLabel: {
            type: String,
            default: () => textsOf(currentConfig(), 'autocomplete', autocompleteTexts).clear,
        },
        appendToBody: Boolean,
        /**
         * Whether the options are left out until the list opens for the first time. The `header`,
         * `footer` and `empty` slots are always there.
         */
        renderOnOpen: {
            type: Boolean,
            default: () => currentConfig().defaultRenderOnOpen,
        },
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
            _listId: undefined as string | undefined, // Set when the list opens (#4648)
            _listLabel: {} as { 'aria-label'?: string; 'aria-labelledby'?: string },
            _hasRenderedOptions: false, // With `render-on-open`: whether to keep the options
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

        /*
         * What tells screen readers about the list. The focus stays in the input, so
         * `aria-activedescendant` names the highlighted item. Attributes of the app win (#4648).
         *
         * Without suggestions the list counts as closed, also if it shows an "empty" slot or a
         * header that can't be selected: there is nothing to reach with the arrow keys.
         */
        comboboxAttrs(): Record<string, unknown> {
            // Read `$attrs` itself: without `compat-fallthrough`, `fallthroughAttrs` stays the same
            // object, so changes in it would be missed here.
            const { role } = this.$attrs
            const attrs = this.fallthroughAttrs as Record<string, unknown>
            // The attributes below don't fit another role. Taginput sets `null`, for no role.
            const isCombobox =
                role === undefined ? COMBOBOX_TYPES.includes(this.type) : role === 'combobox'
            if (!isCombobox) return { ...attrs }

            const { _listId: listId } = this.$data
            const hasHeader = this.hasHeaderSlot && this.selectableHeader
            const hasFooter = this.hasFooterSlot && this.selectableFooter
            const isExpanded = this.isActive && (!this.isEmpty || hasHeader || hasFooter)

            // An id only works in its own tree: not from a custom element to a list in the body.
            const input = this.$refs.input as BInputComponent | undefined
            const canUseIds =
                isExpanded &&
                (!this.appendToBody ||
                    input?.$el.getRootNode() ===
                        (this.$refs.dropdown as Element | undefined)?.getRootNode())

            let active: string | undefined
            // read before `canUseIds`, which Vue can't watch
            const hasHovered = this.hovered != null
            if (hasHeader && this.headerHovered) {
                active = 'header'
            } else if (hasFooter && this.footerHovered) {
                active = 'footer'
            } else if (hasHovered && canUseIds) {
                this.computedData.some(({ items }, group) => {
                    const index = items ? items.findIndex((item) => this.isHovered(item)) : -1
                    if (index !== -1) active = `${group}-${index}`
                    return index !== -1
                })
            }
            return {
                'aria-expanded': String(isExpanded),
                'aria-controls': canUseIds ? listId : undefined,
                'aria-activedescendant':
                    canUseIds && active !== undefined ? `${listId}-${active}` : undefined,
                ...attrs,
                role: 'combobox',
            }
        },

        /** An empty input has nothing to clear, so its right icon is the one of the app. */
        showsClear(): boolean {
            return this.clearable && !!this.newValue
        },

        newIconRight() {
            if (this.showsClear) {
                return 'close-circle'
            }
            return this.iconRight
        },

        newIconRightClickable() {
            if (this.showsClear) {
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
            stopFollowing(this.$refs.dropdown as Element | undefined)
            if (active) {
                this.$data._listId ??= createId('b-list')
                this.$data._listLabel = getMenuLabel(this.getElement())
                this.isListInViewportVertically = true
                followInput(this)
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
            const list = getScrollBox(this)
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
        data() {
            // Keep first option always pre-selected
            if (this.keepFirst) {
                this.$nextTick(() => {
                    // Without another text these are the same results: the parent rendered again, or
                    // infinite scroll added some. The user may be further down in them. The text
                    // of a chosen item is no search either: the parent may only have removed that
                    // item. `data` can change before `v-model`, so the watcher itself is too early
                    // to read the text (#4710).
                    const isNewSearch =
                        this.newValue !== searchedTexts.get(this) &&
                        this.newValue !== this.getValue(this.selected)
                    if (isNewSearch) searchedTexts.set(this, this.newValue)
                    if (this.isActive) {
                        this.selectFirstOption(this.computedData)
                        if (isNewSearch) {
                            scrollToFirstItem(this)
                        }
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
        buefyClass,
        /** Also for the element around a list in the body, which has to look like the root. */
        getRootClass(inBody = false) {
            return this.buefyClass(
                'autocomplete',
                ['autocomplete control', { 'is-expanded': this.expanded }],
                () => ({ expanded: this.expanded, inBody }),
            )
        },
        getEdgeClass(edge: 'header' | 'footer', hovered: boolean) {
            return this.buefyClass(
                `autocomplete.${edge}`,
                [`dropdown-item dropdown-${edge}`, { 'is-hovered': hovered }],
                () => ({
                    hovered,
                    selectable: edge === 'header' ? this.selectableHeader : this.selectableFooter,
                }),
            )
        },
        /*
         * Listens only while the list is open (#4708), and to what the current props need, so
         * changing them after mount neither leaks nor skips listeners (#4401).
         */
        syncWindowListeners() {
            followInput(this)
        },
        /*
         * Set which option is currently hovered.
         */
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        setHovered(option: any) {
            if (option === undefined) return

            this.hovered = option
            // only one item is highlighted at a time
            if (option !== null) this.headerHovered = this.footerHovered = false
        },
        /*
         * Whether an option is the hovered one. Reading `hovered` gives a reactive
         * proxy, while options from a computed or plain array are raw objects, so
         * compare both sides raw (#4098).
         */
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        isHovered(option: any) {
            const { hovered } = this
            return hovered != null && toRaw(option) === toRaw(hovered)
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
            if (key === 'Tab') this.isActive = false
            if (key === 'Escape') closeWithEscape(this, event)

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
            const list = getScrollBox(this)!
            const footer =
                list.querySelector('div.dropdown-footer') ??
                (this.$refs.footer as Element | undefined)
            const footerHeight = this.hasFooterSlot && footer ? footer.clientHeight : 0
            if (
                list.clientHeight !== list.scrollHeight &&
                list.scrollTop + list.parentElement!.clientHeight + footerHeight >=
                    list.scrollHeight
            ) {
                // The next items belong to what the user reads now, also if the app ignored the last
                // text, for example because it is too short to search (#4710).
                searchedTexts.set(this, this.newValue)
                this.$emit('infinite-scroll')
            }
        },

        /*
         * Move a list in the body to its place. `followInput()` chooses the side.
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

                const list = getScrollBox(this)!
                const element = getOptions(
                    this,
                    list,
                    this.hasHeaderSlot && this.selectableHeader,
                    this.hasFooterSlot && this.selectableFooter,
                )[index] as HTMLElement | undefined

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
                openWithFocus(() => this.openList())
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
            if (this.showsClear) {
                // `disabled` is no prop here, and can also come from a fieldset
                // `=== true`, because webpack 5.114.5 breaks a bare `if (a?.b()) return` (webpack/webpack#24674)
                if (this.getElement()?.matches(':disabled') === true) return
                this.newValue = ''
                this.setSelected(null, false)
                // an input that already has the focus gets no focus event to open the list
                if (this.openOnFocus && this.hasFocus) {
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
                root.className = normalizeClass(this.getRootClass(true))
                this.style = reuseStyle(this.style, {
                    ...getBodyPosition(trigger, dropdownMenu, { upward: this.isOpenedTop }),
                    width: `${trigger.clientWidth}px`,
                    maxWidth: `${trigger.clientWidth}px`,
                })
            }
        },
    },
    created() {
        searchedTexts.set(this, this.newValue)
        // Options that were there once stay: they are visible while the list fades. Not a computed
        // value, which a component that extends this one could replace by accident. At once,
        // because a list can also start open.
        this.$watch(
            () => !this.renderOnOpen || this.isActive,
            (hasOptions) => {
                if (hasOptions) this.$data._hasRenderedOptions = true
            },
            { immediate: true },
        )
        trackElement(this, { kind: 'menu' }, () => this.$refs.dropdown)
        trackOverlay(
            this,
            () => this.isActive,
            () => hasList(this),
            {
                getElement: () => this.$refs.dropdown as Element | undefined,
                isPartOfPage: () => true,
                close: () => {
                    this.isActive = false
                },
                // for a focus in the list, or anywhere else
                onKeydown: (event) => {
                    const input = this.getElement()
                    // `keydown()` has already decided, also in components that override it
                    if (input && event.composedPath().includes(input)) return
                    if (event.key === 'Escape') closeWithEscape(this, event)
                },
            },
        )
        if (typeof window !== 'undefined') {
            document.addEventListener('click', this.clickedOutside)
        }
    },
    mounted() {
        // already unmounting: rendered and removed in the same flush (#4402)
        if (isUnmounting(this)) return
        if (this.checkInfiniteScroll) {
            getScrollBox(this)?.addEventListener('scroll', this.checkIfReachedTheEndOfScroll)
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
        }
        if (this.checkInfiniteScroll) {
            getScrollBox(this)?.removeEventListener('scroll', this.checkIfReachedTheEndOfScroll)
        }
        if (this.appendToBody && this.$data._bodyEl) {
            removeElement(this.$data._bodyEl)
        }
        clearTimeout(this.timeOutID)
        stopFollowing(this.$refs.dropdown as Element | undefined)
    },
})
</script>
