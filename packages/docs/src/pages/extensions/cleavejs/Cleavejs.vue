<template>
    <div>
        <div class="buttons">
            <a class="button" href="https://nosir.github.io/cleave.js" target="_blank"> Website </a>
            <a
                class="button"
                href="https://github.com/nosir/cleave.js/blob/master/doc/options.md"
                target="_blank">
                Docs
            </a>
        </div>

        <b-message type="is-warning">
            The author of Cleave.js
            <a href="https://github.com/nosir/cleave.js/issues/723" target="_blank"
                >deprecated it</a
            >
            in 2023 and no longer fixes bugs in it. The example below still works with Vue 3. For a
            new project, look at its successor,
            <a href="https://github.com/nosir/cleave-zen" target="_blank">cleave-zen</a>, which only
            has the functions that format the text.
        </b-message>

        <Example :component="ExFormat" :code="ExFormatCode" vertical>
            <b-message type="is-info">
                <p><strong>Cleave.js is not included in Buefy</strong>, you have to install it:</p>
                <InstallCommand code="npm install cleave.js" />
            </b-message>
        </Example>
    </div>
</template>

<script lang="ts">
import { defineComponent, shallowRef } from 'vue'

import { BMessage } from 'buefy'

import Example from '@/components/Example.vue'
import InstallCommand from '@/components/InstallCommand.vue'

import ExFormat from './examples/ExFormat.vue'
import ExFormatCode from './examples/ExFormat.vue?raw'

export default defineComponent({
    components: {
        BMessage,
        Example,
        InstallCommand,
    },
    data() {
        return {
            ExFormat: shallowRef(ExFormat),
            ExFormatCode,
        }
    },
})
</script>
