<template>
    <div>
        <div class="content">
            <p>
                With the keyboard, <kbd>Enter</kbd> opens the burger menu and the dropdown links,
                and <kbd>Escape</kbd> closes the mobile menu. The navigation is named "main
                navigation" and the burger "menu"; to change these names, see
                <router-link to="/documentation/languages">Languages</router-link>.
            </p>
            <p>
                <code>v-model</code> opens and closes the mobile menu, <code>fixed-top</code> and
                <code>fixed-bottom</code> pin the navbar, and the <code>burger</code> slot replaces
                the burger.
            </p>
        </div>

        <Example :component="ExSimple" :code="ExSimpleCode" />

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

import api from './api/navbar'
import variables from './variables/navbar'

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
