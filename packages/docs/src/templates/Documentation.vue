<template>
    <div>
        <SkipLink />
        <VersionBanner />
        <SiteAnnouncement class="is-hidden-touch" />
        <TheNavbar />
        <DocsBar v-if="isTouch && !meta.hideSidebar" :menu="menu">
            <OnThisPage v-if="hasList" v-bind="list" folded />
        </DocsBar>

        <section class="documentation">
            <div v-if="!meta.hideSidebar" class="sidebar-bg" />

            <div class="container is-fullhd docs-template-horizontal">
                <TheSidebar v-if="!isTouch && !meta.hideSidebar" :data="menu" />
                <!-- Before the text, so that Tab gets there first. It stands after it. -->
                <OnThisPage v-if="hasList && isWide" v-bind="list" />
                <main id="main-content" ref="main" class="docs-main" tabindex="-1">
                    <div class="docs-main-container" :class="{ 'has-list': hasList && isWide }">
                        <TheHeader v-bind="meta" />
                        <OnThisPage v-if="hasList && !isTouch && !isWide" v-bind="list" folded />

                        <router-view />
                        <RelatedLessons v-if="isComponentPage(meta)" :page="String($route.name)" />

                        <DocsPager :menu="menu" />

                        <template v-if="meta.githubPath">
                            <ImproveThis v-bind="meta" />
                        </template>
                    </div>
                </main>
                <TheSidebar v-if="isTouch && !meta.hideSidebar" :data="menu" is-end />
            </div>
        </section>

        <TheFooter />
        <TheCustomizer />
    </div>
</template>

<script lang="ts">
import { defineComponent, ref } from 'vue'

import SkipLink from '@/components/SkipLink.vue'
import VersionBanner from '@/components/VersionBanner.vue'
import SiteAnnouncement from '@/components/SiteAnnouncement.vue'
import DocsBar from '@/components/DocsBar.vue'
import TheHeader from '@/components/TheHeader.vue'
import TheNavbar from '@/components/TheNavbar.vue'
import TheFooter from '@/components/TheFooter.vue'
import TheSidebar from '@/components/TheSidebar.vue'
import ImproveThis from '@/components/ImproveThis.vue'
import OnThisPage from '@/components/OnThisPage.vue'
import RelatedLessons from '@/components/RelatedLessons.vue'
import DocsPager from '@/components/DocsPager.vue'
import TheCustomizer from '@/components/TheCustomizer.vue'
import { usePageHeadings } from '@/composables/usePageHeadings'
import { useTouch, useWide } from '@/composables/useTouch'
import menuData from '@/data/menu'
import type { PageTree } from '@/data/menu'
import { isComponentPage } from '@/data/routes'
import type { Route } from '@/data/routes'

/** The top of a shorter page shows most of it. */
const MIN_HEADINGS = 4

export default defineComponent({
    // eslint-disable-next-line vue/multi-word-component-names
    name: 'Documentation',
    components: {
        SkipLink,
        VersionBanner,
        SiteAnnouncement,
        DocsBar,
        TheHeader,
        TheNavbar,
        TheFooter,
        TheSidebar,
        ImproveThis,
        OnThisPage,
        RelatedLessons,
        DocsPager,
        TheCustomizer,
    },
    setup() {
        const main = ref<HTMLElement | null>(null)
        return { main, ...usePageHeadings(main), isComponentPage }
    },
    data() {
        // Start from the current route, so that the sidebar and its ad slot
        // never mount on pages that hide them.
        const meta = this.$router.currentRoute.value.meta as unknown as Route
        return {
            menu: (menuData[meta.menu!] ?? []) as PageTree[],
            meta: meta as Partial<Route>,
            isTouch: useTouch(),
            isWide: useWide(),
        }
    },
    computed: {
        list() {
            return { headings: this.headings, current: this.current }
        },
        hasList() {
            return !this.meta.hideSidebar && this.headings.length >= MIN_HEADINGS
        },
    },
    methods: {
        setMeta(meta: Route) {
            this.meta = meta
            this.menu = menuData[this.meta.menu!]
        },
        scrollTo(hash: string) {
            location.href = hash
        },
    },
    mounted() {
        this.$eventHub.on('navigate', this.setMeta)
        this.setMeta(this.$router.currentRoute.value.meta)
        if (this.$route.hash) {
            this.$nextTick(() => this.scrollTo(this.$route.hash))
        }
    },

    beforeUnmount() {
        this.$eventHub.off('navigate', this.setMeta)
    },
})
</script>
