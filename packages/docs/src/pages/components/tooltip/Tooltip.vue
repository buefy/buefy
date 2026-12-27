<template>
    <div>
        <div class="content">
            <p>
                A tooltip opens on hover. Add <code>focus</code> to <code>triggers</code> so that it
                also opens for keyboard users.
            </p>
        </div>

        <Example :component="ExSimple" :code="ExSimpleCode" vertical />

        <Example :component="ExStyles" :code="ExStylesCode" title="Styles" vertical />

        <Example :component="ExCustom" :code="ExCustomCode" title="Custom content" vertical>
            <p>
                Use the <code>content</code> slot for complex content with HTML or components. Leave
                out the <code>label</code> prop then, because a <code>label</code> is shown instead
                of the slot.
            </p>
        </Example>

        <Example :component="ExMultilined" :code="ExMultilinedCode" title="Multilined" vertical>
            <p>Well, it's not always <em>that</em> brief.</p>
        </Example>

        <Example :component="ExToggle" :code="ExToggleCode" title="Toggle" vertical />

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

import api from './api/tooltip'
import variables from './variables/tooltip'

import ExSimple from './examples/ExSimple.vue'
import ExSimpleCode from './examples/ExSimple.vue?raw'

import ExStyles from './examples/ExStyles.vue'
import ExStylesCode from './examples/ExStyles.vue?raw'

import ExCustom from './examples/ExCustom.vue'
import ExCustomCode from './examples/ExCustom.vue?raw'

import ExMultilined from './examples/ExMultilined.vue'
import ExMultilinedCode from './examples/ExMultilined.vue?raw'

import ExToggle from './examples/ExToggle.vue'
import ExToggleCode from './examples/ExToggle.vue?raw'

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
                ExStyles,
                ExMultilined,
                ExToggle,
                ExCustom,
            }),
            ExSimpleCode,
            ExStylesCode,
            ExMultilinedCode,
            ExToggleCode,
            ExCustomCode,
        }
    },
})
</script>
