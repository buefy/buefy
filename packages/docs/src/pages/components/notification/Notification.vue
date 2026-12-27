<template>
    <div>
        <div class="content">
            <p>
                The close button is named "Close". Change it with <code>aria-close-label</code>. A
                notification has no ARIA role: add <code>role="alert"</code> if screen readers
                should announce it.
            </p>
        </div>

        <Example :component="ExSimple" :code="ExSimpleCode" vertical />

        <Example :component="ExTypes" :code="ExTypesCode" title="Types" vertical>
            <p>Many colors with light variant.</p>
        </Example>

        <Example :component="ExIcons" :code="ExIconsCode" title="Icons" vertical />

        <Example :component="ExAutoClose" :code="ExAutoCloseCode" title="Auto Close" vertical>
            <p>Notification will be automatically closed after <code>duration</code>.</p>
        </Example>

        <Example
            :component="ExAutoCloseWithProgressBar"
            :code="ExAutoCloseWithProgressBarCode"
            title="Auto Close With Progress Bar"
            vertical>
            <p>
                Notification will be automatically closed after <code>duration</code> with a
                progress bar which indicates the time remaining.
            </p>
        </Example>

        <Example
            :component="ExProgrammatically"
            :code="ExProgrammaticallyCode"
            title="Programmatically opening">
            <div class="tags has-addons">
                <span class="tag is-success">Since</span>
                <span class="tag is-info">0.7.4</span>
            </div>
        </Example>

        <Example :component="ExCompositionApi" :code="ExCompositionApiCode" title="Composition API">
            <p>
                When using the Composition API, you can access the current Notification instance
                with <code>useNotification()</code>.
            </p>
            <p>
                Call <code>open()</code> in the browser, for example in <code>onMounted()</code> or
                in an event handler, because it throws an error on a server.
            </p>
        </Example>

        <VNodesExample call="notification.open" />

        <ApiView :data="api" />
        <VariablesView
            :data="variables"
            link="https://bulma.io/documentation/elements/notification/#sass-and-css-variables" />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import { preformat as _preformat, shallowFields } from '@/utils'
import ApiView from '@/components/ApiView.vue'
import CodeView from '@/components/CodeView.vue'
import Example from '@/components/Example.vue'
import VariablesView from '@/components/VariablesView.vue'
import VNodesExample from '@/components/VNodesExample.vue'

import api from './api/notification'
import variables from './variables/notification'

import ExSimple from './examples/ExSimple.vue'
import ExSimpleCode from './examples/ExSimple.vue?raw'

import ExTypes from './examples/ExTypes.vue'
import ExTypesCode from './examples/ExTypes.vue?raw'

import ExIcons from './examples/ExIcons.vue'
import ExIconsCode from './examples/ExIcons.vue?raw'

import ExAutoClose from './examples/ExAutoClose.vue'
import ExAutoCloseCode from './examples/ExAutoClose.vue?raw'

import ExAutoCloseWithProgressBar from './examples/ExAutoCloseWithProgressBar.vue'
import ExAutoCloseWithProgressBarCode from './examples/ExAutoCloseWithProgressBar.vue?raw'

import ExProgrammatically from './examples/ExProgrammatically.vue'
import ExProgrammaticallyCode from './examples/ExProgrammatically.vue?raw'

import ExCompositionApi from './examples/ExCompositionApi.vue'
import ExCompositionApiCode from './examples/ExCompositionApi.vue?raw'

export default defineComponent({
    components: {
        ApiView,
        CodeView,
        Example,
        VariablesView,
        VNodesExample,
    },
    data() {
        return {
            api,
            variables,
            ...shallowFields({
                ExSimple,
                ExTypes,
                ExIcons,
                ExAutoClose,
                ExAutoCloseWithProgressBar,
                ExCompositionApi,
                ExProgrammatically,
            }),
            ExSimpleCode,
            ExTypesCode,
            ExIconsCode,
            ExAutoCloseCode,
            ExAutoCloseWithProgressBarCode,
            ExProgrammaticallyCode,
            ExCompositionApiCode,
        }
    },
    methods: {
        preformat(text: string) {
            return _preformat(text)
        },
    },
})
</script>
