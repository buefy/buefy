<template>
    <transition :name="animation">
        <article v-show="isActive" class="notification" :class="[type, position]">
            <button
                v-if="closable"
                class="delete"
                type="button"
                @click="close"
                :aria-label="ariaCloseLabel ?? buefyTexts.close" />
            <div class="media" v-if="$slots.default || message">
                <div v-if="computedIcon && hasIcon" class="media-left">
                    <b-icon
                        :icon="computedIcon"
                        :pack="iconPack"
                        :size="newIconSize"
                        both
                        aria-hidden />
                </div>
                <div class="media-content">
                    <template v-if="$slots.default">
                        <slot />
                    </template>
                    <template v-else>
                        <!-- eslint-disable-next-line vue/no-v-html -->
                        <p class="text" v-html="message" />
                    </template>
                </div>
            </div>
            <b-progress
                v-if="progressBar"
                class="auto-close-progress"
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
        buefyTexts(): BuefyTexts['notification'] {
            return textsOf(getConfig(this.$.appContext), 'notification', notificationTexts)
        },
    },
})

export type NotificationProps = ExtractComponentProps<typeof Notification>

export default Notification
</script>
