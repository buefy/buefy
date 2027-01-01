<template>
    <hr
        v-if="separator"
        :class="buefyClass('dropdown.divider', 'dropdown-divider')"
        :role="separatorRole" />
    <a
        v-else-if="!custom && !hasLink"
        :class="itemPartClass"
        @click="selectItem"
        @keydown.enter.self="onKeydown"
        @keydown.space.self="onKeydown"
        :role="ariaRoleItem"
        :aria-selected="ariaSelected"
        :aria-checked="ariaChecked"
        :aria-disabled="ariaDisabled"
        :tabindex="isFocusable ? 0 : undefined">
        <slot />
    </a>
    <div
        v-else
        :class="itemPartClass"
        @click="selectItem"
        v-on="linkListeners"
        @keydown.enter.self="onKeydown"
        @keydown.space.self="onKeydown"
        :role="ariaRoleItem"
        :aria-selected="ariaSelected"
        :aria-checked="ariaChecked"
        :aria-disabled="ariaDisabled"
        :tabindex="isFocusable ? 0 : undefined">
        <slot />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { PropType } from 'vue'

import Dropdown, { DROPDOWN_INJECTION_KEY } from './Dropdown.vue'
import type { ItemValueType } from './Dropdown.vue'
import { buefyClass } from '../../utils/cssAdapter'
import type { PartState } from '../../utils/cssAdapter'
import { trackElement } from '../../utils/knownElements'

type DropdownInstance = InstanceType<typeof Dropdown>

const ITEM_ROLES = ['menuitem', 'menuitemradio', 'menuitemcheckbox', 'listitem', 'option']

export default defineComponent({
    name: 'BDropdownItem',
    inject: {
        parent: {
            from: DROPDOWN_INJECTION_KEY,
            default: undefined,
        },
    },
    props: {
        value: {
            type: [String, Number, Boolean, Object, Array, Function] as PropType<ItemValueType>,
            default: null,
        },
        separator: Boolean,
        disabled: Boolean,
        custom: Boolean,
        focusable: {
            type: Boolean,
            default: true,
        },
        paddingless: Boolean,
        hasLink: Boolean,
        ariaRole: {
            type: String,
            default: '',
        },
    },
    emits: {
        click: () => true,
    },
    computed: {
        itemPartClass(): unknown {
            const isAnchor = !this.custom && !this.hasLink
            const classes = isAnchor ? ['dropdown-item', this.anchorClasses] : this.itemClasses
            return this.buefyClass('dropdown.item', classes)
        },
        anchorClasses() {
            return {
                'is-disabled': (this.parent as DropdownInstance).disabled || this.disabled,
                'is-paddingless': this.paddingless,
                'is-active': this.isActive,
            }
        },
        itemClasses() {
            return {
                'dropdown-item': !this.hasLink,
                'is-disabled': this.disabled,
                'is-paddingless': this.paddingless,
                'is-active': this.isActive,
                'has-link': this.hasLink,
            }
        },
        /** Only a menu can have separators. In a list, one is an item that has no content. */
        separatorRole() {
            // unlike the other items, a separator also works outside of a dropdown
            const parent = this.parent as DropdownInstance | undefined
            const isList = parent?.ariaRole === 'list' || parent?.ariaRole === 'listbox'
            return parent?.automaticRoles && isList ? 'none' : undefined
        },
        ariaRoleItem() {
            const { automaticRoles } = this.parent as DropdownInstance
            // it replaces ours on the element, so the state has to fit it
            const hasNativeRole = automaticRoles && 'role' in this.$attrs
            const role = hasNativeRole
                ? (this.$attrs.role as string | undefined)
                : this.ariaRole || this.automaticRole
            return role && ITEM_ROLES.indexOf(role) > -1 ? role : undefined
        },
        /** The role that fits the one of the dropdown. */
        automaticRole() {
            const { automaticRoles, ariaRole, hasModel, multiple } = this.parent as DropdownInstance
            if (!automaticRoles) return undefined
            if (ariaRole === 'list') return 'listitem'
            // such as a search field or a title, which nobody can choose
            if (this.custom && !this.focusable) return undefined
            if (ariaRole === 'listbox') return 'option'
            if (ariaRole !== 'menu') return undefined
            // a screen reader takes what is inside of the other two for plain text
            if (!hasModel || this.custom || this.hasLink) return 'menuitem'
            if (multiple) return 'menuitemcheckbox'
            // without a value, such as "Clear", it can never be the checked one
            return this.value == null ? 'menuitem' : 'menuitemradio'
        },
        ariaSelected() {
            return this.ariaRoleItem === 'option' ? this.isActive : undefined
        },
        ariaChecked() {
            return this.ariaRoleItem === 'menuitemradio' || this.ariaRoleItem === 'menuitemcheckbox'
                ? this.isActive
                : undefined
        },
        /** Such an item keeps its tab stop, so a screen reader has to say that it does nothing. */
        ariaDisabled() {
            return (this.parent as DropdownInstance | undefined)?.disabled || this.disabled
                ? true
                : undefined
        },
        /**
         * Keeps a disabled item from following its link. Enter clicks on the link too, and the middle
         * button opens it in a tab.
         *
         * @remarks
         * It captures, because a link of vue-router goes to its page unless the default is prevented
         * already. Only for these items: in tests of apps that stop the clock, Vue ignores the
         * listeners inside of one that captures if they are as old as the click.
         */
        linkListeners(): Record<string, (event: Event) => void> {
            if (!this.hasLink || !this.ariaDisabled) return {}
            const stop = (event: Event) => event.preventDefault()
            return { clickCapture: stop, auxclickCapture: stop }
        },
        isClickable() {
            return (
                !(this.parent as DropdownInstance).disabled &&
                !this.separator &&
                !this.disabled &&
                !this.custom
            )
        },
        isActive() {
            // a separator can be outside of a dropdown
            const parent = this.parent as DropdownInstance | undefined
            if (!parent || parent.selected === null) return false
            if (parent.multiple) return parent.selected.indexOf(this.value) >= 0
            return this.value === parent.selected
        },
        isFocusable() {
            return this.hasLink ? false : this.focusable
        },
    },
    methods: {
        buefyClass,
        /** For the `cssAdapter` option. */
        getPartState(): PartState<'dropdown.item'> {
            return {
                selected: this.isActive,
                disabled: !!this.ariaDisabled,
                paddingless: this.paddingless,
                custom: this.custom,
                hasLink: this.hasLink,
            }
        },
        /*
         * Click listener, select the item.
         */
        selectItem() {
            if (!this.isClickable) return

            ;(this.parent as DropdownInstance).selectItem(this.value)
            this.$emit('click')
        },
        /*
         * Enter or Space on the item itself, not on something inside it.
         */
        onKeydown(event: KeyboardEvent) {
            if (!this.isClickable) return
            if ((this.parent as DropdownInstance).isTypedSpace(event)) return
            // Space would scroll the page
            event.preventDefault()
            // a held key must not select again
            if (event.repeat) return
            this.selectItem()
            ;(this.parent as DropdownInstance).focusTrigger()
        },
    },
    created() {
        trackElement(
            this,
            { kind: 'item', hasLink: () => this.hasLink, isActive: () => this.isActive },
            () => (this.separator ? undefined : this.$el),
        )
    },
})
</script>
