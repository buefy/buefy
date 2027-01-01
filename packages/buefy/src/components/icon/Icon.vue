<template>
    <span :class="iconPartClass">
        <component v-if="iconDrawn" :is="iconDrawn.render()" />
        <svg
            v-else-if="isSvgAlias"
            :viewBox="resolvedAliasSvg.viewBox || '0 0 24 24'"
            xmlns="http://www.w3.org/2000/svg"
            :class="customClass"
            aria-hidden="true">
            <path fill="currentColor" :d="resolvedAliasSvg.path" />
        </svg>
        <component
            v-else-if="isComponentAlias"
            :is="resolvedAliasComponent.component"
            :icon="resolvedAliasComponent.icon"
            :class="customClass" />
        <i v-else-if="!useIconComponent" :class="[newPack, newIcon, newCustomSize, customClass]" />
        <component
            v-else
            :is="useIconComponent"
            :icon="[newPack, newIcon]"
            :size="newCustomSize"
            :class="[customClass]" />
    </span>
</template>

<script lang="ts">
import { defineComponent, warn } from 'vue'
import type { PropType } from 'vue'

import type { ComponentIconAlias, CssIconAlias, IconPack, SvgIconAlias } from '../../utils/config'
import { getConfig } from '../../utils/appConfig'
import { buefyClass } from '../../utils/cssAdapter'
import type { CssRootPart, PartState } from '../../utils/cssAdapter'
import { getIconPack, type InternalIconPack } from '../../utils/icons'
import { resolveAlias } from '../../utils/iconAliases'
import { iconHook } from '../../utils/iconHook'
import type { DrawnIcon } from '../../utils/iconHook'
import type { IconMeaning } from '../../utils/iconAdapters'

/**
 * Shows one icon in Bulma's `icon` box, with its size and color.
 *
 * @remarks
 * First the adapters of the `icons` option are asked. The code that draws what they answer is
 * not imported here, see `iconHook.ts`.
 * Where they have no answer, the aliases, `component` and the icon packs draw it.
 * The icon is decoration: an app that needs a name for it sets `role="img"` and `aria-label`.
 */

export default defineComponent({
    name: 'BIcon',
    props: {
        type: [String, Object],
        component: String,
        pack: String,
        icon: {
            type: String,
            required: false,
            default: undefined,
        },
        /** Key into IconAliases (e.g. "chevronLeft"). Takes precedence over icon/pack. */
        alias: String,
        /**
         * One of Buefy's own icons by what it means, such as `close`. Needs no `icon`. With an
         * `icon`, it only counts while that is the Material Design name of the meaning: another
         * name is the choice of the app.
         */
        meaning: String as PropType<IconMeaning>,
        size: String,
        customSize: String,
        customClass: String,
        both: Boolean, // This is used internally to show both MDI and FA icon
        /** Only for components of Buefy, see `getRootPartAttrs()`. */
        cssPart: Object as PropType<CssRootPart>,
    },
    computed: {
        iconPartClass(): unknown {
            return this.buefyClass(this.cssPart ?? 'icon', [
                'icon',
                this.newType,
                this.size,
                this.iconDrawn?.boxClasses,
            ])
        },
        /** What an adapter answered. Its name starts with `icon`, not to meet one of an app. */
        iconDrawn(): DrawnIcon | undefined {
            const { icons } = getConfig(this.$.appContext)
            return icons ? iconHook.draw?.(icons, this) : undefined
        },
        /**
         * The Material Design name for `meaning` alone, which the icon packs know.
         *
         * @remarks
         * The list of meanings comes with the code for options (`iconHook.ts`). An app that uses
         * single components and never sets options doesn't have it, and would get an empty icon
         * without a word. Vue only prints the warning in development.
         */
        iconMeaningName(): string {
            if (this.icon || !this.meaning) return ''
            if (!iconHook.nameOf) {
                warn(
                    'The `meaning` prop of BIcon needs the options of Buefy: add `app.use(BuefyOptions)`.',
                )
            }
            return iconHook.nameOf?.(this.meaning) || ''
        },
        resolvedAlias() {
            const alias =
                this.alias ??
                (!this.icon && this.meaning ? iconHook.aliasOf?.(this.meaning) : undefined)
            if (!alias) return null
            return resolveAlias(alias, this.$.appContext) ?? null
        },
        isSvgAlias(): boolean {
            return this.resolvedAlias?.type === 'svg'
        },
        isComponentAlias(): boolean {
            return this.resolvedAlias?.type === 'component'
        },
        // Typed accessors used in the template
        resolvedAliasSvg(): SvgIconAlias {
            return this.resolvedAlias as SvgIconAlias
        },
        resolvedAliasComponent(): ComponentIconAlias {
            return this.resolvedAlias as ComponentIconAlias
        },
        /*
         * An alias for an icon of a pack: it is rendered like `icon` and `pack`.
         */
        cssAlias(): CssIconAlias | null {
            return this.resolvedAlias?.type === 'css' ? this.resolvedAlias : null
        },
        iconConfig() {
            // the type of an icon pack in the published types has no `undefined`
            return getIconPack(getConfig(this.$.appContext), this.newPack) as IconPack
        },
        iconPrefix() {
            if (this.iconConfig && this.iconConfig.iconPrefix) {
                return this.iconConfig.iconPrefix
            }
            return ''
        },
        /*
         * Internal icon name based on the pack.
         * If pack is 'fa', gets the equivalent FA icon name of the MDI,
         * internal icons are always MDI.
         */
        newIcon() {
            if (this.cssAlias) return `${this.iconPrefix}${this.cssAlias.icon}`
            return `${this.iconPrefix}${this.getEquivalentIconOf(this.icon ?? this.iconMeaningName)}`
        },
        newPack() {
            return this.cssAlias?.pack || this.pack || getConfig(this.$.appContext).defaultIconPack
        },
        newType() {
            if (!this.type) return

            let splitType: string[] = []
            if (typeof this.type === 'string') {
                splitType = this.type.split('-')
            } else {
                for (const key in this.type) {
                    if (this.type[key]) {
                        splitType = key.split('-')
                        break
                    }
                }
            }
            if (splitType.length <= 1) return

            const [, ...type] = splitType
            return `has-text-${type.join('-')}`
        },
        newCustomSize() {
            return this.customSize || this.customSizeByPack
        },
        customSizeByPack() {
            if (this.iconConfig && this.iconConfig.sizes) {
                if (this.size && this.iconConfig.sizes[this.size] !== undefined) {
                    return this.iconConfig.sizes[this.size]
                } else if (this.iconConfig.sizes.default) {
                    return this.iconConfig.sizes.default
                }
            }
            return null
        },
        useIconComponent() {
            return this.component || getConfig(this.$.appContext).defaultIconComponent
        },
    },
    methods: {
        buefyClass,
        /** For the `cssAdapter` option. */
        getPartState(): PartState<'icon'> {
            return {
                type: this.type,
                size: this.size,
                stroke: !!this.iconDrawn?.stroke,
                spinning: !!this.iconDrawn?.spinning,
            }
        },
        /*
         * Equivalent icon name of the MDI.
         */
        getEquivalentIconOf(value: string) {
            // Only one of Buefy's own icons is translated: with `both`, or `meaning` alone
            if (!this.both && !this.iconMeaningName) {
                return value
            }

            if (this.iconConfig == null) {
                return value
            }
            const maybeInternal = this.iconConfig as Partial<InternalIconPack>
            if (
                maybeInternal &&
                maybeInternal.internalIcons &&
                maybeInternal.internalIcons[value]
            ) {
                return maybeInternal.internalIcons[value]
            }
            return value
        },
    },
})
</script>
