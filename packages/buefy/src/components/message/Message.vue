<template>
    <transition name="fade">
        <article v-show="isActive" :class="rootPartClass">
            <header
                v-if="$slots.header || title"
                :class="buefyClass('message.header', 'message-header')">
                <div v-if="$slots.header">
                    <slot name="header" />
                </div>
                <p v-else-if="title">
                    {{ title }}
                </p>
                <button
                    v-if="closable"
                    type="button"
                    :class="buefyClass('message.close', 'delete')"
                    @click="close"
                    :aria-label="ariaCloseLabel ?? buefyTexts.close" />
            </header>
            <section
                :class="buefyClass('message.body', 'message-body')"
                v-if="$slots.default || message">
                <div :class="buefyClass('message.row', 'media')">
                    <div
                        v-if="computedIcon && hasIcon"
                        :class="buefyClass('message.icon-column', 'media-left')">
                        <b-icon
                            :icon="computedIcon"
                            :pack="iconPack"
                            v-bind="iconPartAttrs"
                            both
                            :size="newIconSize" />
                    </div>
                    <div :class="buefyClass('message.content', 'media-content')">
                        <slot>{{ message }}</slot>
                    </div>
                </div>
            </section>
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
import { textsOf, messageTexts } from '../../utils/texts'
import type { BuefyTexts } from '../../utils/texts'
import type { ExtractComponentProps } from '../../utils/helpers'
import MessageMixin from '../../utils/MessageMixin'
import BIcon from '../icon/Icon.vue'
import BProgress from '../progress/Progress.vue'

/**
 * Shows `message` as text, unlike Notification, which takes HTML: older versions ignore the prop,
 * so apps may already pass text from users in it.
 */
const Message = defineComponent({
    name: 'BMessage',
    // In vue/compat mode, INSTANCE_LISTENERS defaults to true and strips
    // event listeners out of $attrs, so `@click` would not reach the root element.
    compatConfig: { INSTANCE_LISTENERS: false },
    components: {
        BIcon,
        BProgress,
    },
    mixins: [MessageMixin],
    props: {
        ariaCloseLabel: String,
    },
    computed: {
        rootPartClass(): CssClasses {
            return this.buefyClass('message', ['message', this.type, this.size])
        },
        iconPartAttrs() {
            return getRootPartAttrs(this, 'message.icon', this.type)
        },
        progressPartAttrs() {
            return getRootPartAttrs(this, 'message.progress', 'auto-close-progress')
        },
        buefyTexts(): BuefyTexts['message'] {
            return textsOf(getConfig(this.$.appContext), 'message', messageTexts)
        },
    },
    methods: { buefyClass },
})

export type MessageProps = ExtractComponentProps<typeof Message>

export default Message
</script>
