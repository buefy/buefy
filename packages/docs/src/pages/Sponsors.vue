<template>
    <div class="content sponsors-page">
        <p class="is-size-5">
            Buefy is free and MIT-licensed. Financial contributions help keep it lightweight and
            actively maintained for everyone who builds with it.
        </p>
        <p class="buttons">
            <a
                class="button is-primary"
                href="https://opencollective.com/buefy/contribute"
                target="_blank"
                rel="noopener noreferrer"
                >Contribute on Open Collective</a
            >
            <a class="button is-text" href="#ways-to-support">Compare the options</a>
        </p>

        <template v-if="supporters">
            <section aria-labelledby="our-sponsors">
                <h2 id="our-sponsors">Our Sponsors</h2>
                <template v-if="supporters.sponsors.length">
                    <SupporterList :supporters="supporters.sponsors" variant="sponsors" />
                    <p>
                        Want to see your organization here?
                        <a :href="SPONSOR_URL" target="_blank" rel="noopener noreferrer"
                            >Become a sponsor</a
                        >.
                    </p>
                </template>
                <div v-else class="sponsor-invitation">
                    <p>
                        Help shape the future of Buefy and have your organization recognized here.
                    </p>
                    <a class="button" :href="SPONSOR_URL" target="_blank" rel="noopener noreferrer"
                        >Become a sponsor</a
                    >
                </div>
            </section>

            <section aria-labelledby="our-backers">
                <h2 id="our-backers">Our Community Backers</h2>
                <template v-if="supporters.backers.length">
                    <p>These people and organizations support Buefy on a recurring basis.</p>
                    <SupporterList :supporters="supporters.backers" variant="backers" />
                </template>
                <p v-else>
                    Buefy has no publicly listed recurring backers right now.
                    <a :href="BACKER_URL" target="_blank" rel="noopener noreferrer"
                        >Become a backer</a
                    >.
                </p>
                <template v-if="supporters.oneTime.length">
                    <h3>One-time contributors</h3>
                    <p>Thank you to everyone who has made a one-time donation.</p>
                    <SupporterList :supporters="supporters.oneTime" variant="names" />
                </template>
            </section>

            <p class="supporters-note">
                This list is updated about every two weeks, so new supporters may not appear right
                away. Last updated on {{ checkedOn }}. Names and pictures come from public Open
                Collective profiles. Anonymous contributions are not listed.
            </p>
        </template>
        <section v-else aria-labelledby="our-supporters">
            <h2 id="our-supporters">Our Supporters</h2>
            <p>
                We couldn't load the list of supporters. You can see everyone who supports Buefy on
                <a href="https://opencollective.com/buefy" target="_blank" rel="noopener noreferrer"
                    >Open Collective</a
                >.
            </p>
        </section>

        <section aria-labelledby="ways-to-support">
            <h2 id="ways-to-support">Ways to Support Buefy</h2>
            <ul class="support-options" role="list">
                <li v-for="option in options" :key="option.title">
                    <h3>{{ option.title }}</h3>
                    <p class="support-amount">{{ option.amount }}</p>
                    <p>{{ option.description }}</p>
                    <a :href="option.url" target="_blank" rel="noopener noreferrer">{{
                        option.action
                    }}</a>
                </li>
            </ul>
        </section>

        <section aria-labelledby="what-support-does">
            <h2 id="what-support-does">What Your Support Makes Possible</h2>
            <ul>
                <li>Ongoing maintenance and bug fixes</li>
                <li>Security and reliability improvements</li>
                <li>Accessibility improvements</li>
                <li>TypeScript support and continued Vue 3 development</li>
                <li>Better documentation and developer experience</li>
                <li>Long-term sustainability</li>
            </ul>
        </section>

        <section aria-labelledby="financial-transparency">
            <h2 id="financial-transparency">Financial Transparency</h2>
            <p>
                Contributions are managed through Open Collective. The money is held by
                <a
                    href="https://opencollective.com/opensource"
                    target="_blank"
                    rel="noopener noreferrer"
                    >Open Source Collective</a
                >, the project's fiscal host. Contributions and expenses are listed on
                <a href="https://opencollective.com/buefy" target="_blank" rel="noopener noreferrer"
                    >Buefy's public page</a
                >.
            </p>
            <p>
                Using Buefy at work? The
                <router-link to="/enterprise">Enterprise page</router-link> explains how to reach
                the maintainers.
            </p>
        </section>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import SupporterList from '@/components/SupporterList.vue'
import { useSupporters } from '@/composables/useSupporters'

const BACKER_URL = 'https://opencollective.com/buefy/contribute/backers-91633/checkout'
const SPONSOR_URL = 'https://opencollective.com/buefy/contribute/sponsors-91634/checkout'

const monthly = (amount?: number) =>
    amount ? `From $${amount.toLocaleString('en-US')} a month` : 'Monthly'

const supporters = useSupporters()

const checkedOn = computed(
    () =>
        supporters.value &&
        new Date(supporters.value.fetchedAt).toLocaleDateString('en-US', {
            dateStyle: 'long',
            timeZone: 'UTC',
        }),
)

const options = computed(() => [
    {
        title: 'Community Backer',
        amount: monthly(supporters.value?.minimums.backer),
        description: 'For people who use Buefy and want to help keep it going.',
        action: 'Become a backer',
        url: BACKER_URL,
    },
    {
        title: 'Sponsor',
        amount: monthly(supporters.value?.minimums.sponsor),
        description:
            'For organizations that rely on Buefy. Your logo and name appear on this page.',
        action: 'Become a sponsor',
        url: SPONSOR_URL,
    },
    {
        title: 'One-time donation',
        amount: 'Any amount',
        description: 'For a single contribution, with nothing to cancel later.',
        action: 'Make a donation',
        url: 'https://opencollective.com/buefy/donate',
    },
])
</script>
