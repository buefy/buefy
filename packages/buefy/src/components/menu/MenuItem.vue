<template>
    <li :role="ariaRoleMenu" v-bind="getItemAttrs()">
        <component
            :is="tag"
            :role="isButton ? 'button' : undefined"
            :tabindex="disabled ? -1 : isButton ? 0 : undefined"
            :aria-disabled="disabled ? 'true' : undefined"
            :aria-expanded="
                $slots.default && hasRole ? (newExpanded ? 'true' : 'false') : undefined
            "
            v-bind="fallthroughAttrs"
            :class="
                buefyClass('menu.link', {
                    'is-active': newActive,
                    'is-expanded': newExpanded,
                    'is-disabled': disabled,
                    'icon-text': icon,
                })
            "
            @click="onClick()"
            @keydown="onKeydown">
            <b-icon v-if="icon" :icon="icon" :pack="iconPack" :size="size" />
            <span v-if="label"> {{ label }} </span>
            <slot v-else name="label" :expanded="newExpanded" :active="newActive" />
        </component>
        <!-- sub menu items -->
        <template v-if="$slots.default">
            <transition :name="animation">
                <ul v-show="newExpanded" v-bind="{ class: buefyClass('menu.submenu') }">
                    <slot />
                </ul>
            </transition>
        </template>
    </li>
</template>

<script lang="ts">
import { defineComponent, mergeProps } from 'vue'

import BIcon from '../icon/Icon.vue'
import config from '../../utils/config'
import CompatFallthroughMixin from '../../utils/CompatFallthroughMixin'
import { buefyClass } from '../../utils/cssAdapter'
import BMenu from './Menu.vue'
import MenuItemContainerMixin from './MenuItemContainerMixin'
import type { IMenuItem, MenuItemContainer } from './MenuItemContainerMixin'
import { clickWithKey, hasKeyListener, isAnchorWithoutHref } from '../../utils/keyboardClick'
import { isUnmounting, markUnmounting } from '../../utils/unmountGuard'

type MenuInstance = InstanceType<typeof BMenu>

export default defineComponent({
    name: 'BMenuItem',
    // In vue/compat mode, INSTANCE_LISTENERS defaults to true and strips
    // event listeners out of $attrs, breaking the v-bind="fallthroughAttrs" forwarding below.
    compatConfig: { INSTANCE_LISTENERS: false },
    components: {
        BIcon,
    },
    mixins: [CompatFallthroughMixin, MenuItemContainerMixin],
    inject: {
        parent: {
            from: 'BMenuItemContainer',
            default: null,
        },
    },
    props: {
        label: String,
        modelValue: Boolean,
        expanded: Boolean,
        disabled: Boolean,
        iconPack: String,
        icon: String,
        animation: {
            type: String,
            default: 'slide',
        },
        tag: {
            type: [String, Object],
            default: 'a',
            validator: (value) => {
                return (
                    typeof value === 'object' ||
                    config.defaultLinkTags.indexOf(value as string) >= 0
                )
            },
        },
        ariaRole: {
            type: String,
            default: '',
        },
        size: {
            type: String,
            default: 'is-small',
        },
    },
    emits: {
        /* eslint-disable @typescript-eslint/no-unused-vars */
        'update:modelValue': (_isActive: boolean) => true,
        'update:expanded': (_isExpanded: boolean) => true,
        /* eslint-enable @typescript-eslint/no-unused-vars */
    },
    data() {
        return {
            newActive: this.modelValue,
            newExpanded: this.expanded,
        }
    },
    computed: {
        ariaRoleMenu() {
            return this.ariaRole === 'menuitem' ? this.ariaRole : undefined
        },
        /** Links and native buttons work with the keyboard by themselves. */
        isButton(): boolean {
            return isAnchorWithoutHref(this.tag, this.$attrs) && !hasKeyListener(this.$attrs)
        },
        /** An `<a>` without a role must not have `aria-expanded`. */
        hasRole(): boolean {
            return (
                this.isButton || !isAnchorWithoutHref(this.tag, this.$attrs) || !!this.$attrs.role
            )
        },
    },
    watch: {
        modelValue(value) {
            this.newActive = value
        },
        expanded(value) {
            this.newExpanded = value
        },
    },
    methods: {
        buefyClass,
        getItemAttrs() {
            return mergeProps({ class: this.buefyClass('menu.item') }, this.rootAttrs)
        },
        onClick() {
            if (this.disabled) return
            const menu = this.getMenu()
            this.reset(this.parent as MenuItemContainer, menu)
            // Without a listener the prop can't follow a click, and `expanded` means always open
            const staysOpen = this.expanded && !this.$.vnode.props?.['onUpdate:expanded']
            this.newExpanded = staysOpen || !this.newExpanded
            this.$emit('update:expanded', this.newExpanded)
            if (menu && menu.activable) {
                this.deactivateOthers()
                this.newActive = true
                this.$emit('update:modelValue', this.newActive)
            }
        },
        onKeydown(event: KeyboardEvent) {
            if (this.isButton) clickWithKey(event, this.disabled)
        },
        /*
         * Deactivates the items of the other submenus, which `reset` leaves
         * alone. The items that contain this one keep their state.
         */
        deactivateOthers() {
            const deactivate = (items: IMenuItem[], except: MenuItemContainer) => {
                items.forEach((item) => {
                    if (item === except) return
                    deactivate(item.menuItems, except)
                    if (!item.newActive) return
                    item.newActive = false
                    item.$emit('update:modelValue', false)
                })
            }
            let child = this.parent as MenuItemContainer
            while (child && !child.$data._isMenu) {
                const container = child.parent as MenuItemContainer
                if (container) deactivate(container.menuItems, child)
                child = container
            }
        },
        reset(parent: MenuItemContainer | null, menu: MenuInstance | null) {
            if (parent == null) {
                return
            }
            parent.menuItems.forEach((item) => {
                if (item !== this) {
                    this.reset(item, menu)
                    if (
                        !parent.$data._isMenu ||
                        (parent.$data._isMenu && (parent as MenuInstance).accordion)
                    ) {
                        item.newExpanded = false
                        item.$emit('update:expanded', item.newExpanded)
                    }
                    if (menu && menu.activable) {
                        item.newActive = false
                        item.$emit('update:modelValue', item.newActive)
                    }
                }
            })
        },
        getMenu() {
            let parent = this.parent as MenuItemContainer
            while (parent && !parent.$data._isMenu) {
                parent = parent.parent as MenuItemContainer
            }
            return parent as MenuInstance | null
        },
    },
    mounted() {
        // already unmounting: rendered and removed in the same flush (#4402)
        if (isUnmounting(this)) return
        if (this.parent) {
            ;(this.parent as MenuItemContainer).appendMenuItem(this)
        }
    },
    beforeUnmount() {
        markUnmounting(this)
        if (this.parent) {
            ;(this.parent as MenuItemContainer).removeMenuItem(this)
        }
    },
})
</script>
