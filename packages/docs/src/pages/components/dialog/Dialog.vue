<template>
    <div>
        <div class="content">
            <p>
                When a dialog opens, the focus goes to its input, or to a button: the cancel button
                with
                <code>focus-on="cancel"</code>, else the confirm button. <kbd>Escape</kbd> cancels,
                unless <code>can-cancel</code> leaves it out, as it does by default for an alert.
            </p>
            <p>
                A dialog has no role by default, so a screen reader may not say that it opened. Set
                <code>ariaRole</code> to <code>'alertdialog'</code> for a message or a question, and
                to <code>'dialog'</code> for a prompt, and set <code>ariaModal</code> to
                <code>true</code>. The title then names the dialog, or the message if there is no
                title. The short form, <code>dialog.alert('Everything looks fine!')</code>, only
                sets the message, so such a dialog has no role.
            </p>
        </div>

        <Example :component="ExAlertDialog" :code="ExAlertDialogCode" title="Alert" />

        <Example :component="ExConfirmDialog" :code="ExConfirmDialogCode" title="Confirm" />

        <Example :component="ExPromptDialog" :code="ExPromptDialogCode" title="Prompt" />

        <Example title="Promise">
            <p>
                You can set <code>defaultProgrammaticPromise</code> constructor option to get a
                Promise. It resolves with <code>result</code> and <code>dialog</code>.
            </p>
            <CodeView lang="javascript" :code="preformat(promise)" expanded />
        </Example>

        <Example :component="ExCompositionApi" :code="ExCompositionApiCode" title="Composition API">
            <p>
                When using the Composition API, you can access the current Dialog instance with
                <code>useDialog()</code>.
            </p>
            <p>
                Call <code>alert()</code>, <code>confirm()</code> and <code>prompt()</code> in the
                browser, for example in <code>onMounted()</code> or in an event handler, because
                they fail with an error on a server.
            </p>
        </Example>

        <VNodesExample call="dialog.confirm" />

        <ApiView :data="api" />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

import { preformat, shallowFields } from '@/utils'
import ApiView from '@/components/ApiView.vue'
import CodeView from '@/components/CodeView.vue'
import Example from '@/components/Example.vue'
import VNodesExample from '@/components/VNodesExample.vue'

import api from './api/dialog'

import ExAlertDialog from './examples/ExAlertDialog.vue'
import ExAlertDialogCode from './examples/ExAlertDialog.vue?raw'

import ExConfirmDialog from './examples/ExConfirmDialog.vue'
import ExConfirmDialogCode from './examples/ExConfirmDialog.vue?raw'

import ExCompositionApi from './examples/ExCompositionApi.vue'
import ExCompositionApiCode from './examples/ExCompositionApi.vue?raw'

import ExPromptDialog from './examples/ExPromptDialog.vue'
import ExPromptDialogCode from './examples/ExPromptDialog.vue?raw'

import promise from './promise.js?raw'

export default defineComponent({
    components: {
        ApiView,
        CodeView,
        Example,
        VNodesExample,
    },
    data() {
        return {
            api,
            ...shallowFields({
                ExAlertDialog,
                ExConfirmDialog,
                ExPromptDialog,
                ExCompositionApi,
            }),
            ExAlertDialogCode,
            ExConfirmDialogCode,
            ExPromptDialogCode,
            ExCompositionApiCode,
            promise,
        }
    },
    methods: {
        preformat,
    },
})
</script>
