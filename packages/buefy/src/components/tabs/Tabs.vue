<template>
    <div :class="buefyClass('tabs', ['b-tabs', mainClasses])">
        <nav
            :class="buefyClass('tabs.nav', ['tabs', navClasses])"
            role="presentation"
            @keydown="manageTablistKeydown">
            <slot name="start" />
            <ul
                v-bind="{ class: buefyClass('tabs.list') }"
                :aria-orientation="vertical ? 'vertical' : 'horizontal'"
                role="tablist">
                <b-tabbed-buttons :update="Object()" v-slot="{ itemId }">
                    <li
                        v-for="childItem in items"
                        :key="childItem.uniqueValue"
                        v-show="childItem.visible"
                        :class="[
                            childItem.headerClass,
                            buefyClass(
                                'tabs.item',
                                {
                                    'is-active': childItem.isActive,
                                    'is-disabled': childItem.disabled,
                                },
                                childItem,
                            ),
                        ]"
                        role="presentation">
                        <b-slot-component
                            :ref="`tabLink${childItem.index}`"
                            v-bind="{ class: buefyClass('tabs.link', undefined, childItem) }"
                            v-if="childItem.$slots.header"
                            :component="childItem"
                            name="header"
                            tag="a"
                            :id="itemId(childItem, 'label')"
                            :tabindex="childItem.isActive ? 0 : -1"
                            role="tab"
                            :aria-controls="itemId(childItem, 'content')"
                            :aria-selected="`${childItem.isActive}`"
                            @focus="currentFocus = childItem.index"
                            @click="childClick(childItem)"
                            @keydown="manageTabKeydown($event, childItem)" />
                        <a
                            :ref="`tabLink${childItem.index}`"
                            v-bind="{ class: buefyClass('tabs.link', undefined, childItem) }"
                            v-else
                            :id="itemId(childItem, 'label')"
                            :tabindex="childItem.isActive ? 0 : -1"
                            role="tab"
                            :aria-controls="itemId(childItem, 'content')"
                            :aria-selected="`${childItem.isActive}`"
                            @focus="currentFocus = childItem.index"
                            @click="childClick(childItem)"
                            @keydown="manageTabKeydown($event, childItem)">
                            <b-icon
                                v-if="childItem.icon"
                                :icon="childItem.icon"
                                :pack="childItem.iconPack"
                                :size="size" />
                            <span>{{ childItem.label }}</span>
                        </a>
                    </li>
                </b-tabbed-buttons>
            </ul>
            <slot name="end" />
        </nav>
        <section
            :class="
                buefyClass('tabs.content', ['tab-content', { 'is-transitioning': isTransitioning }])
            ">
            <slot />
        </section>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { ComponentPublicInstance } from 'vue'

import BIcon from '../icon/Icon.vue'
import { currentConfig } from '../../utils/appConfig'
import { buefyClass } from '../../utils/cssAdapter'
import BTabbedButtons from '../../utils/TabbedButtons'
import TabbedMixin from '../../utils/TabbedMixin'
import { isLaidOutRightToLeft } from '../../utils/direction'
import BSlotComponent from '../../utils/SlotComponent'
import type { TabbedChild } from '../../utils/TabbedTypes'

export default defineComponent({
    name: 'BTabs',
    components: {
        BIcon,
        BSlotComponent,
        BTabbedButtons,
    },
    mixins: [TabbedMixin<TabbedChild>('tab')],
    props: {
        expanded: {
            type: Boolean,
            default: () => {
                return currentConfig().defaultTabsExpanded
            },
        },
        type: {
            type: [String, Object],
            default: () => {
                return currentConfig().defaultTabsType
            },
        },
        animated: {
            type: Boolean,
            default: () => {
                return currentConfig().defaultTabsAnimated
            },
        },
        multiline: Boolean,
    },
    data() {
        return {
            currentFocus: null as number | null,
        }
    },
    computed: {
        mainClasses() {
            return {
                'is-fullwidth': this.expanded,
                'is-vertical': this.vertical,
                'is-multiline': this.multiline,
                [this.position!]: this.position && this.vertical,
            }
        },
        navClasses() {
            return [
                this.type,
                this.size,
                {
                    [this.position!]: this.position && !this.vertical,
                    'is-fullwidth': this.expanded,
                    'is-toggle': this.type === 'is-toggle-rounded',
                },
            ]
        },
    },
    methods: {
        buefyClass,
        giveFocusToTab(tab: HTMLElement | ComponentPublicInstance | ComponentPublicInstance[]) {
            if (Array.isArray(tab)) {
                // Vue ≥ v3.0 < v3.2.25, refs in v-for are stored as a single object,
                // but ≥ v3.2.25, refs in v-for are stored in an array (same as Vue 2)
                tab = tab[0]
                if (tab == null) {
                    return
                }
            }
            if (
                (tab as ComponentPublicInstance).$el &&
                (tab as ComponentPublicInstance).$el.focus
            ) {
                ;(tab as ComponentPublicInstance).$el.focus()
            } else if ((tab as HTMLElement).focus) {
                ;(tab as HTMLElement).focus()
            }
        },
        manageTablistKeydown(event: KeyboardEvent) {
            // Something in the slots has used the key, for example a dropdown. An app can also
            // prevent the keys of the tabs themselves, and they still move.
            const tab = (event.target as Element).closest('[role="tab"]')
            const isOwnTab =
                tab === event.target &&
                tab?.closest('[role="tablist"]')?.parentElement === event.currentTarget
            if (event.defaultPrevented && !isOwnTab) return
            // https://developer.mozilla.org/fr/docs/Web/API/KeyboardEvent/key/Key_Values#Navigation_keys
            const { key } = event
            // the next tab is on the left in right-to-left pages
            const horizontal = isLaidOutRightToLeft(this.$el)
                ? ['Right', 'Left']
                : ['Left', 'Right']
            const [previous, next] = this.vertical ? ['Up', 'Down'] : horizontal
            switch (key) {
                case `Arrow${previous}`:
                case previous: {
                    let prevIdx = this.getPrevItemIdx(this.currentFocus!, true)
                    if (prevIdx === null) {
                        // We try to give focus back to the last visible element
                        prevIdx = this.getPrevItemIdx(Infinity, true)
                    }
                    const prevItem = this.items.find((i) => i.index === prevIdx)
                    if (prevItem && this.$refs[`tabLink${prevIdx}`] && !prevItem.disabled) {
                        this.giveFocusToTab(
                            this.$refs[`tabLink${prevIdx}`] as
                                HTMLElement | ComponentPublicInstance | ComponentPublicInstance[],
                        )
                    }
                    event.preventDefault()
                    break
                }
                case `Arrow${next}`:
                case next: {
                    let nextIdx = this.getNextItemIdx(this.currentFocus!, true)
                    if (nextIdx === null) {
                        // We try to give focus back to the first visible element
                        nextIdx = this.getNextItemIdx(-1, true)
                    }
                    const nextItem = this.items.find((i) => i.index === nextIdx)
                    if (nextItem && this.$refs[`tabLink${nextIdx}`] && !nextItem.disabled) {
                        this.giveFocusToTab(
                            this.$refs[`tabLink${nextIdx}`] as
                                HTMLElement | ComponentPublicInstance | ComponentPublicInstance[],
                        )
                    }
                    event.preventDefault()
                    break
                }
            }
        },

        manageTabKeydown(event: KeyboardEvent, childItem: TabbedChild) {
            // https://developer.mozilla.org/fr/docs/Web/API/KeyboardEvent/key/Key_Values#Navigation_keys
            const { key } = event
            switch (key) {
                case ' ':
                case 'Space':
                case 'Spacebar':
                case 'Enter': {
                    this.childClick(childItem)
                    event.preventDefault()
                    break
                }
            }
        },
    },
})
</script>
