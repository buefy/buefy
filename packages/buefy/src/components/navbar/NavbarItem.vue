<template>
    <component
        :is="tag"
        :class="buefyClass('navbar.item', ['navbar-item', { 'is-active': active }])"
        :role="isButton ? 'button' : undefined"
        :tabindex="isButton ? 0 : undefined"
        v-bind="$attrs"
        @keydown="onKeydown">
        <slot />
    </component>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { ComponentPublicInstance } from 'vue'
import { buefyClass } from '../../utils/cssAdapter'
import {
    clickWithKey,
    hasClickListener,
    hasKeyListener,
    isAnchorWithoutHref,
} from '../../utils/keyboardClick'
import { isUnmounting, markUnmounting } from '../../utils/unmountGuard'

const clickableWhiteList = ['div', 'span', 'input']

/* eslint-disable @typescript-eslint/no-empty-object-type */
type NavbarItemParent = ComponentPublicInstance<
    {}, // P(rops)
    {}, // B (raw bindings)
    {
        // to accomodate [`_is${item}`] access
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        [key: string]: any
    }, // D(ata)
    {}, // C(omputed)
    {
        closeMenu: () => void
        // only a navbar has it
        closeWithEscape?: (event: object) => void
    } // M(ethods)
>
/* eslint-enable @typescript-eslint/no-empty-object-type */

export default defineComponent({
    name: 'BNavbarItem',
    // In vue/compat mode, INSTANCE_LISTENERS defaults to true and strips
    // event listeners out of $attrs, breaking the v-bind="$attrs" forwarding below.
    compatConfig: { INSTANCE_LISTENERS: false },
    inheritAttrs: false,
    props: {
        tag: {
            type: [String, Object],
            default: 'a',
        },
        active: Boolean,
    },
    computed: {
        /** Without a click listener or a link, an item is only text, and Tab must not stop there. */
        isButton(): boolean {
            return (
                isAnchorWithoutHref(this.tag, this.$attrs) &&
                hasClickListener(this.$attrs) &&
                !hasKeyListener(this.$attrs)
            )
        },
    },
    methods: {
        buefyClass,
        onKeydown(event: KeyboardEvent) {
            if (this.isButton) clickWithKey(event)
        },
        /*
         * Keypress event that is bound to the document
         */
        keyPress(event: { key?: KeyboardEvent['key'] }) {
            if (event.key !== 'Escape' && event.key !== 'Esc') return
            const navbar = this.findNavbar()
            if (navbar?.closeWithEscape) navbar.closeWithEscape(event)
            else navbar?.closeMenu()
        },
        findNavbar(): NavbarItemParent | null {
            let parent = this.$parent as NavbarItemParent | null
            while (parent && !parent.$data._isNavBar) parent = parent.$parent as typeof parent
            return parent
        },
        /*
         * Close parent if clicked outside.
         */
        handleClickEvent(event: { target: { localName: string } }) {
            const isOnWhiteList = clickableWhiteList.some((item) => item === event.target.localName)
            if (!isOnWhiteList) {
                const parent = this.closeMenuRecursive(this, ['NavbarDropdown', 'NavBar'])
                if (parent && parent.$data._isNavbarDropdown)
                    this.closeMenuRecursive(parent, ['NavBar'])
            }
        },
        /*
         * Close parent recursively
         */
        closeMenuRecursive(
            current: ComponentPublicInstance,
            targetComponents: string[],
        ): NavbarItemParent | null {
            const parent = current.$parent as NavbarItemParent | null
            if (!parent) return null
            const foundItem = targetComponents.reduce(
                (acc, item) => {
                    if (parent.$data[`_is${item}`]) {
                        parent.closeMenu()
                        return parent
                    }
                    return acc
                },
                null as NavbarItemParent | null,
            )
            return foundItem || this.closeMenuRecursive(parent, targetComponents)
        },
    },
    mounted() {
        // already unmounting: rendered and removed in the same flush (#4402)
        if (isUnmounting(this)) return
        if (typeof window !== 'undefined') {
            this.$el.addEventListener('click', this.handleClickEvent)
            document.addEventListener('keyup', this.keyPress)
            this.findNavbar()?.$data._items?.add(this)
        }
    },
    beforeUnmount() {
        markUnmounting(this)
        if (typeof window !== 'undefined') {
            // The click listener stays. An item that its own click removes, such as "Log out", is
            // unmounted before the listener runs, and still has to close the menu (#4686). It is on
            // the item's own element, so it goes with it.
            document.removeEventListener('keyup', this.keyPress)
            this.findNavbar()?.$data._items?.delete(this)
        }
    },
})
</script>
