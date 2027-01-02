<template>
    <a
        role="button"
        :class="burgerPartClass"
        :aria-label="buefyTexts.menu"
        :aria-expanded="isOpened || undefined"
        v-bind="$attrs"
        tabindex="0">
        <span aria-hidden="true" />
        <span aria-hidden="true" />
        <span aria-hidden="true" />
        <span aria-hidden="true" />
    </a>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import type { PropType } from 'vue'

import { getConfig } from '../../utils/appConfig'
import { buefyClass } from '../../utils/cssAdapter'
import type { CssClasses, CssRootPart } from '../../utils/cssAdapter'
import { textsOf, navbarTexts } from '../../utils/texts'
import type { BuefyTexts } from '../../utils/texts'

export default defineComponent({
    name: 'NavbarBurger',
    // In vue/compat mode, INSTANCE_LISTENERS defaults to true and strips
    // event listeners out of $attrs, breaking the v-bind="$attrs" forwarding above.
    compatConfig: { INSTANCE_LISTENERS: false },
    props: {
        isOpened: {
            type: Boolean,
            default: false,
        },
        /** @internal Only for components of Buefy, see `getRootPartAttrs()`. */
        cssPart: Object as PropType<CssRootPart>,
    },
    computed: {
        burgerPartClass(): CssClasses {
            const classes = ['navbar-burger burger', { 'is-active': this.isOpened }]
            return this.buefyClass(this.cssPart ?? 'navbar.burger', classes)
        },
        buefyTexts(): BuefyTexts['navbar'] {
            return textsOf(getConfig(this.$.appContext), 'navbar', navbarTexts)
        },
    },
    methods: { buefyClass },
})
</script>
