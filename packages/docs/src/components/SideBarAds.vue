<template>
    <section v-if="consent !== 'denied' && !hasFailed" class="sidebar-ads" aria-label="Advertising">
        <div v-if="consent === 'granted'" ref="adContainer" class="carbon-ad-container" />
        <div v-else class="ad-consent">
            <p>
                Allow ads here? Carbon Ads and its advertisers may set cookies.
                <router-link to="/privacy#ad-choices">Learn more</router-link>
            </p>
            <div class="ad-consent-actions">
                <button type="button" class="button is-small" @click="setConsent('granted')">
                    Allow ads
                </button>
                <button type="button" class="button is-small" @click="setConsent('denied')">
                    No ads
                </button>
            </div>
        </div>
    </section>
</template>

<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { useAdConsent } from '@/composables/useAdConsent'

const { consent, setConsent } = useAdConsent()
const adContainer = ref<HTMLElement | null>(null)
/** An ad blocker or a network error: don't keep room for an ad that never comes. */
const hasFailed = ref(false)

// The ad script must never be requested before the visitor allows it.
watch(
    consent,
    async (value) => {
        if (value !== 'granted') return
        await nextTick()
        if (!adContainer.value) return
        const script = document.createElement('script')
        script.async = true
        script.src = 'https://cdn.carbonads.com/carbon.js?serve=CWYITK77&placement=buefyorg'
        script.id = '_carbonads_js'
        script.onerror = () => (hasFailed.value = true)
        adContainer.value.appendChild(script)
    },
    { immediate: true, flush: 'post' },
)
</script>

<style lang="scss">
.sidebar-ads {
    margin-block: 1rem 1.5rem;
}

// Room for the ad, so that the text below doesn't move when it arrives.
.carbon-ad-container {
    min-height: 14.25rem;
}

.ad-consent {
    padding: 0.75rem;
    border: 1px solid var(--color-border);
    border-radius: 0.5rem;
    font-size: 0.875rem;

    a {
        color: var(--color-link-text);
        text-decoration: underline;
    }
}

.ad-consent-actions {
    display: flex;
    gap: 0.5rem;
    margin-top: 0.75rem;

    .button {
        flex: 1;
    }
}

#carbonads * {
    margin: initial;
    padding: initial;
    line-height: initial;
}

#carbonads {
    --carbon-font-family:
        -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen-Sans, Ubuntu, Cantarell,
        'Helvetica Neue', Helvetica, Arial, sans-serif;
    --carbon-font-size: 14px;
    --carbon-padding: 1.5ch;
    --carbon-max-char: 20ch;
}

#carbonads {
    z-index: 10;
    font-size: var(--carbon-font-size);
    font-family: var(--carbon-font-family);
}

#carbonads > span {
    display: flex;
    flex-direction: column;
    min-inline-size: 130px;
    max-inline-size: calc(130px + var(--carbon-max-char) + 8ch);
    padding: var(--carbon-padding);
    gap: var(--carbon-padding);
    background-color: var(--bulma-primary);
    box-shadow:
        0 0 1px hsl(0deg 0% 0% / 0.085),
        0 0 2px hsl(0deg 0% 0% / 0.085),
        0 0 4px hsl(0deg 0% 0% / 0.085),
        0 0 8px hsl(0deg 0% 0% / 0.085);
}

#carbonads a {
    color: var(--bulma-light);
    text-decoration: none;
}

#carbonads a:hover {
    color: var(--bulma-light);
    background-color: hsl(259deg 72% 51%);
}

#carbonads .carbon-wrap {
    display: flex;
    flex-wrap: wrap;
    gap: 1.5ex;
}

#carbonads .carbon-img {
    flex: 0 0 130px;
}

#carbonads .carbon-img img {
    display: block;
}

#carbonads .carbon-text {
    flex-grow: 1;
    flex-basis: var(--carbon-max-char);
    line-height: 1.4;
    text-align: left;
}

#carbonads .carbon-poweredby {
    padding: 6px 8px;
    background: hsl(228deg 32% 41%);
    color: var(--bulma-light);
    font-weight: 600;
    font-size: 0.6em;
    line-height: 1.4;
    letter-spacing: 0.2ch;
    text-align: center;
    text-transform: uppercase;
}
</style>
