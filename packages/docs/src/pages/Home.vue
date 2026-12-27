<template>
    <section class="home">
        <SkipLink />
        <VersionBanner />
        <SiteAnnouncement />
        <TheNavbar />
        <main id="main-content" tabindex="-1">
            <HomeHero :version="version" />
            <HomeStats />
            <HomeFeatures />
            <HomeCompat />
            <HomeInstall />
            <HomeComponentBrowser />
            <HomeFaq />
            <HomeCommunity />
        </main>
        <TheFooter />
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import SkipLink from '../components/SkipLink.vue'
import VersionBanner from '../components/VersionBanner.vue'
import SiteAnnouncement from '../components/SiteAnnouncement.vue'
import TheNavbar from '../components/TheNavbar.vue'
import TheFooter from '../components/TheFooter.vue'
import HomeHero from '../components/home/HomeHero.vue'
import HomeStats from '../components/home/HomeStats.vue'
import HomeFeatures from '../components/home/HomeFeatures.vue'
import HomeCompat from '../components/home/HomeCompat.vue'
import HomeInstall from '../components/home/HomeInstall.vue'
import HomeComponentBrowser from '../components/home/HomeComponentBrowser.vue'
import HomeFaq from '../components/home/HomeFaq.vue'
import HomeCommunity from '../components/home/HomeCommunity.vue'
import Package from '../../../../package.json'

export default defineComponent({
    name: 'HomePage',
    components: {
        SkipLink,
        VersionBanner,
        SiteAnnouncement,
        TheNavbar,
        TheFooter,
        HomeHero,
        HomeStats,
        HomeFeatures,
        HomeCompat,
        HomeInstall,
        HomeComponentBrowser,
        HomeFaq,
        HomeCommunity,
    },
    data() {
        return {
            version: Package.version,
        }
    },
})
</script>
