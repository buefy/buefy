<template>
    <div>
        <div class="content">
            <p>
                Menu items are links. An item is only reachable with the keyboard if it gets an
                <code>href</code>, a <code>to</code> (with <code>tag="router-link"</code>), or
                <code>tag="button"</code>.
            </p>
        </div>

        <Example :component="ExSimple" :code="ExSimpleCode" vertical />

        <ApiView :data="api" />
        <VariablesView
            :data="variables"
            link="https://bulma.io/documentation/components/menu/#sass-and-css-variables" />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import { shallowFields } from '@/utils'
import ApiView from '@/components/ApiView.vue'
import Example from '@/components/Example.vue'
import VariablesView from '@/components/VariablesView.vue'

import api from './api/menu'
import variables from './variables/menu'

import ExSimple from './examples/ExSimple.vue'
import ExSimpleCode from './examples/ExSimple.vue?raw'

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
            }),
            ExSimpleCode,
        }
    },
})
</script>
