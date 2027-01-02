<template>
    <teleport v-if="isReady" :to="correctParent">
        <transition :enter-active-class="transition.enter" :leave-active-class="transition.leave">
            <div
                ref="notice"
                v-show="isActive"
                :class="rootPartClass"
                @mouseenter="pause"
                @mouseleave="removePause"
                :role="actionText ? 'alertdialog' : 'alert'"
                :id="$slots.default ? getNameId() : undefined"
                :aria-labelledby="getNameId()"
                v-bind="noticeAttrs">
                <template v-if="$slots.default">
                    <slot />
                </template>
                <template v-else>
                    <!-- eslint-disable-next-line vue/no-v-html -->
                    <div :class="textPartClass" :id="getNameId()" v-html="message" />
                </template>
                <div
                    v-if="cancelText"
                    :class="buefyClass('snackbar.action', 'action is-light is-cancel', true)"
                    @click="
                        isActive &&
                        ((isPaused = false), (close as (event: MouseEvent) => void)($event))
                    ">
                    <button :class="buefyClass('snackbar.button', 'button', true)">
                        {{ cancelText }}
                    </button>
                </div>
                <div
                    v-if="actionText"
                    :class="buefyClass('snackbar.action', ['action', type], false)"
                    @click="action">
                    <button :class="buefyClass('snackbar.button', 'button', false)">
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
import { createId } from '../../utils/createId'
import type { CssClasses } from '../../utils/cssAdapter'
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
            _nameId: undefined as string | undefined,
        }
    },
    computed: {
        rootPartClass(): CssClasses {
            return this.buefyClass('snackbar', ['snackbar', this.type, this.position])
        },
        textPartClass(): CssClasses {
            return this.buefyClass('snackbar.text', 'text')
        },
    },
    methods: {
        /**
         * Id of the element that names an `alertdialog` for screen readers: the message, or the
         * whole snackbar if the message is in the slot, which has no element of its own. Not a
         * computed property, because `$slots` isn't reactive.
         */
        getNameId(): string | undefined {
            if (!this.actionText || this.$attrs['aria-label']) return undefined
            const ownId = this.$slots.default && (this.$attrs.id as string | undefined)
            return ownId || this.$data._nameId
        },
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
    beforeMount() {
        // only runs in the browser, and a snackbar is never a part of the HTML of a server
        this.$data._nameId = createId('b-snackbar')
    },
})

export type SnackbarProps = ExtractComponentProps<typeof Snackbar>

export default Snackbar
</script>
