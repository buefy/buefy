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
            <h3 class="title is-5">Which app uses the options</h3>
            <p>
                The options of <code>app.use(Buefy, options)</code> belong to that app. A second app
                on the same page or server starts with the defaults.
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
                Some options are still shared by all apps: <code>defaultIconPack</code>,
                <code>defaultIconComponent</code>, <code>customIconPacks</code>,
                <code>iconAliases</code>, <code>defaultLinkTags</code>,
                <code>defaultCarouselInterval</code>, <code>defaultInputAutocomplete</code>,
                <code>defaultNoticeQueue</code>, <code>defaultProgrammaticPromise</code>,
                <code>defaultModalCanCancel</code> for <code>can-cancel="true"</code>, the formatter
                and parser of Datetimepicker, the labels of the ThemeSwitcher options, and the
                duration, position and container of toasts, snackbars and notifications. If two apps
                set one of these, the last one wins.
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

export default defineComponent({
    components: {
        ApiView,
        CodeView,
    },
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
