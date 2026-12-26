<template>
    <div>
        <div class="content">
            <p>
                <kbd>Escape</kbd> closes the modal, unless <code>can-cancel</code> leaves it out.
                The modal has no role by default: set <code>aria-role="dialog"</code>,
                <code>aria-modal</code> and <code>aria-label</code>.
            </p>
        </div>

        <Example :component="ExSimple" :code="ExSimpleCode" />

        <Example :component="ExComponent" :code="ExComponentCode" title="Component">
            <p>
                A modal with a component. To close the modal from the component, emit an event, and
                call the <code>close</code> function of the default slot when it happens.
            </p>
            <p><code>trap-focus</code> is on by default: <kbd>Tab</kbd> stays inside the modal.</p>
        </Example>

        <Example :component="ExFullScreen" :code="ExFullScreenCode" title="Full Screen">
            <div class="tags has-addons">
                <span class="tag is-success">Since</span>
                <span class="tag is-info">0.7.8</span>
            </div>
            <p>Add the <code>full-screen</code> prop to cover the whole page.</p>
        </Example>

        <Example :component="ExContainer" :code="ExContainerCode" title="Container">
            <div class="tags has-addons">
                <span class="tag is-success">Since</span>
                <span class="tag is-info">3.6.0</span>
            </div>
            <p>
                A modal opened from code covers the page. With <code>container</code>, it covers
                only one element, for example the part of a layout next to the sidebar.
            </p>
            <ul>
                <li>
                    The element needs a <code>position</code> such as <code>relative</code>. It
                    should be completely visible and not scroll itself. Put long content into an
                    element inside of it that scrolls.
                </li>
                <li>The page doesn't scroll while the modal is open, as with any other modal.</li>
                <li>
                    Close the modal before you remove or hide the element. The modal disappears with
                    it, but stays open, and the page still can't scroll.
                </li>
            </ul>
        </Example>

        <Example :component="ExCompositionApi" :code="ExCompositionApiCode" title="Composition API">
            <p>
                When using the Composition API, you can access the current Modal instance with
                <code>useModal()</code>.
            </p>
            <p>
                Call <code>open()</code> in the browser, for example in <code>onMounted()</code> or
                in an event handler, because it throws an error on a server.
            </p>
        </Example>

        <VNodesExample call="modal.open" option="content" box />

        <ApiView :data="api" />
        <VariablesView
            :data="variables"
            link="https://bulma.io/documentation/components/modal/#sass-and-css-variables" />
    </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { BButton, BCheckbox, BField, BInput } from 'buefy'

import { shallowFields } from '@/utils'
import ApiView from '@/components/ApiView.vue'
import CodeView from '@/components/CodeView.vue'
import Example from '@/components/Example.vue'
import VariablesView from '@/components/VariablesView.vue'
import VNodesExample from '@/components/VNodesExample.vue'
import { useRuntimeTemplates } from '@/utils/runtimeTemplates'

import api from './api/modal'
import variables from './variables/modal'

import ExSimple from './examples/ExSimple.vue'
import ExSimpleCode from './examples/ExSimple.vue?raw'

import ExComponent from './examples/ExComponent.vue'
import ExComponentCode from './examples/ExComponent.vue?raw'

import ExFullScreen from './examples/ExFullScreen.vue'
import ExFullScreenCode from './examples/ExFullScreen.vue?raw'

import ExContainer from './examples/ExContainer.vue'
import ExContainerCode from './examples/ExContainer.vue?raw'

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
    setup() {
        useRuntimeTemplates([BButton, BCheckbox, BField, BInput])
    },
    data() {
        return {
            api,
            variables,
            ...shallowFields({
                ExSimple,
                ExComponent,
                ExFullScreen,
                ExContainer,
                ExCompositionApi,
            }),
            ExSimpleCode,
            ExComponentCode,
            ExFullScreenCode,
            ExContainerCode,
            ExCompositionApiCode,
        }
    },
})
</script>
