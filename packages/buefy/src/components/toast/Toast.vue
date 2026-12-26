<template>
    <teleport v-if="isReady" :to="correctParent">
        <transition :enter-active-class="transition.enter" :leave-active-class="transition.leave">
            <div
                ref="notice"
                @mouseenter="pause"
                @mouseleave="removePause"
                v-show="isActive"
                class="toast"
                :class="[type, position]"
                :aria-hidden="!isActive"
                role="alert"
                v-bind="noticeAttrs">
                <template v-if="$slots.default">
                    <slot />
                </template>
                <template v-else>
                    <!-- eslint-disable-next-line vue/no-v-html -->
                    <div v-html="message" />
                </template>
            </div>
        </transition>
    </teleport>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import { getConfig } from '../../utils/appConfig'
import type { ExtractComponentProps } from '../../utils/helpers'
import NoticeMixin from '../../utils/NoticeMixin'

const Toast = defineComponent({
    name: 'BToast',
    // In vue/compat mode, these default to true and strip listeners, class and
    // style out of $attrs, which the template binds to the notice element.
    compatConfig: { INSTANCE_LISTENERS: false, INSTANCE_ATTRS_CLASS_STYLE: false },
    mixins: [NoticeMixin],
    inheritAttrs: false,
    data() {
        return {
            newDuration: this.duration || getConfig(this.$.appContext).defaultToastDuration,
        }
    },
})

export type ToastProps = ExtractComponentProps<typeof Toast>

export default Toast
</script>
