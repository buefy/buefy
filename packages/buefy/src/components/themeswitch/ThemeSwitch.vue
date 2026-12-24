<template>
    <div
        class="b-theme-switch"
        :class="[size, { 'is-disabled': disabled }]"
        role="radiogroup"
        :aria-label="label">
        <span v-for="option in options" :key="option.value" class="b-theme-switch-option">
            <input
                v-model="checkedTheme"
                class="b-theme-switch-input"
                type="radio"
                form=""
                autocomplete="off"
                :name="name"
                :value="option.value"
                :disabled="disabled || undefined"
                :aria-label="option.label"
                :title="option.label" />
            <b-icon
                class="b-theme-switch-icon"
                aria-hidden="true"
                :alias="option.icon ? undefined : option.alias"
                :icon="option.icon"
                :pack="iconPack"
                size="is-small" />
        </span>
    </div>
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue'

import config from '../../utils/config'
import { isUnmounting, markUnmounting } from '../../utils/unmountGuard'
import BIcon from '../icon/Icon.vue'
import { applyTheme, currentTheme, isTheme, readTheme, storeTheme, type Theme } from './themeState'

/*
 * About the template: the invisible input covers the whole option, so that it gets
 * the clicks. `BNavbarItem` closes the mobile menu when most other elements are
 * clicked. The empty `form` keeps the input out of the data of a surrounding form.
 */

let mountedSwitches = 0
let lastId = 0

export default defineComponent({
    name: 'BThemeSwitch',
    components: { BIcon },
    props: {
        modelValue: {
            type: String as PropType<Theme>,
            validator: isTheme,
        },
        storageKey: {
            type: String,
            default: 'theme',
        },
        label: {
            type: String,
            default: () => config.defaultThemeSwitchLabel,
        },
        lightLabel: {
            type: String,
            default: () => config.defaultThemeSwitchLightLabel,
        },
        darkLabel: {
            type: String,
            default: () => config.defaultThemeSwitchDarkLabel,
        },
        systemLabel: {
            type: String,
            default: () => config.defaultThemeSwitchSystemLabel,
        },
        lightIcon: String,
        darkIcon: String,
        systemIcon: String,
        iconPack: String,
        size: String,
        disabled: Boolean,
    },
    emits: {
        /* eslint-disable @typescript-eslint/no-unused-vars */
        'update:modelValue': (value: Theme) => true,
        change: (value: Theme) => true,
        /* eslint-enable @typescript-eslint/no-unused-vars */
    },
    data() {
        return {
            // Both are set in `mounted()`, so that the first render matches the server's
            isReady: false,
            name: undefined as string | undefined,
        }
    },
    computed: {
        theme(): Theme {
            if (this.isReady && currentTheme.value) return currentTheme.value
            return isTheme(this.modelValue) ? this.modelValue : 'system'
        },
        checkedTheme: {
            get(): Theme {
                return this.theme
            },
            set(value: Theme) {
                this.setTheme(value)
                this.$emit('change', value)
            },
        },
        options() {
            return [
                {
                    value: 'light',
                    label: this.lightLabel,
                    icon: this.lightIcon,
                    alias: 'themeLight',
                },
                {
                    value: 'dark',
                    label: this.darkLabel,
                    icon: this.darkIcon,
                    alias: 'themeDark',
                },
                {
                    value: 'system',
                    label: this.systemLabel,
                    icon: this.systemIcon,
                    alias: 'themeSystem',
                },
            ]
        },
    },
    watch: {
        modelValue(value: unknown) {
            if (isTheme(value) && value !== this.theme) this.setTheme(value)
        },
        theme: {
            handler(value: Theme) {
                if (value !== this.modelValue) this.$emit('update:modelValue', value)
            },
            // So that `v-model` is up to date when `change` is emitted
            flush: 'sync',
        },
    },
    methods: {
        setTheme(value: Theme) {
            applyTheme(value)
            storeTheme(this.storageKey, value)
            currentTheme.value = value
        },
        /*
         * Decides which choice wins when the page has no other switcher yet.
         */
        restoreTheme() {
            const storage = readTheme(this.storageKey)
            const previous = currentTheme.value
            const theme =
                storage?.stored ??
                (isTheme(this.modelValue) ? this.modelValue : undefined) ??
                // Working storage without a choice means that there is none
                (storage ? undefined : previous) ??
                'system'

            // The app may have set `data-theme` itself, so remove only what a switcher set
            if (theme !== 'system' || (previous && previous !== 'system')) applyTheme(theme)
            currentTheme.value = theme
        },
    },
    mounted() {
        // already unmounting: rendered and removed in the same flush (#4402)
        if (isUnmounting(this)) return
        if (mountedSwitches === 0) this.restoreTheme()
        mountedSwitches++
        this.name = `b-theme-switch-${++lastId}`
        this.isReady = true
    },
    beforeUnmount() {
        markUnmounting(this)
        if (this.isReady) mountedSwitches--
    },
})
</script>
