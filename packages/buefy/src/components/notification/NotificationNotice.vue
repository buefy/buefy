<template>
    <b-notification
        v-if="$slots.default != null"
        ref="notification"
        :position="position"
        :model-value="isActive"
        :type="type"
        :message="message"
        :duration="duration"
        v-bind="$attrs"
        @click="click"
        @close="close"
        @mouseenter="pause"
        @mouseleave="removePause">
        <slot />
    </b-notification>
    <b-notification
        v-else
        ref="notification"
        :position="position"
        :model-value="isActive"
        :type="type"
        :message="message"
        :duration="duration"
        v-bind="$attrs"
        @click="click"
        @close="close"
        @mouseenter="pause"
        @mouseleave="removePause" />
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import { getConfig } from '../../utils/appConfig'
import { removeElement } from '../../utils/helpers'
import type { ExtractComponentProps } from '../../utils/helpers'
import NoticeMixin from '../../utils/NoticeMixin'
import BNotification from './Notification.vue'

type NotificationInstance = InstanceType<typeof BNotification>

const NotificationNotice = defineComponent({
    name: 'BNotificationNotice',
    components: { BNotification },
    // In vue/compat mode, INSTANCE_LISTENERS defaults to true and strips
    // event listeners out of $attrs, breaking the v-bind="$attrs" forwarding above.
    compatConfig: { INSTANCE_LISTENERS: false },
    mixins: [NoticeMixin],
    data() {
        return {
            newDuration: this.duration || getConfig(this.$.appContext).defaultNotificationDuration,
        }
    },
    emits: {
        close: () => true,
    },
    methods: {
        close() {
            if (!this.isPaused) {
                clearTimeout(this.timer)
                this.isActive = false
                // not there yet if it closes before `mounted()`, which Vue delays when a component
                // opens it in its own `mounted()`
                const notification = this.$refs.notification as NotificationInstance | undefined
                if (notification) notification.isActive = false
                this.$emit('close')

                // Timeout for the animation complete before destroying
                setTimeout(() => {
                    removeElement(this.$el)
                    this.removeEmptyContainers()
                }, 150)
            }
        },
    },
})

export type NotificationNoticeProps = ExtractComponentProps<typeof NotificationNotice>

export default NotificationNotice
</script>
