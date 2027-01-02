<template>
    <div :class="rootPartClass" v-bind="rootAttrs">
        <div
            ref="container"
            :class="containerPartClass"
            :disabled="disabledOrUndefined"
            v-bind="groupAttrs"
            @keydown.space.self.prevent
            @click="hasInput && focus()">
            <slot name="selected" :tags="tags">
                <b-tag
                    v-for="(tag, index) in tags"
                    :key="getNormalizedTagText(tag) + index"
                    :type="type"
                    :close-type="closeType"
                    :size="size"
                    :rounded="rounded"
                    :attached="attached"
                    :tabstop="!hasInput && !disabled"
                    :disabled="disabledOrUndefined"
                    :ellipsis="ellipsis"
                    :closable="closable"
                    :aria-close-label="ariaCloseLabel"
                    :title="ellipsis ? getNormalizedTagText(tag) : undefined"
                    @close="removeTag(index, $event as Event)">
                    <slot name="tag" :tag="tag">
                        {{ getNormalizedTagText(tag) }}
                    </slot>
                </b-tag>
            </slot>

            <b-autocomplete
                ref="autocomplete"
                v-if="hasInput"
                v-model="newTag"
                v-bind="{
                    ...autocompletePartAttrs,
                    ...fallthroughAttrs,
                    ...(!autocomplete && { role: fallthroughAttrs.role ?? null }),
                }"
                :compat-fallthrough="false"
                :data="data"
                :field="field"
                :icon="icon"
                :icon-pack="iconPack"
                :maxlength="maxlength"
                :has-counter="false"
                :size="size"
                :disabled="disabledOrUndefined"
                :loading="loading"
                :status-icon="statusIcon"
                :autocomplete="nativeAutocomplete"
                :open-on-focus="openOnFocus"
                :keep-open="keepOpen"
                :keep-first="keepFirst"
                :group-field="groupField"
                :group-options="groupOptions"
                :use-html5-validation="useHtml5Validation"
                :validation-message="validationMessage"
                :check-infinite-scroll="checkInfiniteScroll"
                :append-to-body="appendToBody"
                :render-on-open="renderOnOpen"
                :confirm-keys="confirmKeys"
                @typing="onTyping"
                @focus="onFocus"
                @blur="customOnBlur"
                @keydown="keydown"
                @compositionstart="isComposing = true"
                @compositionend="isComposing = false"
                @select="onSelect"
                @click-outside="onClickOutside"
                @infinite-scroll="emitInfiniteScroll">
                <template v-if="hasHeaderSlot" #header>
                    <slot name="header" />
                </template>
                <template v-if="hasDefaultSlot" #default="props">
                    <slot :option="props.option" :index="props.index" />
                </template>
                <template v-if="hasEmptySlot" #empty>
                    <slot name="empty" />
                </template>
                <template v-if="hasFooterSlot" #footer>
                    <slot name="footer" />
                </template>
            </b-autocomplete>
        </div>

        <small
            v-if="hasCounter && (maxtags || maxlength)"
            :class="buefyClass('taginput.counter', 'help counter')">
            <template v-if="maxlength && valueLength > 0">
                {{ valueLength }} / {{ maxlength }}
            </template>
            <template v-else-if="maxtags"> {{ tagsLength }} / {{ maxtags }} </template>
        </small>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { PropType } from 'vue'

import { getValueByPath } from '../../utils/helpers'
import BTag from '../tag/Tag.vue'
import BAutocomplete from '../autocomplete/Autocomplete.vue'
import { currentConfig } from '../../utils/appConfig'
import CompatFallthroughMixin from '../../utils/CompatFallthroughMixin'
import { buefyClass, getRootPartAttrs } from '../../utils/cssAdapter'
import type { CssClasses } from '../../utils/cssAdapter'
import { localeProp, useFormElementMixin } from '../../utils/FormElementMixin'
import { isKnown, trackElement } from '../../utils/knownElements'

type BAutocompleteInstance = InstanceType<typeof BAutocomplete>

// Options API does not support generics.
// But we use `T` to represent the type of a tag instead of `any` for marking
// where tags are expected.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type T = any
// `U` represents the type of the inputs to `createTag` and `beforeAdding`.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type U = any

/** So many tags are part of the name of the group. It gets too long to listen to otherwise. */
const MAX_NAMES = 10

export default defineComponent({
    name: 'BTaginput',
    // In vue/compat mode, INSTANCE_LISTENERS defaults to true and strips
    // event listeners out of $attrs, breaking the v-bind="fallthroughAttrs" forwarding below.
    compatConfig: { INSTANCE_LISTENERS: false },
    components: {
        BAutocomplete,
        BTag,
    },
    mixins: [CompatFallthroughMixin, useFormElementMixin<HTMLInputElement | HTMLTextAreaElement>()],
    props: {
        /** @deprecated Has no effect on this component. */
        locale: localeProp,
        modelValue: {
            type: Array as PropType<T[]>,
            default: () => [],
        },
        data: {
            type: Array as PropType<U[]>,
            default: () => [],
        },
        type: String,
        closeType: String,
        attached: {
            type: Boolean,
            default: false,
        },
        maxtags: Number,
        hasCounter: {
            type: Boolean,
            default: () => currentConfig().defaultTaginputHasCounter,
        },
        field: {
            type: String,
            default: 'value',
        },
        autocomplete: Boolean,
        groupField: String,
        groupOptions: String,
        nativeAutocomplete: String,
        openOnFocus: Boolean,
        keepOpen: {
            type: Boolean,
            default: true,
        },
        keepFirst: Boolean,
        disabled: Boolean,
        ellipsis: Boolean,
        closable: {
            type: Boolean,
            default: true,
        },
        ariaCloseLabel: String,
        confirmKeys: {
            type: Array as PropType<string[]>,
            default: () => [',', 'Tab', 'Enter'],
        },
        removeOnKeys: {
            type: Array as PropType<string[]>,
            default: () => ['Backspace'],
        },
        allowNew: Boolean,
        onPasteSeparators: {
            type: Array as PropType<string[]>,
            default: () => [','],
        },
        beforeAdding: {
            type: Function as PropType<(tag: U) => boolean>,
            default: () => true,
        },
        allowDuplicates: {
            type: Boolean,
            default: false,
        },
        checkInfiniteScroll: {
            type: Boolean,
            default: false,
        },
        createTag: {
            type: Function as PropType<(tag: U) => T>,
            default: (tag: U) => tag,
        },
        appendToBody: Boolean,
        /** Whether the options are left out until the list opens for the first time. */
        renderOnOpen: {
            type: Boolean,
            default: () => currentConfig().defaultRenderOnOpen,
        },
    },
    emits: {
        /* eslint-disable @typescript-eslint/no-unused-vars */
        add: (tag: U) => true,
        'infinite-scroll': () => true,
        remove: (tag: T) => true,
        typing: (value: number | string | undefined) => true,
        'update:modelValue': (tags: T[]) => true,
        /* eslint-enable @typescript-eslint/no-unused-vars */
    },
    data() {
        return {
            tags: Array.isArray(this.modelValue) ? this.modelValue.slice(0) : this.modelValue || [],
            newTag: '',
            isComposing: false,
            _elementRef: 'autocomplete',
            _isTaginput: true,
            requestID: null as ReturnType<typeof requestAnimationFrame> | null,
        }
    },
    computed: {
        rootClasses() {
            return {
                'is-expanded': this.expanded,
            }
        },

        containerClasses() {
            return {
                'is-focused': this.isFocused,
                'is-focusable': this.hasInput,
            }
        },

        rootPartClass(): CssClasses {
            return this.buefyClass('taginput', ['taginput control', this.rootClasses])
        },

        containerPartClass(): CssClasses {
            const { statusType, size, containerClasses } = this
            const classes = ['taginput-container input', statusType, size, containerClasses]
            return this.buefyClass('taginput.container', classes)
        },

        autocompletePartAttrs() {
            return getRootPartAttrs(this, 'taginput.autocomplete', undefined)
        },

        valueLength() {
            return this.newTag.trim().length
        },

        hasDefaultSlot() {
            return !!this.$slots.default
        },

        hasEmptySlot() {
            return !!this.$slots.empty
        },

        hasHeaderSlot() {
            return !!this.$slots.header
        },

        hasFooterSlot() {
            return !!this.$slots.footer
        },

        /*
         * Show the input field if a maxtags hasn't been set or reached.
         */
        hasInput() {
            return this.maxtags == null || this.maxtags === 1 || this.tagsLength < this.maxtags
        },

        tagsLength() {
            return this.tags.length
        },

        /**
         * Without the input, the container takes over the focus. Nothing happens there with a key
         * that was meant for the input, such as a second Enter.
         */
        groupAttrs() {
            if (this.hasInput || this.disabled) return {}
            // Slots can show tags that have no text in `field`
            const texts = this.tags
                .map((tag: T) => (typeof tag === 'object' ? getValueByPath(tag, this.field) : tag))
                .filter((text: unknown) => typeof text === 'string' || typeof text === 'number')
            const names = [this.$attrs['aria-label'], ...texts.slice(0, MAX_NAMES)]
            if (texts.length > MAX_NAMES) names.push(`+${texts.length - MAX_NAMES}`)
            const name = names.filter((text) => text != null && text !== '').join(', ')
            // Without a name, screen readers read what is inside instead of an unnamed group
            return {
                role: name ? 'group' : undefined,
                tabindex: -1,
                'aria-label': name || undefined,
            }
        },

        /*
         * If Taginput has onPasteSeparators prop,
         * returning new RegExp used to split pasted string.
         */
        separatorsAsRegExp() {
            const sep = this.onPasteSeparators

            return sep.length
                ? new RegExp(
                      sep
                          .map((s: string) => {
                              return s ? s.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&') : null
                          })
                          .join('|'),
                      'g',
                  )
                : null
        },

        disabledOrUndefined() {
            // On Vue 3, setting a boolean attribute `false` does not remove it.
            // `null` or `undefined` has to be given to remove it.
            return this.disabled || undefined
        },
    },
    watch: {
        /*
         * When v-model is changed set internal value.
         */
        modelValue(value) {
            this.tags = Array.isArray(value) ? value.slice(0) : value || []
        },

        hasInput() {
            if (!this.hasInput) this.onBlur()
        },
    },
    methods: {
        buefyClass,

        hasFallthroughInput(): boolean {
            return this.hasInput
        },

        addTag(tag?: U) {
            const tagToAdd: U = tag || this.newTag.trim()

            if (tagToAdd) {
                if (!this.autocomplete) {
                    const reg = this.separatorsAsRegExp
                    // TODO: won't work if `tagToAdd` is not a string
                    if (reg && tagToAdd.match(reg)) {
                        tagToAdd
                            .split(reg)
                            .map((t: string) => t.trim())
                            .filter((t: string) => t.length !== 0)
                            .map(this.addTag)
                        return
                    }
                }
                // Add the tag input if it is not blank
                // or previously added (if not allowDuplicates).
                const add = !this.allowDuplicates ? this.tags.indexOf(tagToAdd) === -1 : true
                // several tags may be added at once, so `maxtags` may be reached by now
                if (add && this.hasInput && this.beforeAdding(tagToAdd)) {
                    if (this.maxtags === 1) {
                        this.tags = [] // replace existing tag if only 1 is allowed
                    }
                    this.tags.push(this.createTag(tagToAdd))
                    this.$emit('update:modelValue', this.tags)
                    this.$emit('add', tagToAdd)
                }

                // after autocomplete events
                this.requestID = requestAnimationFrame(() => {
                    this.newTag = ''
                    this.$emit('typing', '')
                })
            }
        },

        getNormalizedTagText(tag: T): string {
            if (typeof tag === 'object') {
                tag = getValueByPath(tag, this.field)
            }

            return `${tag}`
        },

        customOnBlur(event?: Event) {
            // Add tag on-blur if not select only
            if (!this.autocomplete) this.addTag()

            this.onBlur(event)
        },

        onSelect(option: U, event?: Event) {
            if (!option) return

            this.addTag(option)
            this.leaveWithTab(event)
            this.$nextTick(() => {
                this.newTag = ''
            })
        },

        /*
         * The Autocomplete selects the pre-selected option itself. With
         * nothing to pre-select, add the typed text instead (#4063).
         */
        onClickOutside() {
            // `=== true`, because webpack 5.114.5 breaks a bare `if (a?.b()) return` (webpack/webpack#24674)
            if (this.getElement()?.matches(':disabled') === true) return
            // `select-on-click-outside` reaches the Autocomplete through $attrs
            const attrs = this.$attrs
            const value = attrs.selectOnClickOutside ?? attrs['select-on-click-outside']
            // a valueless attribute arrives as an empty string
            const selectOnClickOutside = value === '' || !!value
            if (this.autocomplete && this.allowNew && this.keepFirst && selectOnClickOutside) {
                this.addTag()
                // clicking a label also clicks its control, which would add the
                // text again before addTag clears it on the next frame
                this.newTag = ''
            }
        },

        /** Moves the focus to the button that removes a tag, or to the last one. */
        focusCloseButton(index: number) {
            const container = this.$refs.container as HTMLElement
            // not a button in the content of a tag
            const buttons = Array.from(
                container.querySelectorAll<HTMLElement>('[role="button"]'),
            ).filter((button) => isKnown(button, 'remove', '.tag > .delete, .tags > .tag'))
            buttons[Math.min(index, buttons.length - 1)]?.focus()
        },

        /** Lets Tab go on to the next field, and not to the tags, if it added the last one. */
        leaveWithTab(event?: Event) {
            if ((event as KeyboardEvent | undefined)?.key !== 'Tab' || this.hasInput) return
            // before the browser moves the focus on from there
            this.$nextTick(() => this.focusCloseButton(this.tagsLength))
        },

        /** Keeps the focus in the component if an update removes the element that has it. */
        keepFocus() {
            const container = this.$refs.container as HTMLElement
            const root = container.getRootNode() as Document | ShadowRoot
            const focused = root.activeElement
            // with `append-to-body`, the list is outside of the container
            const list = (this.$refs.autocomplete as BAutocompleteInstance | undefined)?.$refs
                .dropdown as HTMLElement | undefined
            if (!focused || !(container.contains(focused) || list?.contains(focused))) return

            this.$nextTick(() => {
                const { activeElement } = root
                const isMoved =
                    activeElement && activeElement !== focused && activeElement !== document.body
                // With the input, neither the container nor the crosses can have the focus
                const isLost =
                    !focused.isConnected ||
                    (this.hasInput &&
                        (focused === container ||
                            focused.matches('[role="button"]:not([tabindex])')))
                if (isMoved || !isLost) return
                if (this.hasInput) this.getElement()?.focus()
                else container.focus()
            })
        },

        removeTag(index: number, event?: Event) {
            const wasFull = !this.hasInput
            const isPointer = event?.type === 'click' && (event as MouseEvent).detail > 0
            const tag = this.tags.splice(index, 1)[0]
            this.$emit('update:modelValue', this.tags)
            this.$emit('remove', tag)
            if (event) event.stopPropagation()
            if (this.openOnFocus && this.$refs.autocomplete) {
                ;(this.$refs.autocomplete as BAutocompleteInstance).focus()
            }
            if (event && wasFull) {
                if (!this.hasInput) {
                    if (!isPointer) this.$nextTick(() => this.focusCloseButton(index))
                } else if (isPointer) {
                    // or `keepFocus()` moves it to the input, which opens the keyboard of a phone
                    ;(event.currentTarget as HTMLElement | null)?.blur()
                }
            }
            return tag
        },

        removeLastTag() {
            if (this.tagsLength > 0) {
                this.removeTag(this.tagsLength - 1)
            }
        },

        keydown(event: KeyboardEvent) {
            const { key } = event // cannot destructure preventDefault (https://stackoverflow.com/a/49616808/2774496)
            if (this.removeOnKeys.indexOf(key) !== -1 && !this.newTag.length) {
                this.removeLastTag()
            }
            // Stop if is to accept select only
            if (this.autocomplete && !this.allowNew) return

            if (this.confirmKeys.indexOf(key) >= 0) {
                // Allow Tab to advance to next field regardless
                if (key !== 'Tab') event.preventDefault()
                if (key === 'Enter' && this.isComposing) return
                // The autocomplete adds the hovered option itself (through
                // `select`), so adding the typed text too would add two tags.
                const autocomplete = this.$refs.autocomplete as BAutocompleteInstance | undefined
                // A closed or empty list adds nothing (#4710). This handler has to run before the
                // one of the autocomplete, which closes the list and clears `hovered`.
                const canSelect = autocomplete?.isActive && !autocomplete.isEmpty
                if (this.autocomplete && canSelect && autocomplete.hovered != null) return
                this.addTag()
                this.leaveWithTab(event)
                // Tab moves the focus right away, and the blur handler adds the
                // input text again before addTag clears it on the next frame.
                if (key === 'Tab' && !this.autocomplete) this.newTag = ''
            }
        },

        onTyping(event: number | string | null | undefined) {
            this.$emit('typing', typeof event === 'number' ? event : event?.trim())
        },

        emitInfiniteScroll() {
            this.$emit('infinite-scroll')
        },
    },

    beforeUpdate() {
        this.keepFocus()
    },

    created() {
        trackElement(this, { kind: 'control' })
    },
    beforeUnmount() {
        cancelAnimationFrame(this.requestID!)
    },
})
</script>
