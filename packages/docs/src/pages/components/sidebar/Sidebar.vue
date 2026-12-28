<template>
    <div>
        <div class="content">
            <p>
                A <code>fixed</code> sidebar closes with <kbd>Escape</kbd> and a click outside, as
                <code>can-cancel</code> says. It only has a close button with
                <code>fullwidth</code>, and no ARIA role.
            </p>
        </div>

        <Example :component="ExSimple" :code="ExSimpleCode" />

        <Example :component="ExStatic" :code="ExStaticCode" title="Static" />

        <ApiView :data="api" />
        <VariablesView :data="variables" />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import { shallowFields } from '@/utils'
import ApiView from '@/components/ApiView.vue'
import Example from '@/components/Example.vue'
import VariablesView from '@/components/VariablesView.vue'

import api from './api/sidebar'
import variables from './variables/sidebar'

import ExSimple from './examples/ExSimple.vue'
import ExSimpleCode from './examples/ExSimple.vue?raw'
import ExStatic from './examples/ExStatic.vue'
import ExStaticCode from './examples/ExStatic.vue?raw'

export default defineComponent({
    components: {
        ApiView,
        Example,
        VariablesView,
    },
    data() {
        return {
            api,
            variables,
            ...shallowFields({
                ExSimple,
                ExStatic,
            }),
            ExSimpleCode,
            ExStaticCode,
        }
    },
})
</script>
