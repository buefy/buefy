<template>
    <div
        :class="rootPartClass"
        ref="dropdown"
        :aria-label="namesMenu ? undefined : ariaLabel"
        @mouseleave="onHoverEnd">
        <div
            v-if="!inline"
            :tabindex="disabled ? undefined : triggerTabindex"
            ref="trigger"
            :class="triggerPartClass"
            @click="onClick"
            @keydown.capture="onTriggerKeydown"
            @keydown="onTriggerArrow"
            @contextmenu.prevent="onContextMenu"
            @mouseenter="onHover"
            @focus.capture="onFocus"
            @touchstart="onTouchStart"
            @touchmove="onTouchMove"
            @touchend="onTouchEnd"
            :aria-haspopup="popupRole">
            <slot name="trigger" :active="isActive" />
        </div>

        <transition :name="animation">
            <div
                v-if="isMobileModal"
                v-show="isActive"
                :class="backgroundPartClass"
                :aria-hidden="!isActive" />
        </transition>
        <transition :name="animation">
            <div
                v-show="isOpen || inline"
                ref="dropdownMenu"
                :class="menuPartClass"
                :style="style"
                :aria-hidden="!(isOpen || inline)"
                v-trap-focus="trapsFocus"
                @mouseleave="onHoverEnd"
                @focusin="onMenuFocusin"
                @keydown="onMenuKeydown">
                <div
                    :class="contentPartClass"
                    :role="ariaRole"
                    :aria-modal="(!inline && ariaRole === 'dialog') || undefined"
                    :aria-multiselectable="isMultiselectable || undefined"
                    v-bind="menuLabel"
                    :style="contentStyle">
                    <slot
                        :name="
                            renderOnOpen && !inline && !isOpen && !$data._hasRenderedContent
                                ? ''
                                : 'default'
                        " />
                </div>
            </div>
        </transition>
    </div>
</template>

<script lang="ts">
import { defineComponent, markRaw, normalizeClass } from 'vue'
import type { PropType } from 'vue'

import trapFocus from '../../directives/trapFocus'
import { currentConfig } from '../../utils/appConfig'
import { buefyClass } from '../../utils/cssAdapter'
import {
    removeElement,
    createAbsoluteElement,
    isCustomElement,
    toCssWidth,
} from '../../utils/helpers'
import { trackElement } from '../../utils/knownElements'
import { getMenuLabel } from '../../utils/menuLabel'
import type { MenuLabel } from '../../utils/menuLabel'
import { getFocusTarget, setMenuTrigger } from '../../utils/menuTriggers'
import { lockScroll, unlockScroll } from '../../utils/scrollLock'
import {
    forgetClosedOrigin,
    forgetContextOrigin,
    getClosedOrigin,
    getContextOrigin,
    getReturnTarget,
    returnFocus,
    setContextOrigin,
} from '../../utils/returnFocus'
import { getTargetInside } from '../../utils/getTargetInside'
import { isMenuKey, watchKeyPress } from '../../utils/keyPress'
import type { KeyPress } from '../../utils/keyPress'
import { isComposing, isEscapeTarget, trackOverlay } from '../../utils/openOverlays'
import { isFocusReturning, openWithFocus } from '../../utils/overlayFocus'
import {
    addTypedCharacter,
    findTypedItem,
    getFieldBeforeItem,
    getFirstField,
    getItemAfterField,
    getItemForKey,
    getMenuItems,
    getSelectedItem,
    isFocusFromKey,
    isSearchField,
    isTypedCharacter,
    isTypingName,
    unwatchFocusedItem,
    watchFocusedItem,
    watchTab,
} from '../../utils/menuKeys'
import type { MenuEdge, TypedText } from '../../utils/menuKeys'
import {
    followTrigger,
    getBodyPosition,
    opensUpward,
    placeWithSameWidth,
    reuseStyle,
    stopFollowing,
} from '../../utils/menuPosition'

/** The roles that `aria-haspopup` can announce. A list isn't one of them. */
const POPUP_ROLES = ['menu', 'listbox', 'dialog'] as const

const DEFAULT_CLOSE_OPTIONS = ['escape', 'outside']

export const DROPDOWN_TRIGGERS = ['click', 'contextmenu', 'focus', 'hover'] as const

export type DropdownTrigger = (typeof DROPDOWN_TRIGGERS)[number]

export const DROPDOWN_INJECTION_KEY = Symbol('bdropdown')

// TODO: `ItemValueType` is ideally a type parameter of `BDropdown`,
// but I do not know how to do it with the Options API.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ItemValueType = any

/**
 * In these, the arrow keys move the cursor or change the value. An app can also have built an
 * autocomplete with a text field, where they mark an item while the user goes on typing.
 */
const USES_ARROWS =
    ':read-write, select, textarea, [role="combobox"], input[type="range"], input[type="radio"]'

export default defineComponent({
    name: 'BDropdown',
    directives: {
        trapFocus,
    },
    provide() {
        return {
            [DROPDOWN_INJECTION_KEY]: this,
            // the label of a field around it isn't for the controls inside
            BLabelScope: this as unknown,
        }
    },
    props: {
        modelValue: {
            type: [String, Number, Boolean, Object, Array, Function] as PropType<
                ItemValueType | ItemValueType[]
            >,
            default: null,
        },
        disabled: Boolean,
        inline: Boolean,
        scrollable: Boolean,
        maxHeight: {
            type: [String, Number],
            default: 200,
        },
        position: {
            type: String,
            validator(value) {
                return (
                    [
                        'is-top-right',
                        'is-top-left',
                        'is-bottom-left',
                        'is-bottom-right',
                        'is-auto-right',
                        'is-auto-left',
                    ].indexOf(value as string) > -1
                )
            },
        },
        triggers: {
            type: Array<DropdownTrigger>,
            default: () => ['click'],
        },
        mobileModal: {
            type: Boolean,
            default: () => {
                return currentConfig().defaultDropdownMobileModal
            },
        },
        ariaRole: {
            type: String,
            validator(value) {
                return ['menu', 'list', 'dialog', 'listbox'].indexOf(value as string) > -1
            },
            default: null,
        },
        /** Names the menu. Without a role, it can't have a name, and this stays on the root. */
        ariaLabel: String,
        /**
         * Whether the items, the trigger and a listbox get what fits the `aria-role` of the menu. An
         * `aria-role` or `role` on an item wins.
         */
        automaticRoles: {
            type: Boolean,
            default: () => {
                return currentConfig().defaultDropdownAutomaticRoles
            },
        },
        animation: {
            type: String,
            default: 'fade',
        },
        multiple: Boolean,
        trapFocus: {
            type: Boolean,
            default: () => {
                return currentConfig().defaultTrapFocus
            },
        },
        closeOnClick: {
            type: Boolean,
            default: true,
        },
        canClose: {
            type: [Array, Boolean],
            default: true,
        },
        expanded: Boolean,
        appendToBody: Boolean,
        appendToBodyCopyParent: Boolean,
        triggerTabindex: {
            type: Number,
            default: 0,
        },
        /**
         * Whether keys move the focus from item to item, and into the menu when they open it. Turn it
         * off if the app does this itself. Has no effect with the role `dialog`.
         */
        keyboardNavigation: {
            type: Boolean,
            default: () => {
                return currentConfig().defaultDropdownKeyboardNavigation
            },
        },
        /**
         * Whether the content of the menu is left out until the menu opens for the first time. After
         * that, it stays, as without this prop. An inline menu always has its content.
         */
        renderOnOpen: {
            type: Boolean,
            default: () => {
                return currentConfig().defaultRenderOnOpen
            },
        },
    },
    emits: {
        /* eslint-disable @typescript-eslint/no-unused-vars */
        'active-change': (_isActive: boolean) => true,
        change: (_selected: ItemValueType | ItemValueType[]) => true,
        'update:modelValue': (_value: ItemValueType | ItemValueType[]) => true,
        /* eslint-enable @typescript-eslint/no-unused-vars */
    },
    data() {
        return {
            selected: this.modelValue,
            style: {},
            isActive: false,
            isHoverable: false,
            maybeTap: false,
            isTouchEnabled: false, // Opened by a tap or a key, so hovering does nothing
            opensUpward: false, // Side chosen by an automatic position
            _hasRenderedContent: false, // With `render-on-open`: whether to keep the content
            _bodyEl: undefined as Element | undefined, // Used to append to body
            _dialogLabel: {} as MenuLabel, // Name of a dialog or listbox, from its trigger
            _isUnmounting: false, // Set in beforeUnmount, which can run before mounted
            // Unused since #4708, but 3.x can't remove it from the published types
            _menuObserver: undefined as ResizeObserver | undefined,
            _press: undefined as KeyPress | undefined,
            _typed: undefined as TypedText | undefined, // To find an item by its first letters
            _hasClippedTouch: false, // Whether this instance added is-clipped-touch (#4403)
            timeOutID: undefined as ReturnType<typeof setTimeout> | undefined,
            timeOutID2: undefined as ReturnType<typeof setTimeout> | undefined,
        }
    },
    computed: {
        rootPartClass(): unknown {
            return this.getDropdownPartClass(['dropdown dropdown-menu-animation', this.rootClasses])
        },
        triggerPartClass(): unknown {
            return this.buefyClass('dropdown.trigger', 'dropdown-trigger', () => ({
                active: this.isActive,
                disabled: this.disabled,
            }))
        },
        backgroundPartClass(): unknown {
            return this.buefyClass('dropdown.background', 'background', () => ({
                active: this.isActive,
            }))
        },
        menuPartClass(): unknown {
            return this.buefyClass('dropdown.menu', 'dropdown-menu', () => ({
                active: this.isOpen || this.inline,
                inline: this.inline,
                expanded: this.expanded,
                mobileModal: this.isMobileModal,
                position: this.actualPosition,
                inBody: this.isInBody,
            }))
        },
        contentPartClass(): unknown {
            return this.buefyClass('dropdown.content', 'dropdown-content', () => ({
                scrollable: this.scrollable,
            }))
        },
        // an inline menu is a part of the page
        isInBody() {
            return this.appendToBody && !this.inline
        },
        /** Tab has to be able to leave an inline menu, which nothing closes. */
        trapsFocus() {
            return this.trapFocus && !this.inline
        },
        /** The content of a dialog, such as a form, has its own keys. */
        hasMenuKeys() {
            return this.keyboardNavigation && !this.disabled && this.ariaRole !== 'dialog'
        },
        /** Whether people choose a value here. Without `v-model`, the items are actions. */
        hasModel(): boolean {
            if (this.multiple || this.modelValue !== null) return true
            // nothing is chosen yet
            const props = this.$.vnode.props ?? {}
            return 'modelValue' in props || 'model-value' in props
        },
        popupRole() {
            const role = POPUP_ROLES.find((popupRole) => popupRole === this.ariaRole)
            return (this.automaticRoles && role) || 'true'
        },
        isMultiselectable() {
            return this.automaticRoles && this.multiple && this.ariaRole === 'listbox'
        },
        namesMenu() {
            return this.automaticRoles && !!this.ariaRole
        },
        menuLabel(): MenuLabel {
            const label = this.namesMenu ? this.ariaLabel : undefined
            return label ? { 'aria-label': label } : this.$data._dialogLabel
        },
        rootClasses() {
            return [
                this.actualPosition,
                {
                    'is-disabled': this.disabled,
                    'is-hoverable': this.hoverable,
                    'is-inline': this.inline,
                    'is-active': this.isActive || this.inline,
                    'is-mobile-modal': this.isMobileModal,
                    'is-expanded': this.expanded,
                    'is-touch-enabled': this.isTouchEnabled,
                } as Record<string, boolean | undefined>,
            ]
        },
        isAutoPosition() {
            return this.position === 'is-auto-right' || this.position === 'is-auto-left'
        },
        /*
         * `position` with an automatic side replaced by the chosen one
         */
        actualPosition() {
            if (!this.isAutoPosition) return this.position
            return this.position!.replace('auto', this.opensUpward ? 'top' : 'bottom')
        },
        isOpen() {
            return !this.inline && !this.disabled && (this.isActive || this.isHoverable)
        },
        isMobileModal() {
            return this.mobileModal && !this.inline
        },
        cancelOptions() {
            return typeof this.canClose === 'boolean'
                ? this.canClose
                    ? DEFAULT_CLOSE_OPTIONS
                    : []
                : (this.canClose ?? []) // apps can pass null, which Vue accepts for every prop
        },
        contentStyle() {
            return {
                maxHeight: this.scrollable ? (toCssWidth(this.maxHeight) ?? undefined) : undefined,
                overflow: this.scrollable ? 'auto' : undefined,
            }
        },
        hoverable() {
            return this.triggers.indexOf('hover') >= 0
        },
    },
    watch: {
        /*
         * When v-model is changed set the new selected item.
         */
        modelValue(value) {
            this.selected = value
        },

        /*
         * Emit event when isActive value is changed.
         *
         * Also resets `isTouchEnabled` when it turns inactive.
         */
        isActive(value) {
            this.$emit('active-change', value)
            if (!value) {
                // delays to reset the touch enabled flag until the dropdown
                // menu disappears to avoid glitches
                // also takes care of chattering, e.g., repeated quick taps,
                // otherwise the flag may become inconsistent with the actual
                // state of the dropdown menu
                this.timeOutID = setTimeout(() => {
                    if (!this.isActive) {
                        this.isTouchEnabled = false
                    }
                }, 250)
            }
            this.handleScroll()
            if (this.appendToBody) {
                this.$nextTick(() => {
                    this.updateAppendToBody()
                })
            }
        },

        isHoverable(value) {
            if (this.hoverable) {
                this.$emit('active-change', value)
            }
            if (this.appendToBody) this.$nextTick(() => this.updateAppendToBody())
        },

        // `isOpen` only hides the menu, which would leave the background and the scroll lock of a
        // phone, and show the menu again later
        disabled(value) {
            if (!value) return
            clearTimeout(this.timeOutID2)
            this.isHoverable = false
            // the menu that a tap or a key was about to open
            if (!this.isActive) this.isTouchEnabled = false
            if (!this.inline) this.isActive = false
        },

        // An inline menu is always visible, and nothing closes it. An open one would keep the scroll
        // lock of a phone, and be open again when `inline` is turned off.
        inline(value) {
            if (!value) return
            clearTimeout(this.timeOutID2)
            this.isHoverable = false
            this.isActive = false
        },

        isMobileModal() {
            this.handleScroll()
        },

        isInBody: {
            handler(value) {
                value ? this.moveToBody() : this.moveFromBody()
                this.startAutoPosition()
            },
            flush: 'post',
        },

        isOpen(value) {
            this.stopAutoPosition()
            this.$data._typed = undefined
            if (value) {
                const trigger = this.$refs.trigger as HTMLElement | undefined
                forgetClosedOrigin(trigger)
                // the calendar of a Datepicker, for example, needs a name itself
                const needsName =
                    this.ariaRole === 'dialog' ||
                    (this.automaticRoles && this.ariaRole === 'listbox')
                this.$data._dialogLabel =
                    trigger && needsName ? getMenuLabel(getFocusTarget(trigger)) : {}
                const edge = this.$data._press?.focusOnOpen
                this.$nextTick(() => {
                    this.startAutoPosition()
                    // once the menu is in its place, or the page would scroll to the old one
                    if (edge) this.$nextTick(() => this.focusOpenedMenu(edge))
                })
            } else forgetContextOrigin(this.$refs.trigger as Element | undefined)
        },
    },
    methods: {
        buefyClass,
        /** Also for the element around a menu in the body, which has to look like the root. */
        getDropdownPartClass(classes: unknown, inBody = false) {
            return this.buefyClass('dropdown', classes, () => ({
                active: this.isOpen || this.inline,
                disabled: this.disabled,
                expanded: this.expanded,
                hoverable: this.hoverable,
                touchEnabled: this.isTouchEnabled,
                inline: this.inline,
                mobileModal: this.isMobileModal,
                position: this.actualPosition,
                inBody,
            }))
        },
        moveToBody() {
            // Unmounted in the same flush that rendered it, Vue runs mounted() after
            // beforeUnmount(); creating _bodyEl then would leak it into the body
            if (this.$data._isUnmounting) return
            // a prop that changes in that flush runs both mounted() and the watcher
            if (this.$data._bodyEl) return
            this.$data._bodyEl = createAbsoluteElement(this.$refs.dropdownMenu as Element)
            this.updateAppendToBody()
        },
        moveFromBody() {
            if (!this.$data._bodyEl) return
            // back first, or it is removed too
            ;(this.$refs.dropdown as Element).appendChild(this.$refs.dropdownMenu as Element)
            removeElement(this.$data._bodyEl)
            this.$data._bodyEl = undefined
            this.style = {}
        },
        handleScroll() {
            if (typeof window === 'undefined') return

            if (this.isMobileModal && this.isActive) {
                if (this.$data._hasClippedTouch) return
                lockScroll('clip-touch')
                this.$data._hasClippedTouch = true
            } else {
                this.releaseClippedTouch()
            }
        },
        /*
         * Release is-clipped-touch only if this instance holds it. The lock is
         * shared, so another open dropdown keeps the page locked (#4407).
         */
        releaseClippedTouch() {
            if (!this.$data._hasClippedTouch) return
            this.$data._hasClippedTouch = false
            unlockScroll('clip-touch')
        },

        /*
         * Click listener from DropdownItem.
         *   1. Set new selected item.
         *   2. Emit input event to update the user v-model.
         *   3. Close the dropdown.
         */
        selectItem(value: ItemValueType) {
            if (this.multiple) {
                if (this.selected) {
                    const selected = this.selected as ItemValueType[]
                    if (selected.indexOf(value) === -1) {
                        // Add value
                        this.selected = [...selected, value]
                    } else {
                        // Remove value
                        this.selected = selected.filter((val) => val !== value)
                    }
                } else {
                    this.selected = [value]
                }
                this.$emit('change', this.selected)
            } else {
                if (this.selected !== value) {
                    this.selected = value
                    this.$emit('change', this.selected)
                }
            }
            this.$emit('update:modelValue', this.selected)
            if (!this.multiple) {
                this.isActive = !this.closeOnClick
                if (this.hoverable && this.closeOnClick) {
                    this.isHoverable = false
                }
            }
        },

        /*
         * White-listed items to not close when clicked.
         */
        isInWhiteList(el: EventTarget | null) {
            if (el === this.$refs.dropdownMenu) return true
            if (el === this.$refs.trigger) return true
            // All chidren from dropdown
            if (this.$refs.dropdownMenu != null) {
                const children = (this.$refs.dropdownMenu as Element).querySelectorAll('*')
                for (const child of children) {
                    if (el === child) {
                        return true
                    }
                }
            }
            // All children from trigger
            if (this.$refs.trigger != null) {
                const children = (this.$refs.trigger as Element).querySelectorAll('*')
                for (const child of children) {
                    if (el === child) {
                        return true
                    }
                }
            }
            return false
        },

        /*
         * Close dropdown if clicked outside.
         */
        clickedOutside(event: Event) {
            // Each dropdown of the page gets every click, and looking for its target takes long
            if (!this.isActive) return
            if (this.cancelOptions.indexOf('outside') < 0) return
            if (this.inline) return

            const elements = [this.$refs.dropdownMenu, this.$refs.trigger] as Element[]
            // isInWhiteList() decides, because apps can override it
            const target =
                getTargetInside(event, elements) ??
                (isCustomElement(this) ? event.composedPath()[0] : event.target)
            if (!this.isInWhiteList(target)) this.isActive = false
        },

        /*
         * Keypress event that is bound to the document. Of the open menus and overlays, only the
         * one that was opened last closes with Escape (#4709).
         */
        keyPress(event: { key?: KeyboardEvent['key'] }) {
            const { key } = event
            if (!this.isOpen || (key !== 'Escape' && key !== 'Esc')) return
            if (this.cancelOptions.indexOf('escape') < 0) return
            if (!isEscapeTarget(this, event)) return
            returnFocus(this)
            this.isHoverable = false
            this.isActive = false
        },

        onClick(event?: MouseEvent) {
            // Hover precedes, but the keyboard can't hover. `detail` counts the clicks of a pointer,
            // so it is 0 for a click that comes from a key.
            if (this.hoverable) {
                if (event?.detail !== 0) return
                if (this.$data._press) this.$data._press.isClick = true
                else this.toggleWithKeyboard()
                return
            }
            if (this.triggers.indexOf('click') < 0) return
            this.toggle()
        },
        /*
         * Enter or Space on the trigger itself; a button inside it clicks on its own.
         *
         * It captures, to know of a press before the app handles it.
         */
        onTriggerKeydown(event: KeyboardEvent) {
            const canOpenContextMenu = this.triggers.indexOf('contextmenu') >= 0
            if (isMenuKey(event) && canOpenContextMenu && this.hasMenuKeys) this.startPress(event)
            if (event.key !== 'Enter' && event.key !== ' ') return
            const canOpen = this.hoverable || this.triggers.indexOf('click') >= 0
            const needsPress = this.hoverable || (canOpen && this.hasMenuKeys)
            if (needsPress && !event.repeat && !isComposing(event)) {
                // an app can open the menu while the user types
                const isTyping = (event.target as Element).matches(':read-write')
                this.startPress(event, isTyping ? undefined : 'first')
            }
            if (event.target !== event.currentTarget) return
            if (!canOpen) return
            // Space would scroll the page
            event.preventDefault()
            if (event.repeat) return
            if (this.hoverable && this.$data._press) this.$data._press.isClick = true
            else this.onClick()
        },
        /** Doesn't capture, so that a control in the trigger can use the arrow keys itself. */
        onTriggerArrow(event: KeyboardEvent) {
            if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
            if (!this.hasMenuKeys || event.defaultPrevented || isComposing(event)) return
            if (event.ctrlKey || event.altKey || event.metaKey) return
            if ((event.target as Element).matches(USES_ARROWS)) return
            const edge = event.key === 'ArrowDown' ? 'first' : 'last'
            const isClickable = this.triggers.indexOf('click') >= 0
            if (this.isOpen) {
                if (!this.focusItem(edge)) return
            } else if (!this.hoverable && !isClickable) return
            else if (!event.repeat) {
                this.startPress(event, edge)
                this.hoverable ? this.toggleWithKeyboard() : this.toggle()
            }
            // it would scroll the page
            event.preventDefault()
        },
        /** Remembers the key, because the menu can open at any time until it is released. */
        startPress(event: KeyboardEvent, focusOnOpen?: MenuEdge) {
            this.$data._press?.cancel()
            const press = watchKeyPress(event, {
                focusOnOpen,
                isOpen: () => this.isOpen,
                toggle: () => this.toggleWithKeyboard(),
                onEnd: () => {
                    if (this.$data._press === press) this.$data._press = undefined
                },
            })
            this.$data._press = markRaw(press)
        },
        /**
         * For a menu with the hover trigger. As after a tap, a pointer that passes by doesn't close
         * the menu.
         */
        toggleWithKeyboard() {
            if (this.disabled) return
            if (this.isOpen) {
                this.isHoverable = false
                this.isActive = false
            } else {
                this.isTouchEnabled = true
                this.toggle()
            }
        },
        /** For a menu that a key has opened. A click or a tap leaves the focus where it is. */
        focusOpenedMenu(edge: MenuEdge) {
            if (!this.hasMenuKeys || !this.isOpen || this.$data._isUnmounting) return
            const trigger = this.$refs.trigger as HTMLElement
            const { activeElement } = trigger.getRootNode() as Document | ShadowRoot
            // the app can have moved it, for example to a search field in the menu
            const isElsewhere = activeElement && activeElement !== document.body
            if (isElsewhere && !trigger.contains(activeElement)) return
            this.focusItem(edge)
        },
        /**
         * A menu can start with a search field, where people can type at once. Otherwise, in a
         * listbox, the selected item is the first one.
         *
         * @returns Whether the menu has an item.
         */
        focusItem(edge: MenuEdge): boolean {
            const menu = this.$refs.dropdownMenu as Element
            const items = getMenuItems(menu)
            const field = edge === 'first' ? getFirstField(menu, items) : undefined
            if (field) {
                field.focus()
                return true
            }
            const selected = this.ariaRole === 'listbox' ? getSelectedItem(items) : undefined
            const item = edge === 'last' ? items[items.length - 1] : (selected ?? items[0])
            item?.focus()
            return !!item
        },
        /** Keeps the focus in the menu if the item that has it goes away, for example in a search. */
        onMenuFocusin(event: FocusEvent) {
            if (!this.hasMenuKeys) return
            const menu = event.currentTarget as Element
            const item = event.target as HTMLElement
            const items = getMenuItems(menu)
            if (items.indexOf(item) < 0) return
            const usesKeys = isFocusFromKey(item)
            watchFocusedItem(menu, items, item, (neighbor) => {
                if (!this.hasMenuKeys) return
                if (!this.isOpen && !this.inline) return
                const left = getMenuItems(menu)
                const field = usesKeys ? getFirstField(menu, left) : undefined
                const next = field ?? neighbor ?? left[0]
                // the focus would close the menu
                const isToggle = this.triggers.indexOf('focus') >= 0
                const target = next ?? (isToggle ? undefined : getReturnTarget(this))
                // a text field opens the keyboard of a phone, which nobody asked for with a tap
                if (usesKeys || !target?.matches(':read-write')) target?.focus()
            })
        },
        /** Whether Space belongs to a name that is being typed, so that it must not choose an item. */
        isTypedSpace({ key }: KeyboardEvent) {
            return key === ' ' && this.hasMenuKeys && isTypingName(this.$data._typed)
        },
        /**
         * Moves the focus between the items, and between them and a search field above. Any other key
         * that is pressed in something inside of an item, such as a text field, belongs to that.
         */
        onMenuKeydown(event: KeyboardEvent) {
            if (!this.hasMenuKeys || event.defaultPrevented || isComposing(event)) return
            // shortcuts of the browser
            if (event.ctrlKey || event.altKey || event.metaKey) return
            if (event.key === 'Tab') {
                this.closeWithTab(event)
                return
            }
            const menu = event.currentTarget as Element
            const items = getMenuItems(menu)
            const current = event.target as HTMLElement
            const isInField = isSearchField(current, menu)
            if (items.indexOf(current) < 0 && !isInField) return
            // It is still down since it opened the menu. It must not follow a link or send a form
            // too, or type spaces.
            const isPress = event.key === 'Enter' || event.key === ' '
            if (event.repeat && isPress && this.$data._press) event.preventDefault()
            if (isInField) {
                // Shift selects text
                if (event.key !== 'ArrowDown' || event.shiftKey) return
                const item = getItemAfterField(items, current)
                if (item) event.preventDefault()
                item?.focus()
                return
            }
            const isSpace = this.isTypedSpace(event)
            if (isSpace) event.preventDefault()
            // a key that is held down doesn't add more spaces
            if (isSpace && event.repeat) return
            const field =
                event.key === 'ArrowUp' ? getFieldBeforeItem(menu, items, current) : undefined
            let next = field ?? getItemForKey(items, current, event.key)
            // the word ends when the user goes somewhere else
            if (next) this.$data._typed = undefined
            if (isSpace || isTypedCharacter(event.key)) {
                this.$data._typed = addTypedCharacter(this.$data._typed, event.key)
                next = findTypedItem(items, current, this.$data._typed.text)
            }
            if (!next) return
            // it would scroll the page, or start a search in it
            event.preventDefault()
            next.focus()
        },
        /**
         * Closes the menu if Tab leaves it, unless `trap-focus` keeps Tab in there.
         *
         * @remarks
         * Next to a menu in the body is the end of the page, so the focus goes back to the trigger
         * instead. From there, Tab goes on as usual, also in a modal that keeps the focus.
         */
        closeWithTab(event: KeyboardEvent) {
            if (this.trapsFocus || !this.isOpen) return
            // the app closes the menu itself
            if (this.cancelOptions.indexOf('outside') < 0) return
            const trigger = this.$refs.trigger as Element
            const opensWithFocus = this.triggers.indexOf('focus') >= 0
            watchTab(this.$refs.dropdownMenu as HTMLElement, event, this.isInBody, (next) => {
                // closes it already, and would open it again
                if (next && opensWithFocus && trigger.contains(next)) return
                // before closing, because the focus can open the menu
                if (next === undefined) getReturnTarget(this)?.focus()
                clearTimeout(this.timeOutID2)
                this.isHoverable = false
                this.isActive = false
            })
        },
        /*
         * Moves the focus from a menu that closed back to the trigger. The keyboard would
         * otherwise start from the top of the page.
         */
        focusTrigger() {
            // focus would open the menu again
            if (this.isActive || this.inline || this.triggers.indexOf('focus') >= 0) return
            const trigger = this.$refs.trigger as HTMLElement
            // a listener may have moved the focus, e.g. to a dialog
            const menu = this.$refs.dropdownMenu as Element
            // in a custom element, the document only knows that the focus is somewhere in there
            const { activeElement } = menu.getRootNode() as Document | ShadowRoot
            if (!menu.contains(activeElement)) return
            // the trigger of a context menu can be a large part of the page
            const origin = this.hasMenuKeys ? getContextOrigin(trigger) : undefined
            origin ? origin.focus({ preventScroll: true }) : getFocusTarget(trigger).focus()
        },
        /**
         * The Menu key and Shift+F10 fire this event too, after their `keydown`.
         *
         * @remarks
         * The event itself can't tell: in Firefox, it has the button and the `detail` of a click, like
         * the one of Ctrl and a click on a Mac.
         */
        onContextMenu(event?: MouseEvent) {
            const press = this.$data._press?.asksForMenu ? this.$data._press : undefined
            if (press && event?.button !== 2) press.focusOnOpen = 'first'
            if (this.triggers.indexOf('contextmenu') < 0) return
            if (!this.isActive && !this.disabled) setContextOrigin(this.$refs.trigger as Element)
            this.toggle()
            // `toggle()` opens the menu in a timeout, which comes before this one
            if (press) setTimeout(press.cancel)
        },
        onHover() {
            if (this.triggers.indexOf('hover') < 0) return
            // touch precedes
            if (this.isTouchEnabled) return
            this.isHoverable = true
        },
        /** A menu in the body isn't in the root, so the pointer leaves that on the way to the menu. */
        onHoverEnd({ relatedTarget }: MouseEvent) {
            // the browser also sends the event when Vue removes the menu, which then has no parts
            const parts = [this.$refs.dropdown, this.$refs.dropdownMenu] as (Element | null)[]
            if (parts.some((part) => part?.contains(relatedTarget as Node | null))) return
            this.isHoverable = false
        },
        // takes care of touch-enabled devices
        // - does nothing if hover trigger is disabled
        // - suppresses hover trigger by setting isTouchEnabled
        // - handles only a tap; i.e., touchstart on the trigger immediately
        //   folowed by touchend
        onTouchStart() {
            this.maybeTap = true
        },
        onTouchMove() {
            this.maybeTap = false
        },
        onTouchEnd(e: TouchEvent) {
            if (this.triggers.indexOf('hover') === -1) return
            if (!this.maybeTap) return
            // tap on dropdown contents may happen without preventDefault
            e.preventDefault()
            this.maybeTap = false
            this.isTouchEnabled = true
            this.toggle()
        },
        onFocus() {
            if (this.triggers.indexOf('focus') < 0) return
            // a click that toggles the menu anyway must not do it twice
            if (this.triggers.indexOf('click') < 0) openWithFocus(() => this.toggle())
            else if (!isFocusReturning()) this.toggle()
        },

        /*
         * Toggle dropdown if it's not disabled.
         */
        toggle() {
            if (this.$data._press) this.$data._press.isHandled = true
            if (this.disabled) return

            if (!this.isActive) {
                // if not active, open after clickOutside event
                // this fixes toggling programmatic
                // $nextTick may not wait for other events since Vue 3.
                // Always opens: a picker may have done so already. Safari clicks the control of a
                // label before it focuses it, so a toggle would close what the focus opened (#4432).
                clearTimeout(this.timeOutID2)
                this.timeOutID2 = setTimeout(() => {
                    this.isActive = true
                })
            } else {
                this.isActive = !this.isActive
            }
        },

        startAutoPosition() {
            this.stopAutoPosition()
            // it may have closed or unmounted in the meantime
            if (!this.isOpen || this.$data._isUnmounting) return
            if (!this.isAutoPosition && !this.appendToBody) return
            const place = () => {
                this.isAutoPosition ? this.chooseSide() : this.updateAppendToBody()
            }
            place()
            followTrigger(this.$refs.trigger as Element, this.$refs.dropdownMenu as Element, {
                onResize: place,
                // a menu that isn't in the body moves with its trigger
                ...(this.appendToBody && {
                    onScroll: () => this.updateAppendToBody(),
                    onSizeChange: () => placeWithSameWidth(this),
                }),
            })
        },
        stopAutoPosition() {
            stopFollowing(this.$refs.dropdownMenu as Element | undefined)
        },
        /*
         * Opens upward if the menu doesn't fit below and there is more room above (#3037)
         */
        chooseSide() {
            const trigger = this.$refs.trigger as Element | undefined
            const menu = this.$refs.dropdownMenu as HTMLElement | undefined
            if (!trigger || !menu) return
            this.opensUpward = opensUpward(trigger, menu.offsetHeight)
            if (this.appendToBody) this.updateAppendToBody()
        },

        /*
         * The classes of the parent are copied for its colors and so on. Their
         * layout would move the menu and cover the top of the page. Bulma's
         * helpers are important, so this has to be too.
         */
        resetBodyLayout() {
            const root = this.$data._bodyEl as HTMLElement
            const layout = {
                position: 'absolute',
                'min-height': '0',
                margin: '0',
                padding: '0',
                border: '0',
                overflow: 'visible',
                'box-shadow': 'none',
                // for pseudo-elements, like the spinner of `is-loading`
                visibility: 'hidden',
            }
            Object.entries(layout).forEach(([name, value]) => {
                root.style.setProperty(name, value, 'important')
            })
            // not aligned by the parent, like a centered text
            Object.assign((root.children[0] as HTMLElement).style, {
                position: 'absolute',
                top: '0px',
                left: '0px',
                visibility: 'visible',
            })
        },
        updateAppendToBody() {
            // _bodyEl does not exist before mounted() or after beforeUnmount()
            const bodyEl = this.$data._bodyEl
            if (!bodyEl) return
            const dropdown = this.$refs.dropdown as HTMLElement
            const dropdownMenu = this.$refs.dropdownMenu as Element
            const trigger = this.$refs.trigger as Element
            if (dropdownMenu && trigger) {
                // update wrapper dropdown
                const dropdownWrapper = bodyEl.children[0]
                dropdownWrapper.className = ''
                dropdownWrapper.classList.add('dropdown')
                dropdownWrapper.classList.add('dropdown-menu-animation')
                // TODO: The following test never becomes true on Vue 3.
                //       It was intended to solve the following issue:
                //         https://github.com/buefy/buefy/issues/1872
                //       Since TypeScript won't tolerate it, I comment it out
                //       until we learn more about the issue.
                /*
                if (this.$vnode && this.$vnode.data && this.$vnode.data.staticClass) {
                    dropdownWrapper.classList.add(this.$vnode.data.staticClass)
                } */
                // the root shows it with `:hover`, which doesn't work from here
                dropdownWrapper.classList.toggle('is-active', this.isOpen)
                this.rootClasses.forEach((item) => {
                    // skip position prop
                    if (item && typeof item === 'object') {
                        for (const key in item) {
                            if (item[key]) {
                                dropdownWrapper.classList.add(key)
                            }
                        }
                    }
                })
                dropdownWrapper.className = normalizeClass(
                    this.getDropdownPartClass(dropdownWrapper.className, true),
                )
                if (this.appendToBodyCopyParent) {
                    const parentNode = (this.$refs.dropdown as Element).parentNode!
                    const parent = bodyEl
                    parent.className = ''
                    ;(parentNode as Element).classList.forEach((item) => {
                        parent.classList.add(item)
                    })
                    this.resetBodyLayout()
                }
                const position = this.actualPosition || 'is-bottom-right'
                this.style = reuseStyle(this.style, {
                    ...getBodyPosition(trigger, dropdownMenu, {
                        upward: position.indexOf('bottom') < 0,
                        alignRight: position.indexOf('left') >= 0,
                    }),
                    width: this.expanded ? `${dropdown.offsetWidth}px` : undefined,
                })
            }
        },
    },
    mounted() {
        setMenuTrigger(this.$refs.dropdownMenu as Element, {
            isOpen: () => this.isOpen || this.inline,
            getTrigger: () => (this.$refs.trigger as Element | null) ?? undefined,
            // The focus can open the menu. And what a right click opens can be a menu for a large
            // part of the page.
            returnsFocus: () =>
                this.triggers.indexOf('focus') < 0 &&
                this.triggers.some((trigger) => trigger !== 'contextmenu'),
            getOrigin: () =>
                this.triggers.indexOf('focus') < 0
                    ? getClosedOrigin(this.$refs.trigger as Element | undefined)
                    : undefined,
        })
        if (this.isInBody) this.moveToBody()
    },
    created() {
        // Content that was there once stays: it has state, and is visible while the menu fades.
        // Not a computed value, which a component that extends this one could replace by accident.
        // At once, because a menu can also start open.
        this.$watch(
            () => !this.renderOnOpen || this.inline || this.isOpen,
            (hasContent) => {
                if (hasContent) this.$data._hasRenderedContent = true
            },
            { immediate: true },
        )
        trackElement(this, { kind: 'menu' }, () => this.$refs.dropdownMenu)
        trackElement(this, { kind: 'trigger' }, () => this.$refs.trigger)
        // One that Escape can't close must not keep a modal around it from closing
        trackOverlay(
            this,
            () => this.isOpen,
            () => this.cancelOptions.indexOf('escape') >= 0,
            {
                getElement: () => this.$refs.dropdownMenu as Element | undefined,
                isPartOfPage: () => true,
                close: () => {
                    // the pointer doesn't leave a trigger that is hidden
                    this.isHoverable = false
                    // The app keeps it open, and in its place it is hidden with the overlay. One in
                    // the body would stay on the page.
                    if (this.cancelOptions.length === 0 && !this.isInBody) return
                    this.isActive = false
                },
            },
        )
        if (typeof window !== 'undefined') {
            document.addEventListener('click', this.clickedOutside)
            document.addEventListener('keyup', this.keyPress)
        }
    },
    deactivated() {
        // the page is hidden by <keep-alive>, but not a menu in the body or the scroll lock
        clearTimeout(this.timeOutID2)
        this.$data._press?.cancel()
        unwatchFocusedItem(this.$refs.dropdownMenu as Element)
        if (!this.isActive) this.isTouchEnabled = false
        // the pointer doesn't leave a trigger that is removed
        this.isHoverable = false
        if (!this.inline) this.isActive = false
    },
    beforeUnmount() {
        this.$data._isUnmounting = true
        unwatchFocusedItem(this.$refs.dropdownMenu as Element | undefined)
        this.$data._press?.cancel()
        this.stopAutoPosition()
        if (typeof window !== 'undefined') {
            document.removeEventListener('click', this.clickedOutside)
            document.removeEventListener('keyup', this.keyPress)
            // Clean up scroll lock in case the component is destroyed while the
            // dropdown is open (e.g., route navigation in a SPA). Without this,
            // is-clipped-touch persists on the html element and permanently
            // prevents scrolling on desktop browsers at mobile viewport widths.
            // Only remove it if this dropdown added it, so another open dropdown
            // keeps the lock (#4403).
            this.releaseClippedTouch()
        }
        // _bodyEl is only created in mounted(), which has not run yet when the
        // dropdown is unmounted in the same flush that rendered it, and will not
        // create it afterwards
        if (this.$data._bodyEl) {
            removeElement(this.$data._bodyEl)
            this.$data._bodyEl = undefined
        }
        clearTimeout(this.timeOutID)
        clearTimeout(this.timeOutID2)
    },
})
</script>
