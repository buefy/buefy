<template>
    <teleport v-if="isReady" :to="correctParent">
        <transition :enter-active-class="transition.enter" :leave-active-class="transition.leave">
            <div
                ref="notice"
                v-show="isActive"
                class="snackbar"
                :class="[type, position]"
                @mouseenter="pause"
                @mouseleave="removePause"
                :role="actionText ? 'alertdialog' : 'alert'"
                v-bind="noticeAttrs">
                <template v-if="$slots.default">
                    <slot />
                </template>
                <template v-else>
                    <!-- eslint-disable-next-line vue/no-v-html -->
                    <div class="text" v-html="message" />
                </template>
                <div
                    v-if="cancelText"
                    class="action is-light is-cancel"
                    @click="
                        isActive &&
                        ((isPaused = false), (close as (event: MouseEvent) => void)($event))
                    ">
                    <button class="button">
                        {{ cancelText }}
                    </button>
                </div>
                <div v-if="actionText" class="action" @click="action" :class="type">
                    <button class="button">
                        {{ actionText }}
                    </button>
                </div>
            </div>
        </transition>
    </teleport>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { PropType } from 'vue'
import { currentConfig, getConfig } from '../../utils/appConfig'
import { snackbarTexts, textsOf } from '../../utils/texts'
import type { ExtractComponentProps } from '../../utils/helpers'
import NoticeMixin from '../../utils/NoticeMixin'

const Snackbar = defineComponent({
    name: 'BSnackbar',
    // In vue/compat mode, these default to true and strip listeners, class and
    // style out of $attrs, which the template binds to the notice element.
    compatConfig: { INSTANCE_LISTENERS: false, INSTANCE_ATTRS_CLASS_STYLE: false },
    mixins: [NoticeMixin],
    inheritAttrs: false,
    props: {
        actionText: {
            type: String,
            default: () => textsOf(currentConfig(), 'snackbar', snackbarTexts).action,
        },
        onAction: {
            type: Function as PropType<() => void>,
            default: () => {},
        },
        cancelText: {
            type: String,
            default: null,
        },
    },
    data() {
        return {
            newDuration: this.duration || getConfig(this.$.appContext).defaultSnackbarDuration,
        }
    },
    methods: {
        /*
         * Click listener.
         * Call action prop before closing (from Mixin).
         */
        action() {
            // ignore repeated clicks while it is closing (leave transition)
            if (!this.isActive) return
            this.onAction()
            // close although the mouse is over it, like the Cancel button in the template
            this.isPaused = false
            this.close()
        },
    },
})

export type SnackbarProps = ExtractComponentProps<typeof Snackbar>

export default Snackbar
</script>
