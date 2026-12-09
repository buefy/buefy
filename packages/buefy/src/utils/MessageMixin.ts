import { defineComponent } from 'vue'

export default defineComponent({
    props: {
        modelValue: {
            type: Boolean,
            default: true,
        },
        title: String,
        closable: {
            type: Boolean,
            default: true,
        },
        message: String,
        type: String,
        hasIcon: Boolean,
        size: String,
        icon: String,
        iconPack: String,
        iconSize: String,
        autoClose: {
            type: Boolean,
            default: false,
        },
        duration: {
            type: Number,
            default: 2000,
        },
        progressBar: {
            type: Boolean,
            default: false,
        },
    },
    emits: {
        click: () => true,
        close: () => true,
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        'update:modelValue': (value: boolean) => true,
    },
    data() {
        return {
            isActive: this.modelValue,
            remainingTime: this.duration / 1000, // in seconds
            newIconSize: this.iconSize || this.size || 'is-large',
            timer: undefined as ReturnType<typeof setTimeout> | undefined,
            // per instance, so overlapping messages never lose track of their intervals (#4399)
            progressInterval: undefined as ReturnType<typeof setInterval> | undefined,
            progressResetTimer: undefined as ReturnType<typeof setTimeout> | undefined,
        }
    },
    computed: {
        /*
         * Icon name (MDI) based on type.
         */
        computedIcon() {
            if (this.icon) {
                return this.icon
            }
            switch (this.type) {
                case 'is-info':
                    return 'information'
                case 'is-success':
                    return 'check-circle'
                case 'is-warning':
                    return 'alert'
                case 'is-danger':
                    return 'alert-circle'
                default:
                    return null
            }
        },
    },
    watch: {
        modelValue(value) {
            this.isActive = value
        },
        isActive(value) {
            if (value) {
                this.setAutoClose()
                this.setDurationProgress()
            } else {
                if (this.timer) {
                    clearTimeout(this.timer)
                }
                this.resetDurationProgress()
            }
        },
    },
    methods: {
        /*
         * Close the Message and emit events.
         */
        close() {
            this.isActive = false
            this.resetDurationProgress()
            this.$emit('close')
            this.$emit('update:modelValue', false)
        },
        click() {
            this.$emit('click')
        },
        /*
         * Set timer to auto close message
         */
        setAutoClose() {
            if (this.autoClose) {
                // replace a pending timeout (e.g. from mounted), so unmount can clear it
                if (this.timer) clearTimeout(this.timer)
                this.timer = setTimeout(() => {
                    if (this.isActive) {
                        this.close()
                    }
                }, this.duration)
            }
        },
        setDurationProgress() {
            if (this.progressBar || this.autoClose) {
                this.stopDurationProgress()
                /*
                 * Runs every one second to set the duration passed before
                 * the alert will auto close to show it in the progress bar (Remaining Time)
                 */
                this.progressInterval = setInterval(() => {
                    if (this.remainingTime > 0) {
                        // clamp so durations that aren't whole seconds still reach 0
                        this.remainingTime = Math.max(0, this.remainingTime - 1)
                    } else {
                        this.resetDurationProgress()
                    }
                }, 1000)
            }
        },
        /*
         * Stop the progress countdown (e.g. while a notice is paused on hover).
         * Internal: used by NoticeMixin.pause(), not part of the public API.
         */
        stopDurationProgress() {
            if (this.progressInterval) {
                clearInterval(this.progressInterval)
                this.progressInterval = undefined
            }
        },
        resetDurationProgress() {
            this.stopDurationProgress()
            /*
             * Wait until the component get closed and then reset
             **/
            if (this.progressResetTimer) clearTimeout(this.progressResetTimer)
            this.progressResetTimer = setTimeout(() => {
                this.remainingTime = this.duration / 1000
                this.progressResetTimer = undefined
            }, 100)
        },
    },
    mounted() {
        this.setAutoClose()
    },
    beforeUnmount() {
        if (this.timer) clearTimeout(this.timer)
        this.stopDurationProgress()
        if (this.progressResetTimer) clearTimeout(this.progressResetTimer)
    },
})
