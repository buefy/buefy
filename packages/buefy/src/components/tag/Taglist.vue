<template>
    <div :class="buefyClass('taglist', ['tags', { 'has-addons': attached }])">
        <slot />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import { buefyClass } from '../../utils/cssAdapter'

export default defineComponent({
    name: 'BTaglist',
    props: {
        attached: Boolean,
    },
    methods: { buefyClass },
})
</script>
