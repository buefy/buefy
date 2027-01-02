<template>
    <transition :name="animation">
        <article v-show="isActive" :class="rootPartClass">
            <button
                v-if="closable"
                :class="buefyClass('notification.close', 'delete')"
                type="button"
                @click="close"
                :aria-label="ariaCloseLabel ?? buefyTexts.close" />
            <div :class="buefyClass('notification.row', 'media')" v-if="$slots.default || message">
                <div
                    v-if="computedIcon && hasIcon"
                    :class="buefyClass('notification.icon-column', 'media-left')">
                    <b-icon
                        :icon="computedIcon"
                        :pack="iconPack"
                        :size="newIconSize"
                        both
                        v-bind="iconPartAttrs"
                        aria-hidden />
                </div>
                <div :class="buefyClass('notification.content', 'media-content')">
                    <template v-if="$slots.default">
                        <slot />
                    </template>
                    <template v-else>
                        <!-- eslint-disable-next-line vue/no-v-html -->
                        <p :class="buefyClass('notification.text', 'text')" v-html="message" />
                    </template>
                </div>
            </div>
            <b-progress
                v-if="progressBar"
                v-bind="progressPartAttrs"
                :value="remainingTime - 1"
                :max="duration / 1000 - 1"
                :type="type"
                :rounded="false" />
        </article>
    </transition>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { getConfig } from '../../utils/appConfig'
import { buefyClass, getRootPartAttrs } from '../../utils/cssAdapter'
import type { CssClasses } from '../../utils/cssAdapter'
import { textsOf, notificationTexts } from '../../utils/texts'
import type { BuefyTexts } from '../../utils/texts'
import BIcon from '../icon/Icon.vue'
import BProgress from '../progress/Progress.vue'
import type { ExtractComponentProps } from '../../utils/helpers'
import MessageMixin from '../../utils/MessageMixin'

const Notification = defineComponent({
    name: 'BNotification',
    // In vue/compat mode, INSTANCE_LISTENERS defaults to true and strips
    // event listeners out of $attrs, so `@click` would not reach the root element.
    compatConfig: { INSTANCE_LISTENERS: false },
    components: {
        BIcon,
        // directly registers Progress
        // in case Notification is programmatically opened
        BProgress,
    },
    mixins: [MessageMixin],
    props: {
        /** @deprecated Has no effect on this component. Use the default slot or `message`. */
        title: String,
        position: String,
        ariaCloseLabel: String,
        animation: {
            type: String,
            default: 'fade',
        },
    },
    computed: {
        rootPartClass(): CssClasses {
            return this.buefyClass('notification', ['notification', this.type, this.position])
        },
        iconPartAttrs() {
            return getRootPartAttrs(this, 'notification.icon', undefined)
        },
        progressPartAttrs() {
            return getRootPartAttrs(this, 'notification.progress', 'auto-close-progress')
        },
        buefyTexts(): BuefyTexts['notification'] {
            return textsOf(getConfig(this.$.appContext), 'notification', notificationTexts)
        },
    },
    methods: { buefyClass },
})

export type NotificationProps = ExtractComponentProps<typeof Notification>

export default Notification
</script>
