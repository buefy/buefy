<template>
    <div>
        <div class="buttons">
            <a class="button" href="https://sortablejs.github.io/Sortable/" target="_blank">
                Website
            </a>
            <a class="button" href="https://github.com/SortableJS/Sortable" target="_blank">
                Docs
            </a>
        </div>

        <Example :component="ExSimple" :code="ExSimpleCode" vertical>
            <b-message type="is-info">
                <p><strong>Sortable is not included in Buefy</strong>, you have to install it:</p>
                <InstallCommand code="npm install sortablejs" />
            </b-message>
        </Example>
    </div>
</template>

<script lang="ts">
import { defineComponent, shallowRef } from 'vue'

import { BMessage } from 'buefy'

import Example from '@/components/Example.vue'
import InstallCommand from '@/components/InstallCommand.vue'
import ExSimple from './examples/ExSimple.vue'
import ExSimpleCode from './examples/ExSimple.vue?raw'

export default defineComponent({
    components: {
        BMessage,
        Example,
        InstallCommand,
    },
    data() {
        return {
            ExSimple: shallowRef(ExSimple),
            ExSimpleCode,
        }
    },
})
</script>
