<template>
    <div :class="buefyClass('steps', ['b-steps', wrapperClasses])">
        <nav :class="buefyClass('steps.nav', ['steps', mainClasses])">
            <ul :class="buefyClass('steps.list', 'step-items')">
                <b-tabbed-buttons :update="Object()">
                    <li
                        v-for="childItem in items"
                        :key="childItem.uniqueValue"
                        v-show="childItem.visible"
                        :class="getItemPartClass(childItem)">
                        <a
                            :class="
                                buefyClass(
                                    'steps.link',
                                    ['step-link', { 'is-clickable': isItemClickable(childItem) }],
                                    childItem,
                                )
                            "
                            :role="isItemClickable(childItem) ? 'button' : undefined"
                            :tabindex="isItemClickable(childItem) ? 0 : -1"
                            :aria-current="childItem.isActive ? 'step' : undefined"
                            @click="stepClick(childItem)"
                            @keydown.enter.space.prevent="!$event.repeat && stepClick(childItem)">
                            <div :class="buefyClass('steps.marker', 'step-marker', childItem)">
                                <b-icon
                                    v-if="childItem.icon"
                                    :icon="childItem.icon"
                                    :pack="childItem.iconPack"
                                    :size="size" />
                                <span v-else-if="childItem.step">{{ childItem.step }}</span>
                            </div>
                            <div :class="buefyClass('steps.details', 'step-details', childItem)">
                                <span :class="buefyClass('steps.title', 'step-title', childItem)">{{
                                    childItem.label
                                }}</span>
                            </div>
                        </a>
                    </li>
                </b-tabbed-buttons>
            </ul>
        </nav>
        <section
            :class="
                buefyClass('steps.content', [
                    'step-content',
                    { 'is-transitioning': isTransitioning },
                ])
            ">
            <slot />
        </section>
        <b-tabbed-buttons :update="Object()">
            <slot
                name="navigation"
                :previous="navigationProps.previous"
                :next="navigationProps.next">
                <nav
                    v-if="hasNavigation"
                    :class="buefyClass('steps.navigation', 'step-navigation')">
                    <a
                        role="button"
                        :class="getButtonPartClass('previous')"
                        :disabled="navigationProps.previous.disabled || undefined"
                        :aria-disabled="navigationProps.previous.disabled || undefined"
                        :tabindex="navigationProps.previous.disabled ? -1 : 0"
                        @click.prevent="navigationProps.previous.action"
                        @keydown.enter.space.prevent="
                            !$event.repeat && navigationProps.previous.action()
                        "
                        :aria-label="ariaPreviousLabel ?? buefyTexts.previous">
                        <b-icon
                            v-bind="getIconPartAttrs('previous')"
                            :icon="iconPrev"
                            :pack="iconPack"
                            both
                            aria-hidden="true" />
                    </a>
                    <a
                        role="button"
                        :class="getButtonPartClass('next')"
                        :disabled="navigationProps.next.disabled || undefined"
                        :aria-disabled="navigationProps.next.disabled || undefined"
                        :tabindex="navigationProps.next.disabled ? -1 : 0"
                        @click.prevent="navigationProps.next.action"
                        @keydown.enter.space.prevent="
                            !$event.repeat && navigationProps.next.action()
                        "
                        :aria-label="ariaNextLabel ?? buefyTexts.next">
                        <b-icon
                            v-bind="getIconPartAttrs('next')"
                            :icon="iconNext"
                            :pack="iconPack"
                            both
                            aria-hidden="true" />
                    </a>
                </nav>
            </slot>
        </b-tabbed-buttons>
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { PropType } from 'vue'

import BIcon from '../icon/Icon.vue'

import BTabbedButtons from '../../utils/TabbedButtons'
import TabbedMixin from '../../utils/TabbedMixin'
import type { TabbedChild } from '../../utils/TabbedTypes'
import { currentConfig, getConfig } from '../../utils/appConfig'
import { buefyClass, getRootPartAttrs } from '../../utils/cssAdapter'
import { textsOf, stepsTexts } from '../../utils/texts'
import type { BuefyTexts } from '../../utils/texts'
import type { VueClassAttribute } from '../../utils/config'

export interface IStepItem extends TabbedChild {
    type?: VueClassAttribute
    step?: number | string
    clickable?: boolean
}

export const LABEL_POSITIONS = ['bottom', 'right', 'left'] as const
export type LabelPosition = (typeof LABEL_POSITIONS)[number]

export const MOBILE_MODES = ['minimalist', 'compact'] as const
export type MobileMode = (typeof MOBILE_MODES)[number]

export default defineComponent({
    name: 'BSteps',
    components: {
        BIcon,
        BTabbedButtons,
    },
    mixins: [TabbedMixin<IStepItem>('step')],
    props: {
        type: [String, Object] as PropType<VueClassAttribute>,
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
        hasNavigation: {
            type: Boolean,
            default: true,
        },
        labelPosition: {
            type: String as PropType<LabelPosition>,
            validator(value: LabelPosition) {
                return LABEL_POSITIONS.indexOf(value) > -1
            },
            default: 'bottom',
        },
        rounded: {
            type: Boolean,
            default: true,
        },
        mobileMode: {
            type: String as PropType<MobileMode>,
            validator(value: MobileMode) {
                return MOBILE_MODES.indexOf(value) > -1
            },
            default: 'minimalist',
        },
        ariaNextLabel: String,
        ariaPreviousLabel: String,
    },
    computed: {
        buefyTexts(): BuefyTexts['steps'] {
            return textsOf(getConfig(this.$.appContext), 'steps', stepsTexts)
        },
        // Override mixin implementation to always have a value
        activeItem() {
            return (
                this.childItems.filter((i) => i.uniqueValue === this.activeId)[0] || this.items[0]
            )
        },
        wrapperClasses() {
            return [
                this.size,
                {
                    'is-vertical': this.vertical,
                    [this.position!]: this.position && this.vertical,
                },
            ]
        },
        mainClasses() {
            return [
                this.type,
                {
                    'has-label-right': this.labelPosition === 'right',
                    'has-label-left': this.labelPosition === 'left',
                    'is-animated': this.animated,
                    'is-rounded': this.rounded,
                    [`mobile-${this.mobileMode}`]: this.mobileMode !== null,
                },
            ]
        },

        /*
         * Check if previous button is available.
         */
        hasPrev() {
            return this.prevItemIdx !== null
        },

        /*
         * Retrieves the next visible item index
         */
        nextItemIdx() {
            const idx = this.activeItem ? this.activeItem.index : 0
            return this.getNextItemIdx(idx)
        },

        /*
         * Retrieves the next visible item
         */
        nextItem() {
            let nextItem = null
            if (this.nextItemIdx !== null) {
                nextItem = this.items.find((i) => i.index === this.nextItemIdx)
            }
            return nextItem
        },

        /*
         * Retrieves the next visible item index
         */
        prevItemIdx() {
            if (!this.activeItem) {
                return null
            }
            const idx = this.activeItem.index
            return this.getPrevItemIdx(idx)
        },

        /*
         * Retrieves the previous visible item
         */
        prevItem() {
            if (!this.activeItem) {
                return null
            }

            let prevItem = null
            if (this.prevItemIdx !== null) {
                prevItem = this.items.find((i) => i.index === this.prevItemIdx)
            }
            return prevItem
        },

        /*
         * Check if next button is available.
         */
        hasNext() {
            return this.nextItemIdx !== null
        },

        navigationProps() {
            return {
                previous: {
                    disabled: !this.hasPrev,
                    action: this.prev,
                },
                next: {
                    disabled: !this.hasNext,
                    action: this.next,
                },
            }
        },
    },
    methods: {
        buefyClass,
        getItemPartClass(item: IStepItem) {
            const classes = [
                ['step-item', item.type || this.type],
                {
                    'is-active': item.isActive,
                    'is-previous': this.activeItem.index > item.index,
                },
            ]
            return this.buefyClass('steps.item', classes, item, item.headerClass)
        },
        getButtonPartClass(direction: 'previous' | 'next') {
            return this.buefyClass('steps.navigation-button', `pagination-${direction}`, direction)
        },
        getIconPartAttrs(direction: 'previous' | 'next') {
            return getRootPartAttrs(this, 'steps.navigation-icon', undefined, direction)
        },
        /*
         * Return if the step should be clickable or not.
         */
        isItemClickable(stepItem: IStepItem) {
            if (stepItem.clickable === undefined) {
                return stepItem.index < this.activeItem.index
            }
            return stepItem.clickable
        },

        stepClick(stepItem: IStepItem) {
            if (this.isItemClickable(stepItem)) this.childClick(stepItem)
        },

        /*
         * Previous button click listener.
         */
        prev() {
            if (this.hasPrev) {
                this.activeId = this.prevItem!.uniqueValue
            }
        },

        /*
         * Previous button click listener.
         */
        next() {
            if (this.hasNext) {
                this.activeId = this.nextItem!.uniqueValue
            }
        },
    },
})
</script>
