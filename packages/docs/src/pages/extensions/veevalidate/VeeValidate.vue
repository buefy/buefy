<template>
    <div>
        <div class="buttons">
            <a class="button" href="https://github.com/logaretm/vee-validate" target="_blank">
                GitHub
            </a>
            <a
                class="button"
                href="https://github.com/logaretm/vee-validate/blob/v4/docs/src/pages/guide/composition-api/getting-started.mdx"
                target="_blank">
                Docs
            </a>
            <a
                class="button"
                href="https://github.com/logaretm/vee-validate/blob/v4/docs/src/pages/examples/ui-libraries.mdx"
                target="_blank">
                Use with UI libraries
            </a>
        </div>

        <b-message type="is-info">
            <p>
                <strong>VeeValidate is not included in Buefy</strong>, you have to install it.
                Version 4 is the one for Vue 3. Its latest releases need Vue 3.4.26 or later.
            </p>
            <InstallCommand :code="install" />
        </b-message>

        <div class="content">
            <p>
                <code>defineField</code> returns the value and the attributes of a field. Bind them
                to the Buefy component, and give the error to the <code>b-field</code> around it:
            </p>
        </div>
        <CodeView :code="preformat(usage)" expanded />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import { BMessage } from 'buefy'

import CodeView from '@/components/CodeView.vue'
import InstallCommand from '@/components/InstallCommand.vue'
import { preformat } from '@/utils'

import { install, usage } from './usage'

export default defineComponent({
    components: {
        BMessage,
        CodeView,
        InstallCommand,
    },
    data() {
        return {
            install,
            usage,
        }
    },
    methods: {
        preformat,
    },
})
</script>
