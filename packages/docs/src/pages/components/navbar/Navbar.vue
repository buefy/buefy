<template>
    <div>
        <div class="content">
            <p>
                With the keyboard, <kbd>Tab</kbd> reaches the burger, the links and the dropdowns.
                <kbd>Enter</kbd> or <kbd>Space</kbd> opens and closes the menu and a dropdown, and
                <kbd>Escape</kbd> closes the mobile menu and moves the focus from there to the
                burger. An open modal or dropdown closes before it, with a press of its own. An item
                without a link can be used the same way if it has a <code>@click</code> listener,
                and screen readers announce it as a button. If you add a key listener of your own to
                such an item or to a dropdown, Buefy doesn't make it a button, and
                <kbd>Space</kbd> is left to you. For an item that only contains other controls, use
                <code>tag="div"</code>.
            </p>
            <p>
                The navigation is named "main navigation" and the burger "menu"; to change these
                names, see <router-link to="/documentation/languages">Languages</router-link>.
            </p>
            <p>
                <code>v-model</code> opens and closes the mobile menu, <code>fixed-top</code> and
                <code>fixed-bottom</code> pin the navbar, and the <code>burger</code> slot replaces
                the burger.
            </p>
            <p>
                To color the navbar, use <code>type</code>, for example <code>type="is-dark"</code>.
                A helper such as <code>has-background-dark</code> changes only the background, so
                the texts keep the color for the page and can be unreadable.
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
