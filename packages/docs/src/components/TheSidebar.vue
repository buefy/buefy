<template>
    <aside class="sidebar">
        <div v-if="!isEnd" class="sidebar-menu">
            <VersionMenu placement="sidebar" />
            <SidebarSearch />
            <SidebarAds />
            <DocsMenu :menu="data" />
        </div>
        <button type="button" class="sidebar-btt" @click="backToTop">
            <b-icon icon="arrow-expand-up" size="is-small" />
            <span>Back to top</span>
        </button>
    </aside>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import { BIcon } from 'buefy'

import type { PageTree } from '@/data/menu'
import DocsMenu from './DocsMenu.vue'
import SidebarSearch from './SidebarSearch.vue'
import SidebarAds from './SideBarAds.vue'
import VersionMenu from './VersionMenu.vue'

export default defineComponent({
    components: {
        BIcon,
        DocsMenu,
        SidebarSearch,
        SidebarAds,
        VersionMenu,
    },
    props: {
        data: { type: Array<PageTree>, required: true },
        /**
         * For small screens, where it comes after the page. The menu and the ad are in
         * `DocsBar.vue` then.
         */
        isEnd: Boolean,
    },
    methods: {
        backToTop() {
            window.scroll({
                top: 0,
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
                    ? 'auto'
                    : 'smooth',
            })
        },
    },
})
</script>
