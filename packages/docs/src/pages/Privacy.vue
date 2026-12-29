<template>
    <div class="content">
        <b-message v-if="isDraft" type="is-warning" has-icon>
            <strong>Draft, pending legal review.</strong>
            This page describes what the site does today. It has no effective date until the review
            is done.
        </b-message>

        <p>
            <em>
                Last updated: {{ legal.lastUpdated }}.
                <template v-if="legal.effectiveDate"
                    >Effective: {{ legal.effectiveDate }}.</template
                >
            </em>
        </p>

        <p>
            This policy covers buefy.org, the documentation site of the open source Buefy project.
            It does not cover the Buefy package you install in your own app, or the sites we link
            to.
        </p>

        <h2>In short</h2>
        <ul>
            <li>There are no accounts, contact forms, newsletters or payments on this site.</li>
            <li>
                Cloudflare measures page visits and loading speed, without cookies. See
                <a href="#analytics">Analytics</a>.
            </li>
            <li>Ads load only if you allow them, and you can change your mind at any time.</li>
        </ul>

        <h2 id="ad-choices">Your ad choices</h2>
        <AdChoices />

        <h2>Ads</h2>
        <p>
            If you allow ads, documentation pages load one from
            <a href="https://www.carbonads.net/privacy" target="_blank" rel="noopener noreferrer"
                >Carbon Ads</a
            >, which is run by BuySellAds. Your browser then connects to Carbon Ads, and it may also
            connect to the advertiser or the advertiser's ad server, such as Google's
            doubleclick.net. They receive your IP address, your browser details and the page you are
            on. They can set cookies to limit how often you see an ad and to measure views and
            clicks.
        </p>
        <p>
            We rely on your consent for this. If you turn ads off, we stop loading them and delete
            the ad cookies set on buefy.org. We can't delete cookies that belong to other domains,
            but you can clear those in your browser.
        </p>
        <p>
            If your browser sends a
            <a href="https://globalprivacycontrol.org/" target="_blank" rel="noopener noreferrer"
                >Global Privacy Control</a
            >
            signal, ads stay off and we don't ask. We don't respond to the older Do Not Track
            signal, but ads are off for everyone until they are allowed.
        </p>

        <h2 id="analytics">Analytics</h2>
        <p>
            We use
            <a
                href="https://www.cloudflare.com/web-analytics/"
                target="_blank"
                rel="noopener noreferrer"
                >Cloudflare Web Analytics</a
            >
            to see which pages are visited and how fast they load. Cloudflare adds a small script to
            every page. The script loads from static.cloudflareinsights.com and sends its
            measurements to Cloudflare through buefy.org.
        </p>
        <p>
            It reports the page address, the page that linked to it, loading times and basic browser
            details. Cloudflare also shows us visitors' countries, device types, browsers and
            operating systems. As with any request, Cloudflare receives your IP address.
        </p>
        <p>
            Cloudflare says it uses no cookies or local storage for this and doesn't fingerprint
            visitors. It keeps the full data for 7 days, then a sample of about 10%. This script
            doesn't depend on your ad choice. A content blocker can stop it, and the site works
            without it.
        </p>

        <h2>What is stored in your browser</h2>
        <div class="table-container">
            <table class="table">
                <thead>
                    <tr>
                        <th scope="col">Name</th>
                        <th scope="col">Purpose</th>
                        <th scope="col">Kept for</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td><code>theme</code> (local storage)</td>
                        <td>Remembers the theme that you choose</td>
                        <td>Until you choose “Match system theme” or clear it</td>
                    </tr>
                    <tr>
                        <td><code>buefy-customizer</code> (local storage)</td>
                        <td>Remembers changes you make in the theme customizer</td>
                        <td>Until you reset or clear it</td>
                    </tr>
                    <tr>
                        <td><code>buefy-package-manager</code> (local storage)</td>
                        <td>Remembers whether you want commands for npm, pnpm or yarn</td>
                        <td>Until you clear it</td>
                    </tr>
                    <tr>
                        <td><code>ad-consent</code> (local storage)</td>
                        <td>Remembers your ad choice</td>
                        <td>Until you clear it, or until we need to ask again</td>
                    </tr>
                    <tr>
                        <td><code>buefy:announcement:…:dismissed</code> (local storage)</td>
                        <td>Remembers that you closed an announcement, so it stays closed</td>
                        <td>Until you clear it</td>
                    </tr>
                    <tr>
                        <td><code>buefy-learn</code> (local storage)</td>
                        <td>
                            Remembers which lessons you did and on which day, your answer to “Where
                            are you starting from?”, whether you have seen how the lesson page
                            works, and whether you opened the list of files. If you make a
                            certificate, your name stays in your browser; it is stored there only if
                            you ask for it.
                        </td>
                        <td>Until you choose “Forget my progress” or clear it</td>
                    </tr>
                    <tr>
                        <td>
                            <code>buefy-learn-code:…</code> and <code>buefy-playground</code>
                            (session storage)
                        </td>
                        <td>
                            Keeps the code you write in a lesson, and takes it or an example to the
                            Playground. Like the code in the address of the Playground, it is not
                            sent to us.
                        </td>
                        <td>Until you close the tab</td>
                    </tr>
                    <tr>
                        <td><code>_bsap_daycap</code> (cookie, only with ads)</td>
                        <td>Limits how often Carbon Ads shows you the same ad</td>
                        <td>About 1 hour</td>
                    </tr>
                    <tr>
                        <td><code>_bsap_lifecap</code> (cookie, only with ads)</td>
                        <td>Limits how often Carbon Ads shows you the same ad</td>
                        <td>About 15 days</td>
                    </tr>
                    <tr>
                        <td>Advertiser cookies on other domains (only with ads)</td>
                        <td>
                            Set by the advertiser's ad server, for example <code>APC</code> and
                            <code>test_cookie</code> on doubleclick.net
                        </td>
                        <td>Decided by that company</td>
                    </tr>
                </tbody>
            </table>
        </div>

        <h2>Hosting</h2>
        <p>
            The site is delivered by
            <a href="https://www.netlify.com/privacy/" target="_blank" rel="noopener noreferrer"
                >Netlify</a
            >
            and
            <a
                href="https://www.cloudflare.com/privacypolicy/"
                target="_blank"
                rel="noopener noreferrer"
                >Cloudflare</a
            >. Like any host, they process your IP address and request details to send you the pages
            and keep the service secure. Cloudflare also asks browsers to report failed connections.
            These companies set how long they keep their own logs.
        </p>

        <h2>Content from other sites</h2>
        <p>
            Some documentation examples load images, icons or styles from other sites, which then
            receive your IP address and browser details. These are picsum.photos, i.pravatar.cc,
            unpkg.com and unicons.iconscout.com. If you open an example, or your code from a lesson
            or the Playground, in
            <a
                href="https://stackblitz.com/privacy-policy"
                target="_blank"
                rel="noopener noreferrer"
                >StackBlitz</a
            >, the code is sent there and StackBlitz's own policy applies.
        </p>
        <p>
            These companies, and the ones above, may process data outside your country, including in
            the United States.
        </p>

        <h2>Your rights</h2>
        <p>
            Depending on where you live, you may have the right to ask for a copy of your personal
            data, to have it corrected or deleted, to object to its use, or to withdraw consent. You
            may also be able to complain to your data protection authority. We hold no accounts or
            visitor profiles, so we usually can't tell which data is yours. Requests about data held
            by the companies above are best sent to them directly.
        </p>

        <h2>Contact</h2>
        <p v-if="legal.operator">This site is operated by {{ legal.operator }}.</p>
        <p v-if="legal.privacyEmail">
            For privacy requests, email
            <a :href="`mailto:${legal.privacyEmail}`">{{ legal.privacyEmail }}</a>.
        </p>
        <p v-else>
            A private contact address will be added here. Until then, you can ask general questions
            in
            <a
                href="https://github.com/buefy/buefy/discussions"
                target="_blank"
                rel="noopener noreferrer"
                >GitHub Discussions</a
            >. Discussions are public, so please don't post personal information.
        </p>

        <h2>Changes</h2>
        <p>
            We update this page when the site changes. Earlier versions are in the
            <a
                href="https://github.com/buefy/buefy/commits/main/packages/docs/src/pages/Privacy.vue"
                target="_blank"
                rel="noopener noreferrer"
                >page history on GitHub</a
            >.
        </p>
    </div>
</template>

<script setup lang="ts">
import { BMessage } from 'buefy'
import AdChoices from '@/components/AdChoices.vue'
import legal from '@/data/legal'

const isDraft = !legal.reviewed || !legal.operator || !legal.privacyEmail || !legal.effectiveDate
</script>
