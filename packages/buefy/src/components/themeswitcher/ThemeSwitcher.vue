<template>
    <div
        :class="buefyClass('theme-switcher', ['b-theme-switcher', rootClasses])"
        :role="rootRole"
        :aria-label="rootRole ? label : undefined">
        <slot
            v-if="$slots.default"
            :theme="theme"
            :set-theme="pick"
            :themes="options"
            :disabled="disabled" />

        <template v-else-if="variant === 'icons'">
            <span
                v-for="option in options"
                :key="option.value"
                :class="buefyClass('theme-switcher.option', 'b-theme-switcher-option')">
                <input
                    v-model="checkedTheme"
                    :class="buefyClass('theme-switcher.input', 'b-theme-switcher-input')"
                    type="radio"
                    form=""
                    autocomplete="off"
                    :name="name"
                    :value="option.value"
                    :disabled="disabled || undefined"
                    :aria-label="option.label"
                    :title="option.label" />
                <theme-switcher-icon
                    class="b-theme-switcher-icon"
                    :option="option"
                    v-bind="getIconAttrs()" />
            </span>
        </template>

        <template v-else-if="variant === 'toggle' && pair.length > 1">
            <theme-switcher-icon :option="pair[0]" v-bind="getIconAttrs()" />
            <b-switch
                :model-value="shownInPair"
                :false-value="pair[0].value"
                :true-value="pair[1].value"
                :type="type"
                :size="size"
                :disabled="disabled"
                :title="pair[1].label"
                @update:model-value="pick">
                <theme-switcher-icon :option="pair[1]" v-bind="getIconAttrs()" />
                <span :class="buefyClass('theme-switcher.hidden-label', 'is-sr-only')">{{
                    pair[1].label
                }}</span>
            </b-switch>
        </template>

        <b-button
            v-else-if="variant === 'swap' && pair.length > 1"
            :type="type"
            :size="size"
            :disabled="disabled"
            :aria-label="pair[1].label"
            :aria-pressed="isSwapped ? 'true' : 'false'"
            :title="pair[1].label"
            @click="pick(pair[isSwapped ? 0 : 1].value)">
            <theme-switcher-icon :option="pair[isSwapped ? 1 : 0]" v-bind="getIconAttrs()" />
        </b-button>

        <div
            v-else-if="variant === 'buttons'"
            :class="buefyClass('theme-switcher.buttons', 'field has-addons')">
            <b-radio-button
                v-for="option in options"
                :key="option.value"
                v-model="checkedTheme"
                :native-value="option.value"
                :name="name"
                :type="type"
                :size="size"
                :disabled="disabled">
                <theme-switcher-icon :option="option" v-bind="getIconAttrs()" />
                <span>{{ option.label }}</span>
            </b-radio-button>
        </div>

        <template v-else-if="variant === 'radio'">
            <b-radio
                v-for="option in options"
                :key="option.value"
                v-model="checkedTheme"
                :native-value="option.value"
                :name="name"
                :type="type"
                :size="size"
                :disabled="disabled">
                <theme-switcher-icon :option="option" v-bind="getIconAttrs()" />
                <span>{{ option.label }}</span>
            </b-radio>
        </template>

        <b-dropdown
            v-else-if="variant === 'dropdown'"
            ref="dropdown"
            :position="position"
            :disabled="disabled"
            :trap-focus="false"
            :trigger-tabindex="-1"
            :render-on-open="false"
            @active-change="moveFocus"
            @focusout="closeOnLeave">
            <template #trigger="{ active }">
                <b-button
                    ref="trigger"
                    :type="type"
                    :size="size"
                    :disabled="disabled"
                    :aria-label="buefyTriggerLabel"
                    :aria-expanded="active ? 'true' : 'false'">
                    <theme-switcher-icon :option="shownOption" v-bind="getIconAttrs()" />
                    <span>{{ shownOption.label }}</span>
                    <b-icon alias="menuDown" size="is-small" aria-hidden="true" />
                </b-button>
            </template>
            <div
                ref="menu"
                :class="buefyClass('theme-switcher.menu', 'b-theme-switcher-menu')"
                role="radiogroup"
                :aria-label="label"
                @click="closeOnClick"
                @keydown.enter="closeMenu">
                <b-radio
                    v-for="option in options"
                    :key="option.value"
                    v-model="checkedTheme"
                    :native-value="option.value"
                    :name="name"
                    :type="type"
                    :size="size"
                    :disabled="disabled">
                    <theme-switcher-icon :option="option" v-bind="getIconAttrs()" />
                    <span>{{ option.label }}</span>
                </b-radio>
            </div>
        </b-dropdown>
    </div>
</template>

<script lang="ts">
import { defineComponent, markRaw, type ComponentPublicInstance, type PropType } from 'vue'

import { currentConfig, getConfig } from '../../utils/appConfig'
import type { BuefyConfig, ThemeSwitcherTheme } from '../../utils/config'
import { buefyClass } from '../../utils/cssAdapter'
import { fillText, textsOf, themeSwitcherTexts } from '../../utils/texts'
import type { BuefyTexts } from '../../utils/texts'
import { isUnmounting, markUnmounting } from '../../utils/unmountGuard'
import BButton from '../button/Button.vue'
import BDropdown from '../dropdown/Dropdown.vue'
import BIcon from '../icon/Icon.vue'
import BRadio from '../radio/Radio.vue'
import BRadioButton from '../radio/RadioButton.vue'
import BSwitch from '../switch/Switch.vue'
import ThemeSwitcherIcon, { type ThemeSwitcherOption } from './ThemeSwitcherIcon'
import { applyTheme, currentTheme, readTheme, storeTheme, SYSTEM } from './themeState'

const VARIANTS = ['icons', 'toggle', 'swap', 'buttons', 'radio', 'dropdown'] as const

export type ThemeSwitcherVariant = (typeof VARIANTS)[number]

export type { ThemeSwitcherTheme }

/*
 * About the `icons` variant: the invisible input covers the whole option, so that it
 * gets the clicks. `BNavbarItem` closes the mobile menu when most other elements are
 * clicked. The empty `form` keeps the input out of the data of a surrounding form.
 *
 * About the `dropdown` variant: the keyboard can't pick a `BDropdownItem`, so the menu
 * holds radio inputs.
 */

/**
 * The older options have an English text by default, unlike the ones of other components. So they
 * only count as set by the app if they differ from it. An app that sets one to exactly that text
 * gets the one from `texts`.
 */
const labelsOf = (config: BuefyConfig): BuefyTexts['themeSwitcher'] => {
    const texts = textsOf(config, 'themeSwitcher', themeSwitcherTexts)
    const pick = (option: string, key: 'label' | 'light' | 'dark' | 'system') =>
        option == null || option === themeSwitcherTexts[key] ? texts[key] : option
    return {
        label: pick(config.defaultThemeSwitcherLabel, 'label'),
        light: pick(config.defaultThemeSwitcherLightLabel, 'light'),
        dark: pick(config.defaultThemeSwitcherDarkLabel, 'dark'),
        system: pick(config.defaultThemeSwitcherSystemLabel, 'system'),
        button: texts.button,
    }
}

let mountedSwitches = 0
let lastId = 0
// Key with a stored name that no switch on the page has listed so far
let unknownKey: string | undefined

export default defineComponent({
    name: 'BThemeSwitcher',
    components: { BButton, BDropdown, BIcon, BRadio, BRadioButton, BSwitch, ThemeSwitcherIcon },
    props: {
        modelValue: String,
        themes: {
            type: Array as PropType<(string | ThemeSwitcherTheme)[]>,
            default: () => currentConfig().defaultThemeSwitcherThemes,
            validator: (themes: unknown[]) => themes.length > 1,
        },
        variant: {
            type: String as PropType<ThemeSwitcherVariant>,
            default: 'icons',
            validator: (value: ThemeSwitcherVariant) => VARIANTS.indexOf(value) >= 0,
        },
        storageKey: {
            type: String,
            default: 'theme',
        },
        label: {
            type: String,
            default: () => labelsOf(currentConfig()).label,
        },
        iconPack: String,
        type: String,
        size: String,
        /* Side of the menu of the `dropdown` variant, see `BDropdown` */
        position: String,
        disabled: Boolean,
    },
    emits: {
        /* eslint-disable @typescript-eslint/no-unused-vars */
        'update:modelValue': (value: string) => true,
        change: (value: string) => true,
        /* eslint-enable @typescript-eslint/no-unused-vars */
    },
    data() {
        return {
            // All are set in `mounted()`, so that the first render matches the server's
            isReady: false,
            name: undefined as string | undefined,
            isSystemDark: false,
            systemDark: undefined as MediaQueryList | undefined,
        }
    },
    computed: {
        theme(): string {
            if (this.isReady && currentTheme.value) return currentTheme.value
            return this.isKnown(this.modelValue) ? this.modelValue! : SYSTEM
        },
        buefyTexts(): BuefyTexts['themeSwitcher'] {
            return labelsOf(getConfig(this.$.appContext))
        },
        options(): ThemeSwitcherOption[] {
            const builtIn: Record<string, { label: string; alias: string }> = {
                light: { label: this.buefyTexts.light, alias: 'themeLight' },
                dark: { label: this.buefyTexts.dark, alias: 'themeDark' },
                [SYSTEM]: { label: this.buefyTexts.system, alias: 'themeSystem' },
            }
            return this.themes.map((theme) => {
                const { value, label, icon, iconPack }: ThemeSwitcherTheme =
                    typeof theme === 'string' ? { value: theme } : theme
                return {
                    value,
                    label: label ?? builtIn[value]?.label ?? value,
                    iconProps: icon
                        ? { icon, pack: iconPack ?? this.iconPack }
                        : { alias: builtIn[value]?.alias ?? 'themeCustom' },
                }
            })
        },
        /*
         * The two themes of `toggle` and `swap`. The system theme only takes part
         * if there is no other second one.
         */
        pair(): ThemeSwitcherOption[] {
            const own = this.options.filter(({ value }) => value !== SYSTEM)
            return (own.length > 1 ? own : this.options).slice(0, 2)
        },
        shownInPair(): string {
            return this.shownIn(this.pair)
        },
        isSwapped(): boolean {
            return this.shownInPair === this.pair[1].value
        },
        buefyTriggerLabel(): string {
            return fillText(this.buefyTexts.button, {
                label: this.label,
                theme: this.shownOption.label,
            })
        },
        shownOption(): ThemeSwitcherOption {
            const shown = this.shownIn(this.options)
            return (
                this.options.find(({ value }) => value === shown) ?? {
                    value: shown,
                    label: shown,
                    iconProps: { alias: 'themeCustom' },
                }
            )
        },
        checkedTheme: {
            get(): string {
                return this.shownIn(this.options)
            },
            set(value: string) {
                this.pick(value)
            },
        },
        /*
         * Everything that causes new radio inputs or a new name
         */
        radios(): unknown[] {
            return [this.name, this.variant, this.options]
        },
        rootRole() {
            if (this.$slots.default) return 'group'
            return ['icons', 'buttons', 'radio'].indexOf(this.variant) >= 0
                ? 'radiogroup'
                : undefined
        },
        rootClasses() {
            if (this.$slots.default) return undefined
            const classes = [`is-${this.variant}`]
            // The parts of the other variants have their own colors and sizes
            if (this.variant === 'icons') {
                if (this.type) classes.push(this.type)
                if (this.size) classes.push(this.size)
                if (this.disabled) classes.push('is-disabled')
            }
            return classes
        },
    },
    watch: {
        radios: {
            handler: 'detachRadios',
            flush: 'post',
        },
        modelValue(value: unknown) {
            if (this.isKnown(value) && value !== this.theme) this.setTheme(value as string)
        },
        theme: {
            handler(value: string) {
                if (value !== this.modelValue) this.$emit('update:modelValue', value)
            },
            // So that `v-model` is up to date when `change` is emitted
            flush: 'sync',
        },
    },
    methods: {
        buefyClass,
        getIconAttrs() {
            return { content: this.$slots.icon, owner: this }
        },
        isKnown(value: unknown): boolean {
            return value === SYSTEM || this.options.some((option) => option.value === value)
        },
        /*
         * The theme to mark as selected in a list. If the list lacks the system theme,
         * that is the one the system resolves to.
         */
        shownIn(list: { value: string }[]): string {
            if (this.theme !== SYSTEM || list.some(({ value }) => value === SYSTEM)) {
                return this.theme
            }
            return this.isSystemDark ? 'dark' : 'light'
        },
        /*
         * A choice of the user.
         */
        pick(value: string) {
            if (this.disabled || !this.isKnown(value) || value === this.theme) return
            this.setTheme(value)
            this.$emit('change', value)
        },
        setTheme(value: string) {
            applyTheme(value)
            storeTheme(this.storageKey, value)
            unknownKey = undefined
            currentTheme.value = value
        },
        /*
         * Decides which choice wins when the page has no other switch yet.
         */
        restoreTheme() {
            const stored = readTheme(this.storageKey)
            const previous = currentTheme.value
            const theme = [
                stored,
                this.modelValue,
                // Working storage without a choice means that there is none
                stored === undefined ? previous : undefined,
            ].find((value) => value != null && this.isKnown(value))

            unknownKey = stored && !this.isKnown(stored) ? this.storageKey : undefined
            // The app may have set `data-theme` itself, so remove only what a switch set
            const isSetBySwitch = previous != null && previous !== SYSTEM
            if ((theme && theme !== SYSTEM) || isSetBySwitch) applyTheme(theme ?? SYSTEM)
            currentTheme.value = theme ?? SYSTEM
        },
        /*
         * Keeps the inputs of `BRadio`, which can't pass `form` on, out of the data of a form.
         */
        detachRadios() {
            this.$el
                .querySelectorAll(`input[name="${this.name}"]:not([form])`)
                .forEach((input: Element) => input.setAttribute('form', ''))
        },
        updateSystemDark() {
            this.isSystemDark = !!this.systemDark?.matches
        },
        closeMenu() {
            // Only called from inside the dropdown
            ;(this.$refs.dropdown as InstanceType<typeof BDropdown>).isActive = false
        },
        /*
         * Arrow keys only click the input. `BRadio` stops that, so the menu stays open for them.
         */
        closeOnClick(event: MouseEvent) {
            if ((event.target as Element).closest('.b-radio, .radio')) this.closeMenu()
        },
        closeOnLeave(event: FocusEvent) {
            const next = event.relatedTarget as Node | null
            if (next && !this.$el.contains(next)) this.closeMenu()
        },
        async moveFocus(isOpen: boolean) {
            const menu = this.$refs.menu as HTMLElement
            if (isOpen) {
                await this.$nextTick()
                const input = menu.querySelector('input:checked') ?? menu.querySelector('input')
                ;(input as HTMLElement | null)?.focus()
                return
            }
            // in a custom element, the document only knows that the focus is somewhere in there
            const { activeElement } = menu.getRootNode() as Document | ShadowRoot
            if (menu.contains(activeElement)) {
                ;((this.$refs.trigger as ComponentPublicInstance).$el as HTMLElement).focus()
            }
        },
    },
    mounted() {
        // already unmounting: rendered and removed in the same flush (#4402)
        if (isUnmounting(this)) return
        // A stored name that the switches before this one didn't list
        const isUnknown = !!unknownKey && unknownKey === this.storageKey
        if (mountedSwitches === 0 || isUnknown) this.restoreTheme()
        mountedSwitches++
        if (typeof window.matchMedia === 'function') {
            this.systemDark = markRaw(window.matchMedia('(prefers-color-scheme: dark)'))
            this.systemDark.addEventListener('change', this.updateSystemDark)
            this.updateSystemDark()
        }
        this.name = `b-theme-switcher-${++lastId}`
        this.isReady = true
    },
    beforeUnmount() {
        markUnmounting(this)
        if (!this.isReady) return
        mountedSwitches--
        this.systemDark?.removeEventListener('change', this.updateSystemDark)
    },
})
</script>
