<template>
    <div>
        <Example :component="ExSimple" :code="ExSimpleCode" vertical>
            <p>
                With the keyboard, <kbd>Tab</kbd> moves through the visible items.
                <kbd>Enter</kbd> or <kbd>Space</kbd> activates an item, and opens or closes its
                submenu. Items that are links, with <code>href</code> or as a
                <code>router-link</code>, are followed with <kbd>Enter</kbd>. Disabled items are
                skipped. An item with a key listener of your own, also one such as
                <code>@keydown.esc</code>, leaves all keys to you: it is not a button, and
                <kbd>Tab</kbd> skips it unless you add <code>role="button"</code>,
                <code>tabindex="0"</code> and the keys.
            </p>
            <p>
                Screen readers announce items without a link as buttons, and whether a submenu is
                open. Set <code>aria-current="page"</code> on the item of the current page yourself.
                A <code>router-link</code> does that by itself.
            </p>
        </Example>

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
