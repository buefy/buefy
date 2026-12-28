<template>
    <div>
        <div class="content">
            <p>
                They have an action button, plus a second one with <code>cancelText</code>. By
                default they are queued to not confuse the user.
            </p>
            <p>
                Screen readers announce a snackbar with an action button as a dialog with the
                message as its name, so keep the message short.
            </p>
            <p>
                <small
                    ><b>Note:</b> They queue with
                    <router-link to="/documentation/toast">Toasts</router-link> as well.</small
                >
            </p>
        </div>

        <Example title="From inside Vue instance" :component="ExSimple" :code="ExSimpleCode" />

        <Example :component="ExCompositionApi" :code="ExCompositionApiCode" title="Composition API">
            <p>
                When using the Composition API, you can access the current Snackbar instance with
                <code>useSnackbar()</code>.
            </p>
            <p>
                Call <code>open()</code> in the browser, for example in <code>onMounted()</code> or
                in an event handler, because it throws an error on a server.
            </p>
        </Example>

        <VNodesExample call="snackbar.open" />

        <ApiView :data="api" />
        <VariablesView :data="variables" />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import { preformat, shallowFields } from '@/utils'
import ApiView from '@/components/ApiView.vue'
import CodeView from '@/components/CodeView.vue'
import Example from '@/components/Example.vue'
import VariablesView from '@/components/VariablesView.vue'
import VNodesExample from '@/components/VNodesExample.vue'

import api from './api/snackbar'
import variables from './variables/snackbar'

import ExSimple from './examples/ExSimple.vue'
import ExSimpleCode from './examples/ExSimple.vue?raw'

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
                ExCompositionApi,
            }),
            ExSimpleCode,
            ExCompositionApiCode,
        }
    },
    methods: { preformat },
})
</script>
