<template>
    <section>
        <div :class="buefyClass('menu', 'menu')">
            <slot />
        </div>
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import { buefyClass } from '../../utils/cssAdapter'
import MenuItemContainerMixin from './MenuItemContainerMixin'

export default defineComponent({
    name: 'BMenu',
    mixins: [MenuItemContainerMixin],
    props: {
        accordion: {
            type: Boolean,
            default: true,
        },
        activable: {
            type: Boolean,
            default: true,
        },
    },
    data() {
        return {
            _isMenu: true, // Used by MenuItem
        }
    },
    methods: { buefyClass },
})
</script>
