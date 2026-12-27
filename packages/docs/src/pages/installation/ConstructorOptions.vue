<template>
    <div>
        <div class="block">
            <CodeView
                title="Full bundle"
                :code="preformat(usageBundle)"
                lang="javascript"
                expanded />
        </div>

        <div class="block">
            <CodeView
                title="Individual components"
                :code="preformat(usageComponents)"
                lang="javascript"
                expanded />
        </div>

        <div class="block">
            <CodeView title="CDN bundle" :code="preformat(usageCdn)" lang="javascript" expanded />
        </div>

        <div class="content">
            <SectionTitle id="without-all-components" class="title is-5"
                >Options without all components</SectionTitle
            >
            <p>
                <code>BuefyOptions</code> sets the options of an app and registers no components.
                Use it if you import single components from <code>buefy</code>. It also adds
                <code>$buefy.config</code> and <code>useConfigComponent()</code>. Before Buefy 3.6,
                use <code>ConfigProgrammatic.setOptions()</code> instead, which changes every app.
            </p>
            <p>
                <code>app.use(Buefy, options)</code> already sets the options. If an app uses both
                plugins, the options are merged and the last ones win. Vue ignores a second
                <code>app.use()</code> of the same plugin, so change the options with
                <code>$buefy.config.setOptions()</code> later.
            </p>
            <p>
                The options have no effect on the separate files in
                <code>buefy/dist/components</code>, because each of them has its own copy of Buefy.
            </p>

            <SectionTitle id="which-app" class="title is-5"
                >Which app uses the options</SectionTitle
            >
            <p>
                The options of <code>app.use(Buefy, options)</code> and
                <code>app.use(BuefyOptions, options)</code> belong to that app. A second app on the
                same page or server starts with the defaults.
            </p>
            <ul>
                <li>
                    <code>$buefy.config.setOptions()</code> and <code>useConfigComponent()</code>
                    change the options of their own app.
                </li>
                <li>
                    <code>ConfigProgrammatic.setOptions()</code> changes the options of every app.
                    It wins over the options of the apps that are already installed. An app that is
                    installed later can override it.
                </li>
            </ul>
            <p>
                The last call wins, and components that already exist keep the default values of
                their props.
            </p>
            <p>
                Code that has no app, such as <code>new ToastProgrammatic().open()</code>, uses the
                options of all apps on the page. If two apps set the same option, the last one wins.
                On a server, such code only knows the options of
                <code>ConfigProgrammatic.setOptions()</code>, because the others can belong to
                another visitor.
            </p>
            <p>
                So with either plugin, the result of
                <code>ConfigProgrammatic.getOptions()</code> can differ between the server and the
                browser. Use <code>useConfigComponent()</code> to read the options of an app.
            </p>
            <p>
                Use one of the two plugins on every app that uses Buefy components. An app without
                them, next to one that has options, can render something else on the server than in
                the browser.
            </p>
        </div>

        <ApiView :data="api" />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import ApiView from '@/components/ApiView.vue'
import CodeView from '@/components/CodeView.vue'
import { preformat } from '@/utils'

import api from './api/constructor-options'
import { usageBundle, usageCdn, usageComponents } from './usage/constructor-options'
import SectionTitle from '@/components/SectionTitle.vue'

export default defineComponent({
    components: { SectionTitle, ApiView, CodeView },
    data() {
        return {
            api,
            usageBundle,
            usageComponents,
            usageCdn,
        }
    },
    methods: { preformat },
})
</script>
