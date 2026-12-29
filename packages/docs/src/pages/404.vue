<template>
    <section>
        <SkipLink />
        <VersionBanner />
        <SiteAnnouncement class="is-hidden-touch" />
        <TheNavbar />

        <main id="main-content" class="hero is-medium is-light" tabindex="-1">
            <div class="hero-body">
                <div class="container has-text-centered">
                    <b-icon icon="emoticon-sad" size="is-large" type="is-primary" />
                    <h1 class="title">
                        {{ $route.meta.title }}
                    </h1>
                    <p class="subtitle">
                        {{ $route.meta.subtitle }}
                    </p>
                    <b-button tag="router-link" to="/" type="is-primary"> Go to Homepage </b-button>
                </div>
            </div>
        </main>

        <TheFooter />
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BButton, BIcon } from 'buefy'
import SkipLink from '../components/SkipLink.vue'
import VersionBanner from '../components/VersionBanner.vue'
import SiteAnnouncement from '../components/SiteAnnouncement.vue'
import TheNavbar from '../components/TheNavbar.vue'
import TheFooter from '../components/TheFooter.vue'

export default defineComponent({
    name: 'App',
    components: {
        BButton,
        BIcon,
        SkipLink,
        VersionBanner,
        SiteAnnouncement,
        TheNavbar,
        TheFooter,
    },
})
</script>
