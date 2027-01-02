import { defineComponent, normalizeClass } from 'vue'
import type { PropType } from 'vue'
import { getConfig } from './appConfig'
import { buefyClass, getAdapters } from './cssAdapter'
import { NOTICE_POSITIONS } from './config'
import type { NoticePosition } from './config'
import { removeElement } from './helpers'
import { isHydrating } from './ssr'
import { isUnmounting, markUnmounting } from './unmountGuard'

// the notice shown in each element, so a queued notice can close the ones it
// replaces (#4404). Kept on `document` under a global symbol, so the separate
// copies of this mixin in per-component bundles share it.
type NoticeRegistry = WeakMap<Element, { displace: () => void }>
const REGISTRY_KEY = Symbol.for('buefy.notices')
function getNotices(): NoticeRegistry {
    const holder = document as Document & { [REGISTRY_KEY]?: NoticeRegistry }
    return (holder[REGISTRY_KEY] ??= new WeakMap())
}

export default defineComponent({
    props: {
        type: {
            type: String,
            default: 'is-dark',
        },
        message: [String, Array] as PropType<string | string[]>,
        duration: Number,
        queue: {
            type: Boolean,
            default: undefined,
        },
        indefinite: {
            type: Boolean,
            default: false,
        },
        pauseOnHover: {
            type: Boolean,
            default: false,
        },
        position: {
            type: String as PropType<NoticePosition>,
            default: 'is-top',
            validator(value: unknown): value is NoticePosition {
                return NOTICE_POSITIONS.indexOf(value as NoticePosition) > -1
            },
        },
        container: String,
    },
    emits: {
        click: () => true,
        close: () => true,
    },
    data() {
        return {
            isActive: false,
            isPaused: false,
            parentTop: null as Element | null,
            parentBottom: null as Element | null,
            // kept because the notice is still needed after its ref is cleared
            noticeElement: null as Element | null,
            // Toast and Snackbar render nothing until this is set. The server has no
            // container to render into, and hydration has to match the server.
            isReady: false,
            newContainer: this.container || getConfig(this.$.appContext).defaultContainerElement,
            timer: undefined as ReturnType<typeof setTimeout> | undefined,
            // host container should override `newDuration`
            newDuration: this.duration || 0,
        }
    },
    computed: {
        /*
         * Attributes for the notice element when a Teleport is the root, which
         * stops Vue from passing them down: `$attrs` and the parent's scoped
         * style id.
         */
        noticeAttrs(): Record<string, unknown> {
            const scopeId = this.$.vnode.scopeId
            return scopeId ? { ...this.$attrs, [scopeId]: '' } : this.$attrs
        },
        correctParent() {
            switch (this.position) {
                case 'is-top-right':
                case 'is-top':
                case 'is-top-left':
                    return this.parentTop!

                case 'is-bottom-right':
                case 'is-bottom':
                case 'is-bottom-left':
                    return this.parentBottom!
                default: {
                    const exhaustiveCheck: never = this.position
                    throw new RangeError(`invalid position: ${exhaustiveCheck}`)
                }
            }
        },
        transition() {
            switch (this.position) {
                case 'is-top-right':
                case 'is-top':
                case 'is-top-left':
                    return {
                        enter: 'fadeInDown',
                        leave: 'fadeOut',
                    }
                case 'is-bottom-right':
                case 'is-bottom':
                case 'is-bottom-left':
                    return {
                        enter: 'fadeInUp',
                        leave: 'fadeOut',
                    }
                default: {
                    const exhaustiveCheck: never = this.position
                    throw new RangeError(`invalid position: ${exhaustiveCheck}`)
                }
            }
        },
    },
    methods: {
        buefyClass,
        /*
         * The element to show in the notice container. Toast and Snackbar have a
         * Teleport to that container as their root, so `$el` isn't the notice
         * there. It marks their place in the parent's template, which Vue would
         * lose if the root itself were moved (#4501).
         */
        getNoticeElement(): Element {
            return this.noticeElement ?? this.$el
        },
        pause() {
            if (this.pauseOnHover && !this.indefinite) {
                this.isPaused = true
                // pause only this notice's own progress (NotificationNotice wraps a
                // BNotification); Toast and Snackbar have no progress interval (#4399)
                const notification = this.$refs.notification as
                    { stopDurationProgress?: () => void } | undefined
                notification?.stopDurationProgress?.()
            }
        },
        removePause() {
            if (this.pauseOnHover && !this.indefinite) {
                this.isPaused = false
                // it can be closing already, after the action of a snackbar
                if (this.isActive) this.close()
            }
        },
        shouldQueue() {
            const queue =
                this.queue !== undefined
                    ? this.queue
                    : getConfig(this.$.appContext).defaultNoticeQueue

            if (!queue) return false

            // a teleported notice is in its container already
            const el = this.getNoticeElement()
            return [this.parentTop!, this.parentBottom!].some((parent) =>
                Array.from(parent.children).some((child) => child !== el),
            )
        },
        click() {
            this.$emit('click')
        },
        close() {
            if (!this.isPaused) {
                clearTimeout(this.timer)
                this.isActive = false
                this.$emit('close')

                // Timeout for the animation complete before destroying
                setTimeout(() => {
                    removeElement(this.getNoticeElement())
                    this.removeEmptyContainers()
                }, 150)
            }
        },

        /*
         * Replaced by a queued notice: leave the page at once, and close even if
         * indefinite or paused, so `close` is emitted and a programmatic notice
         * is unmounted (#4404).
         */
        displace() {
            removeElement(this.getNoticeElement())
            if (!this.isActive) return // already closing
            this.isPaused = false
            this.close()
        },

        /*
         * Remove the notice containers once neither holds a notice (#4404).
         */
        removeEmptyContainers() {
            const top = this.parentTop
            const bottom = this.parentBottom
            if (!top || !bottom) return
            if (top.childElementCount > 0 || bottom.childElementCount > 0) return
            removeElement(top)
            removeElement(bottom)
        },

        timeoutCallback() {
            return this.close()
        },

        showNotice() {
            this.noticeElement = (this.$refs.notice as Element | undefined) ?? null
            const el = this.getNoticeElement()
            const displaced = this.shouldQueue()
                ? Array.from(this.correctParent.children).filter((child) => child !== el)
                : []
            // a Teleport appends its content, but the newest notice goes first
            this.correctParent.insertAdjacentElement('afterbegin', el)
            getNotices().set(el, this)
            this.isActive = true

            if (!this.indefinite) {
                this.timer = setTimeout(() => this.timeoutCallback(), this.newDuration)
            }

            // displace only after this notice is shown: a displaced notice's
            // `onClose` may open another queued notice, which must find and
            // displace this one
            for (const el of displaced) {
                const notice = getNotices().get(el)
                if (notice) notice.displace()
                else removeElement(el)
            }
        },

        setupContainer() {
            this.parentTop = document.querySelector(
                (this.newContainer ? this.newContainer : 'body') + '>.notices.is-top',
            )
            this.parentBottom = document.querySelector(
                (this.newContainer ? this.newContainer : 'body') + '>.notices.is-bottom',
            )

            const isNew = !this.parentTop || !this.parentBottom
            // one of an app without an adapter has no classes of this app yet
            if (!isNew && !getAdapters(this).length) return

            if (!this.parentTop) {
                this.parentTop = document.createElement('div')
            }

            if (!this.parentBottom) {
                this.parentBottom = document.createElement('div')
            }

            if (isNew) {
                const container = document.querySelector(this.newContainer!) || document.body
                container.appendChild(this.parentTop)
                container.appendChild(this.parentBottom)
            }
            this.addContainerClasses(this.parentTop, 'top')
            this.addContainerClasses(this.parentBottom, 'bottom')
        },

        /**
         * All apps and copies of Buefy on the page share the containers, and find them by `notices`
         * and `is-top` or `is-bottom`. So these stay whatever the adapter says, and each app that
         * opens a notice only adds its classes.
         */
        addContainerClasses(container: Element, side: 'top' | 'bottom') {
            const found = ['notices', `is-${side}`]
            const classes = [...found, { 'has-custom-container': !!this.newContainer }]
            const names = normalizeClass([found, this.buefyClass('notices', classes, side)])
            container.classList.add(...names.split(/\s+/))
        },
    },
    beforeMount() {
        this.setupContainer()
        this.isReady = !isHydrating(this)
    },
    mounted() {
        if (isUnmounting(this)) return
        if (this.isReady) {
            this.showNotice()
            return
        }
        // hydrated: render the notice now that it no longer has to match the server
        this.isReady = true
        this.$nextTick(() => {
            if (!isUnmounting(this)) this.showNotice()
        })
    },
    beforeUnmount() {
        markUnmounting(this)
        clearTimeout(this.timer)
    },
    unmounted() {
        this.removeEmptyContainers()
    },
})
