<template>
    <section class="home-community-section">
        <div class="container">
            <div v-if="sponsors.length" class="community-sponsors">
                <h2 class="community-label">Sponsors</h2>
                <SupporterList :supporters="sponsors" variant="sponsors" />
            </div>

            <div class="community-expo">
                <p class="community-intro">
                    Websites and apps
                    <button type="button" class="community-link" @click="tweet">
                        #MadeWithBuefy
                    </button>
                    from the
                    <router-link to="/expo" class="community-link"> Expo page </router-link>
                </p>
                <div class="community-grid">
                    <div v-for="item in expo" :key="item.title" class="community-item">
                        <a :href="item.url" target="_blank" rel="noopener noreferrer">
                            <img
                                class="image-has-shadow"
                                :src="expoImage(item)"
                                :alt="item.title"
                                width="1000"
                                height="500"
                                loading="lazy" />
                        </a>
                        <a
                            class="community-item-title"
                            :href="item.url"
                            target="_blank"
                            rel="noopener noreferrer"
                            >{{ item.title }}</a
                        >
                    </div>
                </div>
            </div>
        </div>
    </section>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import expoData, { expoImage } from '@/data/expo'
import { useSupporters } from '@/composables/useSupporters'
import SupporterList from '@/components/SupporterList.vue'

export default defineComponent({
    name: 'HomeCommunity',
    components: { SupporterList },
    data() {
        return {
            expo: expoData.filter((item) => item.featured),
            supporters: useSupporters(),
        }
    },
    computed: {
        sponsors() {
            return this.supporters?.sponsors ?? []
        },
    },
    methods: {
        tweet() {
            const width = 575
            const height = 400
            const left = (window.screen.width - width) / 2
            const top = (window.screen.height - height) / 2
            const url = `https://twitter.com/share?url=${encodeURIComponent(
                document.location.protocol + '//' + document.location.host,
            )}&text=My website made with Buefy!&hashtags=madewithbuefy`
            const opts = `status=1,width=${width},height=${height},top=${top},left=${left}`
            window.open(url, '', opts)
        },
        expoImage,
    },
})
</script>
