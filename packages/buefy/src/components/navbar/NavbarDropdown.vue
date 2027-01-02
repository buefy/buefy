<template>
    <div
        :class="
            buefyClass('navbar.dropdown', [
                'navbar-item has-dropdown',
                { 'is-hoverable': isHoverable, 'is-active': newActive },
            ])
        "
        @mouseenter="checkHoverable"
        v-click-outside="closeMenu"
        v-bind="rootAttrs">
        <component
            :is="tag"
            :class="
                buefyClass('navbar.dropdown-link', [
                    'navbar-link',
                    { 'is-arrowless': arrowless, 'is-active': newActive && collapsible },
                ])
            "
            :role="isButton ? 'button' : undefined"
            :aria-expanded="hasRole ? (newActive ? 'true' : 'false') : undefined"
            v-bind="fallthroughAttrs"
            aria-haspopup="true"
            @click.prevent="toggleMenu"
            @keydown.space.self="onSpaceDown"
            @keyup.enter="onEnterUp"
            @keyup.space.self="onSpaceUp"
            tabindex="0">
            <template v-if="label">
                {{ label }}
            </template>
            <slot v-else name="label" />
        </component>
        <div
            :class="
                buefyClass('navbar.dropdown-menu', [
                    'navbar-dropdown',
                    {
                        'is-right': right,
                        'is-boxed': boxed,
                        'is-hidden-touch': collapsible && !newActive,
                    },
                ])
            ">
            <slot />
        </div>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import clickOutside from '../../directives/clickOutside'
import CompatFallthroughMixin from '../../utils/CompatFallthroughMixin'
import { buefyClass } from '../../utils/cssAdapter'
import { hasKeyListener, isAnchorWithoutHref } from '../../utils/keyboardClick'

export default defineComponent({
    name: 'BNavbarDropdown',
    // In vue/compat mode, INSTANCE_LISTENERS defaults to true and strips
    // event listeners out of $attrs, breaking the v-bind="fallthroughAttrs" forwarding below.
    compatConfig: { INSTANCE_LISTENERS: false },
    directives: {
        clickOutside,
    },
    mixins: [CompatFallthroughMixin],
    props: {
        label: String,
        hoverable: Boolean,
        active: Boolean,
        right: Boolean,
        arrowless: Boolean,
        boxed: Boolean,
        closeOnClick: {
            type: Boolean,
            default: true,
        },
        collapsible: Boolean,
        tag: {
            type: [String, Object],
            default: 'a',
        },
    },
    emits: {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        'active-change': (_active: boolean) => true,
    },
    data() {
        return {
            newActive: this.active,
            isHoverable: this.hoverable,
            _isNavbarDropdown: true, // Used internally by NavbarItem
        }
    },
    computed: {
        /** Links and native buttons have a role already, these have none. */
        isGeneric(): boolean {
            return (
                isAnchorWithoutHref(this.tag, this.$attrs) ||
                this.tag === 'div' ||
                this.tag === 'span'
            )
        },
        /** Not with a key listener of the app, because Space is left to it. */
        isButton(): boolean {
            return this.isGeneric && !hasKeyListener(this.$attrs)
        },
        /** An element without a role must not have `aria-expanded`. */
        hasRole(): boolean {
            return !this.isGeneric || this.isButton || !!this.$attrs.role
        },
    },
    watch: {
        active(value) {
            this.newActive = value
        },

        newActive(value) {
            this.$emit('active-change', value)
        },
    },
    methods: {
        buefyClass,
        toggleMenu() {
            this.newActive = !this.newActive
        },
        /**
         * With Enter, the browser clicks on a link and on a button, also on one in the label. The
         * click toggles the menu already, so toggling it again would close it at once.
         */
        onEnterUp(event: KeyboardEvent) {
            if ((event.target as Element).closest('a[href], button')) return
            this.toggleMenu()
        },
        /**
         * Whether Space is left to Buefy. The browser clicks on a button with it, and an app with
         * a key listener may toggle the menu by itself.
         */
        handlesSpace(event: KeyboardEvent) {
            return !(event.target as Element).matches('button') && !hasKeyListener(this.$attrs)
        },
        onSpaceDown(event: KeyboardEvent) {
            // the page would scroll
            if (this.handlesSpace(event)) event.preventDefault()
        },
        onSpaceUp(event: KeyboardEvent) {
            if (this.handlesSpace(event)) this.toggleMenu()
        },
        showMenu() {
            this.newActive = true
        },
        /*
         * See naming convetion of navbaritem
         */
        closeMenu() {
            if (!this.closeOnClick) return
            this.newActive = false
            if (this.hoverable) {
                this.isHoverable = false
            }
        },
        checkHoverable() {
            if (this.hoverable) {
                this.isHoverable = true
            }
        },
    },
})
</script>
